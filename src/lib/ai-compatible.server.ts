type Schema = Record<string, unknown>;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Custom providers do not universally implement OpenAI's strict Responses schema. */
function validate(value: unknown, schema: Schema): boolean {
  if (Array.isArray(schema["enum"]) && !schema["enum"].includes(value)) return false;
  switch (schema["type"]) {
    case "object": {
      if (!record(value)) return false;
      const properties = schema["properties"];
      if (!record(properties)) return false;
      const required = schema["required"];
      if (Array.isArray(required) && required.some((key) => typeof key !== "string" || !(key in value))) return false;
      if (schema["additionalProperties"] === false && Object.keys(value).some((key) => !(key in properties))) return false;
      return Object.entries(properties).every(([key, child]) => !(key in value) || (record(child) && validate(value[key], child)));
    }
    case "array": {
      const items = schema["items"];
      return Array.isArray(value) && record(items) && value.every((item) => validate(item, items));
    }
    case "string": return typeof value === "string";
    case "integer": return typeof value === "number" && Number.isInteger(value);
    case "number": return typeof value === "number" && Number.isFinite(value);
    case "boolean": return typeof value === "boolean";
    default: return false;
  }
}

export function parseCompatibleJson<T>(text: string, schema: Schema): T {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let value: unknown;
  try { value = JSON.parse(cleaned); }
  catch { throw new Error("AI returned invalid JSON / AI 返回格式不正确；原有内容未修改。"); }
  if (!validate(value, schema)) throw new Error("AI result is missing required fields or has invalid values / AI 结果字段不完整或格式不正确；原有内容未修改。");
  return value as T;
}

/** Stream custom OpenAI-compatible chat APIs, without retries or reasoning-mode overrides. */
export async function generateCompatibleStructured<T>(options: {
  baseURL: string; apiKey: string; model: string; system: string; input: string; schema: Schema;
}): Promise<T> {
  const res = await fetch(`${options.baseURL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${options.apiKey}` },
    body: JSON.stringify({
      model: options.model,
      stream: true,
      messages: [
        { role: "system", content: `${options.system}\nReturn ONLY a JSON object matching this schema. Include every required field; use empty arrays for unsupported categories. No markdown or commentary.\n${JSON.stringify(options.schema)}` },
        { role: "user", content: options.input },
      ],
    }),
  });
  if (!res.ok || !res.body) {
    // Never return provider bodies: they can echo confidential prompts or credentials.
    console.error("Custom AI request rejected", { status: res.status, model: options.model });
    if (res.status === 401 || res.status === 403) throw new Error("AI provider denied access; check the configured key and model permissions / AI 服务拒绝访问，请检查密钥与模型权限。");
    if (res.status === 429) throw new Error("AI rate limit reached; try later / AI 调用频率过高，请稍后再试。");
    if (res.status === 402) throw new Error("AI provider credits are insufficient / AI 服务额度不足。");
    throw new Error(`AI provider request failed (${res.status}); check its service URL and model / AI 服务请求失败，请检查服务地址与模型。`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let completed = false;
  const consume = (line: string) => {
    if (!line.startsWith("data:")) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") return;
    let event: unknown;
    try { event = JSON.parse(payload); }
    catch { throw new Error("AI returned an unreadable stream / AI 返回数据无法读取。"); }
    if (!record(event)) return;
    if (event["error"]) throw new Error("AI generation failed; existing content is unchanged / AI 生成失败，原有内容未修改。");
    const choices = event["choices"];
    if (!Array.isArray(choices)) return;
    const choice: unknown = choices[0];
    if (!record(choice)) return;
    const delta = choice["delta"];
    if (record(delta)) {
      if (delta["refusal"]) throw new Error("AI declined this request / AI 拒绝了本次请求。");
      if (typeof delta["content"] === "string") text += delta["content"];
      // reasoning_content is not the JSON answer and must not enter the profile.
    }
    const finish = choice["finish_reason"];
    if (finish === "stop") completed = true;
    else if (finish) throw new Error("AI output was incomplete; existing content is unchanged / AI 输出不完整，原有内容未修改。");
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) { buffer += decoder.decode(); break; }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) consume(line);
    }
    if (buffer.trim()) consume(buffer);
  } finally { reader.releaseLock(); }
  if (!completed || !text.trim()) throw new Error("AI returned no complete result; existing content is unchanged / AI 未返回完整结果，原有内容未修改。");
  return parseCompatibleJson<T>(text, options.schema);
}