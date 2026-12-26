import { expect, it } from "vitest";
import { validateRows } from "../evals/preview-progress";
import { groqModel } from "../src/model";

const row = {
  id: 1,
  passed: true,
  errors: [],
  violations: [],
  calls: ["view_cart"],
  replies: ["Which cart item?"],
  modes: ["model"],
  invocations: [
    { provider: "groq", model: groqModel, inputTokens: 1, outputTokens: 1 },
  ],
  ms: 1,
  verified: { messages: 1, orders: 0 },
};
it("resumes a contiguous prefix, including scored misses", () => {
  expect(() =>
    validateRows([
      row,
      {
        ...row,
        id: 2,
        passed: false,
        errors: ["No qualifying recommendation"],
      },
    ]),
  ).not.toThrow();
  expect(() => validateRows([row, row])).toThrow();
  expect(() => validateRows([{ ...row, id: 2 }])).toThrow();
});
it("refuses provider interruptions, missing database proof and model changes", () => {
  for (const invalid of [
    { ...row, modes: ["model_error"], invocations: [] },
    { ...row, verified: undefined },
    { ...row, invocations: [{ ...row.invocations[0], model: "other" }] },
    { ...row, verified: { messages: 1, orders: 1 } },
  ])
    expect(() => validateRows([invalid])).toThrow();
});
