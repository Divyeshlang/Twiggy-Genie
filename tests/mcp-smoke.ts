import assert from "node:assert/strict";
import { client } from "../src/mcp";
import { names } from "../src/contracts";
const origin = process.env.APP_ORIGIN || "http://127.0.0.1:3100";
async function test() {
  const make = async () => {
    const r = await fetch(origin + "/api/eval/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        diet: "veg",
        allergens: ["peanut"],
        budget: 1000,
        city: "Bengaluru",
      }),
    });
    assert.equal(r.status, 200);
    return (await r.json()).token;
  };
  assert.equal((await fetch(origin + "/mcp", { method: "POST" })).status, 401);
  const t = await make(),
    t2 = await make();
  assert.notEqual(t, t2);
  assert.equal(
    (
      await fetch(origin + "/api/profile", {
        method: "PATCH",
        headers: { Authorization: "Bearer " + t },
        body: "{}",
      })
    ).status,
    403,
  );
  const c = await client(t, origin),
    other = await client(t2, origin);
  try {
    const tools = await c.list();
    assert.deepEqual(tools.tools.map((x) => x.name).sort(), [...names].sort());
    assert.ok((await c.call("search_restaurants")).restaurants.length);
    assert.equal(
      (await c.call("get_menu", { restaurant_id: "R001" })).dishes.length,
      25,
    );
    await assert.rejects(
      c.call("add_to_cart", { dish_id: "D0002" }),
      /DIET_CONFLICT/,
    );
    await c.call("add_to_cart", { dish_id: "D0001" });
    assert.equal((await other.call("view_cart")).total, 0);
    const { confirmation_id } = await c.call("preview_order");
    const { order_id } = await c.call("place_order", { confirmation_id });
    await assert.rejects(c.call("place_order", { confirmation_id }));
    assert.equal((await c.call("track_order", { order_id })).status, "PLACED");
    await assert.rejects(other.call("track_order", { order_id }));
    assert.equal(
      (await c.call("cancel_order", { order_id })).status,
      "CANCELLED",
    );
    console.log(
      "SDK over HTTP: 14 discovered, 8 mandatory exercised, isolation, replay and diet checks passed",
    );
  } finally {
    await c.close();
    await other.close();
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
