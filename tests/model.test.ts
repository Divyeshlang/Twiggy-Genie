import { afterEach, expect, it, vi } from "vitest";
import { groqModel, infer, selectedModel } from "../src/model";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("keeps guided mode when no provider is configured", () => {
  vi.stubEnv("GROQ_API_KEY", "").stubEnv("OPENAI_API_KEY", "");
  expect(selectedModel()).toBeNull();
});
it("never includes a provider error body in the surfaced message", async () => {
  vi.stubEnv("GROQ_API_KEY", "unit-test-only");
  vi.stubGlobal(
    "fetch",
    async () => new Response("private diagnostics", { status: 401 }),
  );
  await expect(infer("dosa", [])).rejects.toThrow(/^MODEL_INVALID_KEY$/);
});
it("validates a structured response, reports usage and only sends six prior requests", async () => {
  vi.stubEnv("GROQ_API_KEY", "unit-test-only");
  const object = {
    action: "search",
    query: "idli",
    quantity: null,
    position: null,
    diet: "veg",
    allergens: [],
    budget: 300,
    minutes: null,
    spicy: false,
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    const req = JSON.parse(String(init.body));
    expect(req.response_format.json_schema.strict).toBe(true);
    expect(req.response_format.json_schema.schema.additionalProperties).toBe(
      false,
    );
    expect(JSON.parse(req.messages[1].content).previous).toHaveLength(6);
    expect(init.redirect).toBe("error");
    return Response.json({
      model: groqModel,
      usage: { prompt_tokens: 100, completion_tokens: 30 },
      choices: [
        { finish_reason: "stop", message: { content: JSON.stringify(object) } },
      ],
    });
  });
  expect(await infer("idli", Array(9).fill("veg"))).toMatchObject({
    model: groqModel,
    object,
    usage: { inputTokens: 100, outputTokens: 30 },
  });
  object.action = "place_order";
  await expect(infer("idli", Array(9).fill("veg"))).rejects.toThrow();
});
