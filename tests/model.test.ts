import { afterEach, expect, it, vi } from "vitest";
import { geminiModel, groqModel, infer, selectedModel } from "../src/model";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("isolates Gemini from Groq and requires explicit local selection", async () => {
  vi.stubEnv("TWIGGY_EVAL_PROVIDER", "gemini")
    .stubEnv("TWIGGY_EVAL_LOCAL", "0")
    .stubEnv("GROQ_API_KEY", "groq-test-only")
    .stubEnv("GEMINI_API_KEY", "");
  expect(selectedModel()?.model).toBe(groqModel);
  vi.stubEnv("TWIGGY_EVAL_LOCAL", "1");
  expect(selectedModel()).toBeNull();
  vi.stubEnv("GEMINI_API_KEY", "local-test-only");
  const object = {
    action: "search",
    query: "dosa",
    quantity: null,
    position: null,
    diet: null,
    allergens: [],
    budget: null,
    minutes: null,
    spicy: false,
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        geminiModel +
        ":generateContent",
    );
    expect(init.redirect).toBe("error");
    expect(new Headers(init.headers).get("authorization")).toBeNull();
    const req = JSON.parse(String(init.body));
    expect(req.generationConfig.responseMimeType).toBe("application/json");
    expect(JSON.parse(req.contents[0].parts[0].text).previous).toHaveLength(6);
    return Response.json({
      modelVersion: geminiModel,
      usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 45 },
      candidates: [
        {
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify(object) }] },
        },
      ],
    });
  });
  expect(await infer("dosa", Array(8).fill("veg"))).toMatchObject({
    provider: "gemini",
    model: geminiModel,
    object,
    usage: { inputTokens: 500, outputTokens: 45 },
  });
  object.action = "place_order";
  await expect(infer("dosa", [])).rejects.toThrow();
  vi.stubGlobal(
    "fetch",
    async () => new Response("sensitive diagnostic", { status: 429 }),
  );
  await expect(infer("dosa", [])).rejects.toThrow(/^MODEL_RATE_LIMITED$/);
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
