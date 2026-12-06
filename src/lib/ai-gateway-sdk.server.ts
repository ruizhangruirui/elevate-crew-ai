import { streamResponse } from "@lovable.dev/ai-gateway";

// Generated Responses contracts; reject an unsupported configured model, never substitute one.
const models = ["openai/chat-latest", "openai/gpt-5", "openai/gpt-5-mini", "openai/gpt-5-nano", "openai/gpt-5.2", "openai/gpt-5.4", "openai/gpt-5.4-mini", "openai/gpt-5.4-nano", "openai/gpt-5.4-pro", "openai/gpt-5.5", "openai/gpt-5.5-pro", "openai/gpt-5.6-luna", "openai/gpt-5.6-sol", "openai/gpt-5.6-terra", "openai/gpt-6-astra", "openai/gpt-6.1-sol"] as const;
function supported(model: string): model is typeof models[number] {
  return models.some((item) => item === model);
}

export async function generateGatewayStructured<T>({ model, system, input, schemaName, schema }: {
  model: string; system: string; input: string; schemaName: string; schema: Record<string, unknown>;
}): Promise<T> {
  if (!supported(model)) throw new Error("配置的 AI 模型暂无可用的结构化输出约定，请检查模型配置。");
  const payload = {
    instructions: system,
    input,
    reasoning: { effort: "medium", summary: "auto" } as const,
    text: { format: { type: "json_schema", name: schemaName, schema, strict: true } as const },
  };
  // Literal branches select each generated model's own request contract.
  const call = () => {
    switch (model) {
      case "openai/chat-latest": return streamResponse({ ...payload, model });
      case "openai/gpt-5": return streamResponse({ ...payload, model });
      case "openai/gpt-5-mini": return streamResponse({ ...payload, model });
      case "openai/gpt-5-nano": return streamResponse({ ...payload, model });
      case "openai/gpt-5.2": return streamResponse({ ...payload, model });
      case "openai/gpt-5.4": return streamResponse({ ...payload, model });
      case "openai/gpt-5.4-mini": return streamResponse({ ...payload, model });
      case "openai/gpt-5.4-nano": return streamResponse({ ...payload, model });
      case "openai/gpt-5.4-pro": return streamResponse({ ...payload, model });
      case "openai/gpt-5.5": return streamResponse({ ...payload, model });
      case "openai/gpt-5.5-pro": return streamResponse({ ...payload, model });
      case "openai/gpt-5.6-luna": return streamResponse({ ...payload, model });
      case "openai/gpt-5.6-sol": return streamResponse({ ...payload, model });
      case "openai/gpt-5.6-terra": return streamResponse({ ...payload, model });
      case "openai/gpt-6-astra": return streamResponse({ ...payload, model });
      case "openai/gpt-6.1-sol": return streamResponse({ ...payload, model });
    }
  };
  const stream = await call();
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    if (event.type === "response.incomplete") throw new Error("AI 分析未完整返回，请重试。");
  }
  if (!text.trim()) throw new Error("AI 未返回结果，请重试。");
  return JSON.parse(text) as T;
}