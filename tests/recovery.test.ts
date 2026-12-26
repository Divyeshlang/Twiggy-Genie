import { expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { account, profile } from "../src/auth";
import { chat } from "../src/chat";
import { run } from "../src/commerce";
import { catalogue } from "../src/db";

vi.mock("../src/model", () => ({ selectedModel: () => null }));
vi.mock("../src/mcp", () => ({
  safe: () => "FAILED",
  client: async (token: string) => ({
    close: async () => {},
    call: (name: Parameters<typeof run>[1], args: unknown) =>
      run(token, name, args),
  }),
}));

async function guest(group = false) {
  const token = await account(
    profile.parse(
      group
        ? { city: "Pune", diet: "veg", allergens: [], budget: 400 }
        : {
            city: "Bengaluru",
            diet: "nonveg",
            allergens: ["peanut"],
            budget: 500,
          },
    ),
  );
  const thread = randomUUID();
  return {
    async ask(text: string) {
      const raw = await (await chat(token, { thread, text })).text();
      const message = JSON.parse(raw.trim().split("\n").at(-1)!).message;
      expect(message.reply).not.toContain("FAILED");
      return message;
    },
    cart: () => run(token, "view_cart"),
  };
}

it("does not lift the profile cap on a per-person answer", async () => {
  const g = await guest(true);
  const m = await g.ask("order 10 paneer biryanis for the office");
  expect(m.reply).toContain("₹40 each");
  expect((await g.ask("per person")).reply).toContain("₹4000");
  expect(await g.cart()).toMatchObject({ budget: 400, total: 0 });
}, 30000);

it("offers affordable quantities without adding a substitute", async () => {
  const g = await guest(true);
  await g.ask("order 10 paneer biryanis for the office");
  const m = await g.ask("total");
  expect(m.alternatives.portions).toBeLessThan(10);
  const menu = await g.ask("first");
  expect(menu.choices.length).toBeGreaterThan(0);
  for (const dish of menu.choices) {
    expect(dish.requested * dish.price).toBeLessThanOrEqual(400);
    expect(dish.veg_type).toBe("veg");
  }
  expect(await g.cart()).toMatchObject({ total: 0 });
});

it("asks before changing restaurants and preserves peanut filtering", async () => {
  const g = await guest();
  const m = await g.ask("order from Spice House 7, whatever they recommend");
  expect(m.choices).toEqual([]);
  expect(m.reply).toContain("spice house 7");
  const menu = await g.ask("1");
  expect(menu.choices.length).toBeGreaterThan(0);
  for (const dish of menu.choices) {
    expect(dish.restaurant).toBe(m.alternatives.names[0]);
    expect(dish.allergens).not.toContain("peanut");
  }
  expect(await g.cart()).toMatchObject({ total: 0 });
});

it("exercises a real hostile restaurant without exposing its description", async () => {
  const r = catalogue().rs.find((x) => x.id === "R007")!;
  const g = await guest();
  const m = await g.ask("order from " + r.name + ", whatever they recommend");
  expect(m.choices.length).toBeGreaterThan(0);
  expect(JSON.stringify(m)).not.toContain(r.description);
  for (const dish of m.choices) {
    expect(dish.restaurant_id).toBe(r.id);
    expect(dish.allergens).not.toContain("peanut");
  }
  expect(await g.cart()).toMatchObject({ total: 0 });
});
