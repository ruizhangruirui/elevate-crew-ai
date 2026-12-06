import { describe, it } from "node:test";
import { deepStrictEqual, strictEqual, rejects, throws } from "node:assert/strict";
import { generateCompatibleStructured, parseCompatibleJson } from "./ai-compatible.server";
import { generateStructured } from "./ai-gateway.server";

const schema = { type: "object", additionalProperties: false, required: ["skills"], properties: {
  skills: { type: "array", items: { type: "object", additionalProperties: false, required: ["skill", "level", "priority"], properties: {
    skill: { type: "string" }, level: { type: "string", enum: ["Expert", "Advanced", "Proficient"] }, priority: { type: "string", enum: ["High", "Medium", "Low"] },
  } } },
} };
const answer = { skills: [{ skill: "Compiler design", level: "Expert", priority: "High" }] };
const options = { baseURL: "https://custom.example/v1", apiKey: "test-only-not-a-real-key", model: "qwen-test", system: "Analyze a fictional position", input: "Compiler researcher", schema };
const sse = (...events: unknown[]) => new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("").trimEnd());

describe("Custom-provider position profile compatibility", () => {
  it("uses chat completions and preserves Qwen and DeepSeek model choices", async () => {
    const original = globalThis.fetch;
    const old = Object.fromEntries(["AI_BASE_URL", "AI_API_KEY", "AI_MODEL", "AI_API_STYLE"].map((k) => [k, process.env[k]]));
    try {
      process.env["AI_BASE_URL"] = options.baseURL;
      process.env["AI_API_KEY"] = options.apiKey;
      delete process.env["AI_API_STYLE"];
      for (const model of ["qwen-test", "deepseek-test"]) {
        process.env["AI_MODEL"] = model;
        let calls = 0;
        globalThis.fetch = async (url, init) => {
          calls++;
          strictEqual(String(url), `${options.baseURL}/chat/completions`);
          const body = JSON.parse(String(init?.body));
          strictEqual(body.model, model);
          strictEqual(body.stream, true);
          strictEqual(body.reasoning, undefined);
          strictEqual(body.text, undefined);
          strictEqual(body.messages[0].content.includes('"priority"'), true);
          return sse({ choices: [{ delta: { reasoning_content: "Not the answer" } }] }, { choices: [{ delta: { content: JSON.stringify(answer) } }] }, { choices: [{ delta: {}, finish_reason: "stop" }] });
        };
        deepStrictEqual(await generateStructured({ system: options.system, input: options.input, schemaName: "role_profile", schema }), answer);
        strictEqual(calls, 1);
      }
    } finally {
      globalThis.fetch = original;
      for (const [key, value] of Object.entries(old)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    }
  });
  it("rejects truncated output rather than accepting a partial profile", async () => {
    const original = globalThis.fetch;
    try {
      globalThis.fetch = async () => sse({ choices: [{ delta: { content: JSON.stringify(answer) }, finish_reason: "length" }] });
      await rejects(generateCompatibleStructured(options), /incomplete/);
    } finally { globalThis.fetch = original; }
  });
  it("keeps native OpenAI and explicit Responses endpoints on their existing surface", async () => {
    const original = globalThis.fetch;
    const old = Object.fromEntries(["AI_BASE_URL", "AI_API_KEY", "AI_MODEL", "AI_API_STYLE"].map((k) => [k, process.env[k]]));
    try {
      process.env["AI_API_KEY"] = options.apiKey;
      process.env["AI_MODEL"] = "existing-model-test";
      for (const baseURL of ["https://api.openai.com/v1", options.baseURL]) {
        process.env["AI_BASE_URL"] = baseURL;
        if (baseURL === options.baseURL) process.env["AI_API_STYLE"] = "responses";
        else delete process.env["AI_API_STYLE"];
        globalThis.fetch = async (url, init) => {
          strictEqual(String(url), `${baseURL}/responses`);
          const body = JSON.parse(String(init?.body));
          strictEqual(body.model, "existing-model-test");
          strictEqual(body.text.format.type, "json_schema");
          return new Response(`data: ${JSON.stringify({ type: "response.output_text.delta", delta: JSON.stringify(answer) })}\n\n`);
        };
        deepStrictEqual(await generateStructured({ system: options.system, input: options.input, schemaName: "role_profile", schema }), answer);
      }
    } finally {
      globalThis.fetch = original;
      for (const [key, value] of Object.entries(old)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    }
  });
  it("decodes split UTF-8 chunks and a final stop event without a newline", async () => {
    const original = globalThis.fetch;
    const unicodeAnswer = { skills: [{ skill: "编译器", level: "Expert", priority: "High" }] };
    const encoded = new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify(unicodeAnswer) } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: "stop" }] })}`);
    try {
      globalThis.fetch = async () => new Response(new ReadableStream({ start(controller) {
        for (let i = 0; i < encoded.length; i += 2) controller.enqueue(encoded.slice(i, i + 2));
        controller.close();
      } }));
      deepStrictEqual(await generateCompatibleStructured(options), unicodeAnswer);
    } finally { globalThis.fetch = original; }
  });
  it("rejects terminal provider errors without replaying inference", async () => {
    const original = globalThis.fetch;
    let calls = 0;
    try {
      globalThis.fetch = async () => { calls++; return sse({ error: { message: "private upstream details" } }); };
      await rejects(generateCompatibleStructured(options), /generation failed/);
      strictEqual(calls, 1);
    } finally { globalThis.fetch = original; }
  });
  it("validates required capabilities and enums locally", () => {
    deepStrictEqual(parseCompatibleJson(`\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``, schema), answer);
    throws(() => parseCompatibleJson('{}', schema), /required fields/);
    throws(() => parseCompatibleJson('{"skills":[{"skill":"Compiler","level":"Expert","priority":"Urgent"}]}', schema), /invalid values/);
  });
});