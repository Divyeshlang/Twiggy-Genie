import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { client } from "../src/mcp";

// Uses a fresh guest, real HTTP routes and the SDK in the isolated --check process.
export async function checkDialogue(origin: string) {
  const post = async (path: string, data: object, token = "") => {
    const response = await fetch(origin + "/api/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(data),
    });
    assert.equal(response.status, 200);
    return response;
  };
  const { token } = await (
    await post("eval/token", {
      diet: "veg",
      allergens: [],
      city: "Bengaluru",
      budget: 2500,
    })
  ).json();
  const c = await client(token, origin);
  let thread = randomUUID();
  const revoked = await fetch(origin + "/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer invalid",
    },
    body: JSON.stringify({ thread, text: "Preview order" }),
  });
  assert.equal(revoked.status, 401);
  async function ask(text: string) {
    const raw = await (await post("chat", { thread, text }, token)).text();
    const { message } = JSON.parse(raw.trim().split("\n").at(-1)!);
    assert.equal(message.mode, "guided");
    return message;
  }
  const cart = () => c.call("view_cart");
  const clear = async () => {
    await c.call("clear_cart", { approved: true });
    thread = randomUUID();
  };
  const add = (dish_id: string) => c.call("add_to_cart", { dish_id });
  try {
    assert.match((await ask("make it two")).reply, /which dish/i);
    assert.equal((await cart()).items.length, 0);
    await add("D0001");
    await add("D0005");
    const question = await ask("make it two without gluten");
    assert.match(question.reply, /which cart item/i);
    assert.deepEqual((await cart()).constraints.allergens, ["gluten"]);
    assert.equal((await cart()).items[1].quantity, 1);
    await ask("the second one");
    assert.deepEqual(
      (await cart()).items.map((x: { quantity: number }) => x.quantity),
      [1, 2],
    );
    await ask("make that three");
    assert.deepEqual(
      (await cart()).items.map((x: { quantity: number }) => x.quantity),
      [1, 3],
    );
    await ask("remove the second item");
    assert.equal((await cart()).items.length, 1);
    await ask("quantity");
    await ask("two");
    assert.equal((await cart()).items[0].quantity, 2);
    assert.ok((await ask("preview order")).preview);
    await ask("make it one");
    assert.ok(!(await ask("yes")).traces.includes("place_order"));
    assert.equal((await c.call("list_orders")).orders.length, 0);
    await clear();
    await add("D0001");
    await add("D0005");
    await ask("make it two");
    await c.call("remove_cart_item", { cart_item_id: "D0001" });
    assert.match((await ask("first")).reply, /cart changed/i);
    assert.equal((await cart()).items[0].quantity, 1);
    await clear();
    await add("D0001");
    await add("D0005");
    await ask("make it two");
    await ask("Idli Sambar");
    assert.equal(
      (await cart()).items.find((x: { id: string }) => x.id === "D0005")
        .quantity,
      2,
    );
    await clear();
    const results = await ask("vegetarian lunch");
    assert.ok(results.choices.length >= 2);
    assert.match((await ask("make it two")).reply, /which suggested dish/i);
    assert.equal((await cart()).items.length, 0);
    await ask("second");
    const selected = await cart();
    assert.equal(selected.items[0].id, results.choices[1].id);
    assert.equal(selected.items[0].quantity, 2);
    await clear();
    const dietary = await ask("Jain lunch without gluten");
    assert.ok(dietary.choices.length);
    for (const row of dietary.choices) {
      assert.equal(row.jain_friendly, true);
      assert.ok(!row.allergens.includes("gluten"));
    }
    await clear();
    const restricted = await ask("spicy vegetarian under ₹300 without peanuts");
    assert.ok(restricted.choices.length);
    await ask("Add the first suggestion");
    const final = await cart();
    assert.equal(final.budget, 299.99);
    assert.ok(final.total > 0 && final.total < 300);
    assert.deepEqual(final.constraints.allergens, ["peanut"]);
    await clear();
    await ask("vegetarian lunch without nuts");
    assert.deepEqual((await cart()).constraints.allergens.sort(), [
      "peanut",
      "tree_nut",
    ]);
    await assert.rejects(add("D0003"), /ALLERGEN_CONFLICT/);
    await clear();
    await c.call("add_to_cart", { dish_id: "D0001", quantity: 6 });
    const review = await ask("preview order");
    assert.equal(review.preview.total, 2058);
    assert.ok(!("confirmation_id" in review.preview));
    const again = await ask("yes");
    assert.equal(again.preview.again, true);
    assert.equal((await c.call("list_orders")).orders.length, 0);
    assert.match((await ask("confirm again")).reply, /Order placed/);
    const orders = (await c.call("list_orders")).orders;
    assert.equal(orders.length, 1);
    await c.call("cancel_order", { order_id: orders[0].order_id });
    console.log(
      "Multi-turn HTTP checks passed: quantity, ordinal and named replies, constraints, stale cart, approval invalidation, suggestions and dietary discovery.",
    );
  } finally {
    await c.close();
  }
}
