import { expect, it } from "vitest";
import { resolveIntent } from "../src/chat";

it("searches a named restaurant when the model asks for a cuisine", () => {
  const prediction = {
    ...resolveIntent("something nice"),
    quantity: 7,
    position: 7,
  };
  expect(
    resolveIntent(
      "order from garden cafe 7, whatever they recommend",
      prediction,
    ),
  ).toMatchObject({
    action: "search",
    query: "garden cafe 7",
    quantity: null,
    position: null,
  });
  expect(
    resolveIntent("chicken biryani for two", resolveIntent("something nice")),
  ).toMatchObject({
    action: "search",
    query: "chicken biryani",
    quantity: 2,
  });
});

it.each(["search", "add"] as const)(
  "preserves named dishes for %s even with a coarse model query",
  (action) => {
    for (const dish of [
      "chicken biryani",
      "egg fried rice",
      "paneer biryani",
      "prawn curry",
    ]) {
      const prediction = {
        ...resolveIntent("food"),
        action,
        query: dish.split(" ").at(-1)!,
      };
      expect(resolveIntent(dish + " for two", prediction)).toMatchObject({
        query: dish,
        quantity: 2,
      });
    }
  },
);

const vague = { ...resolveIntent("hello"), action: "clarify" as const };
it.each([
  ["no nuts", "nuts"],
  ["nut-free food", "nuts"],
  ["without eggs", "egg"],
  ["no tree-nuts", "tree_nut"],
])("preserves explicit exclusion in %s", (text, allergen) => {
  expect(resolveIntent(text, vague).allergens).toContain(allergen);
});
it("distinguishes ordered eggs from an egg exclusion", () => {
  expect(resolveIntent("egg fried rice without peanuts").allergens).toEqual([
    "peanut",
  ]);
});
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
