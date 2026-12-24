import { expect, it } from "vitest";
import { resolveIntent } from "../src/chat";

const vague = { ...resolveIntent("hello"), action: "clarify" as const };
it.each([
  "jain food, gluten free",
  "vegetarian lunch",
  "under ₹400",
  "something without dairy",
  "spicy food",
])("searches an actionable request despite a vague prediction: %s", (text) => {
  expect(resolveIntent(text, vague).action).toBe("search");
});
it("preserves ambiguity for an unconstrained request", () => {
  expect(
    resolveIntent("something nice", { ...vague, action: "search" }).action,
  ).toBe("clarify");
});
it("asks for a quantity edit target without inventing an item", () => {
  expect(
    resolveIntent("make it two", { ...vague, position: 1, query: "chicken" }),
  ).toMatchObject({
    action: "quantity",
    position: null,
    quantity: 2,
    query: null,
  });
});
it("avoids reapplying invented or stale limits to an ordinal answer", () => {
  const predicted = {
    ...vague,
    action: "add" as const,
    budget: 300,
    diet: "veg" as const,
    allergens: ["soy"],
    minutes: 20,
  };
  expect(resolveIntent("add the first suggestion", predicted)).toMatchObject({
    action: "add",
    position: 1,
    budget: null,
    allergens: [],
    diet: null,
    minutes: null,
  });
  expect(
    resolveIntent(
      "add the first suggestion under ₹250 without dairy",
      predicted,
    ),
  ).toMatchObject({ budget: 249.99, allergens: ["soy", "dairy"] });
});
