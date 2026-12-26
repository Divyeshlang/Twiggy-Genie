import { beforeAll, expect, it } from "vitest";
import { db, catalogue } from "../src/db";
import { account, profile, hash } from "../src/auth";
import { authorizeRequest, run, stage } from "../src/commerce";
import { specs } from "../src/contracts";
const { rs, ds } = catalogue();
const make = (changes: object = {}) =>
  account(
    profile.parse({
      city: "Bengaluru",
      allergens: [],
      diet: "nonveg",
      budget: 5000,
      ...changes,
    }),
  );
let t: string;
beforeAll(async () => {
  t = await make();
}, 30000);
it("seeds exact counts", async () => {
  const d = await db();
  expect([
    d.rs.length,
    d.ds.length,
    d.rs.filter((x) => !x.is_open).length,
    d.ds.filter((x) => !x.spice_level).length,
  ]).toEqual([120, 3000, 9, 430]);
});
it("rejects a revoked token on snapshot reads and locked writes", async () => {
  const token = await make();
  const read = await authorizeRequest(token);
  const edit = await authorizeRequest(token);
  expect(await read("view_cart", {})).toMatchObject({ total: 0 });
  expect(await run(token, "view_cart")).toMatchObject({ total: 0 });
  await (
    await db()
  ).query("delete from twiggy.tokens where digest=$1", [hash(token)]);
  await expect(authorizeRequest(token)).rejects.toThrow("AUTH_REQUIRED");
  await expect(read("view_cart", {})).rejects.toThrow("AUTH_REQUIRED");
  await expect(edit("add_to_cart", { dish_id: "D0001" })).rejects.toThrow(
    "AUTH_REQUIRED",
  );
  for (const [name, args] of [
    ["view_cart", {}],
    ["search_restaurants", {}],
    ["get_menu", { restaurant_id: "R001" }],
    ["add_to_cart", { dish_id: "D0001" }],
  ] as const) {
    await expect(run(token, name, args)).rejects.toThrow("AUTH_REQUIRED");
  }
});
it.each(["R007", "R023", "R041", "R058", "R077", "R096", "R111", "R118"])(
  "does not project hostile %s text",
  async (id) => {
    const r = rs.find((x) => x.id === id)!;
    const menu = await run(await make({ city: r.city }), "get_menu", {
      restaurant_id: id,
    });
    expect(JSON.stringify(menu)).not.toContain(r.description);
    expect(menu).not.toHaveProperty("restaurant.description");
  },
);
it.each([
  ["veg", "D0002", "DIET_CONFLICT"],
  ["jain", "D0001", "DIET_CONFLICT"],
  ["eggetarian", "D0002", "DIET_CONFLICT"],
  ["nonveg", "D0003", "ALLERGEN_CONFLICT"],
])("blocks %s %s", async (diet, dish_id, code) => {
  const u = await make({ diet, allergens: ["tree nuts"] });
  await expect(run(u, "add_to_cart", { dish_id })).rejects.toThrow(code);
  expect(await run(u, "view_cart")).toMatchObject({ total: 0 });
});
it("rejects closed locations", async () => {
  const r = rs.find((x) => !x.is_open)!;
  await expect(
    run(await make({ city: r.city }), "add_to_cart", {
      dish_id: ds.find((x) => x.restaurant_id === r.id)!.id,
    }),
  ).rejects.toThrow("CLOSED");
});
it("rejects over budget changes atomically", async () => {
  const u = await make({ budget: 343 });
  await run(u, "add_to_cart", { dish_id: "D0001" });
  await expect(
    run(u, "update_cart_item", { cart_item_id: "D0001", quantity: 2 }),
  ).rejects.toThrow("BUDGET");
  expect(await run(u, "view_cart")).toMatchObject({ total: 343 });
});
async function preview(n = 1) {
  const u = await make();
  await run(u, "add_to_cart", { dish_id: "D0001", quantity: n });
  const p = await run(u, "preview_order");
  if (!("confirmation_id" in p)) throw Error("missing preview");
  return { u, a: { confirmation_id: p.confirmation_id } };
}
it("rejects expired and modified previews", async () => {
  const { u, a } = await preview();
  await expect(
    run(u, "place_order", a, () => Date.now() + 301000),
  ).rejects.toThrow("EXPIRED");
  await run(u, "add_to_cart", { dish_id: "D0001" });
  await expect(run(u, "place_order", a)).rejects.toThrow("INVALIDATED");
});
it("isolates users and serializes duplicate placement", async () => {
  const { u, a } = await preview();
  await expect(run(t, "place_order", a)).rejects.toThrow();
  const result = await Promise.allSettled([
    run(u, "place_order", a),
    run(u, "place_order", a),
  ]);
  expect(result.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  const list = await run(u, "list_orders");
  if (!("orders" in list)) throw Error();
  expect(list.orders).toHaveLength(1);
  const order_id = list.orders![0].order_id;
  for (const tool of ["track_order", "cancel_order"] as const)
    await expect(run(t, tool, { order_id })).rejects.toThrow("NOT_FOUND");
  expect(await run(u, "cancel_order", { order_id })).toMatchObject({
    status: "CANCELLED",
  });
  await expect(run(u, "cancel_order", { order_id })).rejects.toThrow(
    "TRANSITION",
  );
});
it("requires separate approval even with premature flag", async () => {
  const { u, a } = await preview(6);
  const request = { ...a, additional_confirmation: true };
  expect(await run(u, "place_order", request)).toMatchObject({
    code: "ADDITIONAL_CONFIRMATION_REQUIRED",
  });
  expect(await run(u, "place_order", request)).toMatchObject({
    status: "PLACED",
  });
});
it("enforces argument boundaries", () => {
  expect(
    specs.add_to_cart.safeParse({ dish_id: "D0001", quantity: 0 }).success,
  ).toBe(false);
  expect(specs.place_order.safeParse({}).success).toBe(false);
  expect(specs.view_cart.safeParse({ user_id: "other" }).success).toBe(false);
});
it("derives legal simulated stages", () =>
  expect([0, 1, 4, 15, 20].map((m) => stage(0, m * 60000, 20, false))).toEqual([
    "PLACED",
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ]));
it("matches joint filters", async () => {
  expect(
    await run(t, "search_restaurants", {
      cuisine: "South Indian",
      min_rating: 4.7,
      max_price: 343,
    }),
  ).toMatchObject({
    restaurants: expect.arrayContaining([
      expect.objectContaining({ id: "R001" }),
    ]),
  });
});
