import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { db } from "../src/db";
import { identity } from "../src/auth";
import { client } from "../src/mcp";
import { supabaseTarget } from "../src/supabase";

// Keep the synthetic bearer token in memory across two separate Next processes.
const origin = "http://127.0.0.1:3210";
let stage = "configuration";
async function withServer(run: () => Promise<void>) {
  const child = spawn(
    process.execPath,
    [
      "--use-system-ca",
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3210",
    ],
    {
      env: { ...process.env, APP_ORIGIN: origin },
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  const exited = once(child, "exit");
  let ready = false;
  child.stdout.on("data", (data) => {
    if (String(data).includes("Ready in")) ready = true;
  });
  try {
    for (let i = 0; i < 150 && !ready && child.exitCode === null; i++)
      await delay(100);
    assert.ok(ready && child.exitCode === null);
    await run();
  } finally {
    if (child.exitCode === null) child.kill();
    await exited;
  }
}
async function main() {
  assert.ok(
    process.env.DATABASE_URL && supabaseTarget(process.env.DATABASE_URL),
  );
  assert.ok(!process.env.VITEST && !process.env.TWIGGY_EVAL_LOCAL);
  const database = await db();
  let token = "",
    order = "",
    version = 0;
  try {
    stage = "first process";
    await withServer(async () => {
      const response = await fetch(origin + "/api/eval/token", {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: "Bengaluru",
          diet: "veg",
          allergens: ["peanut"],
          budget: 1000,
        }),
      });
      assert.equal(response.status, 200);
      token = (await response.json()).token;
      stage = "independent Supabase identity check";
      await database.tx((q) => identity(q, token));
      const c = await client(token, origin);
      try {
        stage = "simulated checkout";
        await c.call("add_to_cart", { dish_id: "D0001" });
        const preview = await c.call("preview_order");
        assert.ok(
          preview.total === 343 &&
            preview.items.length === 1 &&
            preview.items[0].id === "D0001",
        );
        order = (
          await c.call("place_order", {
            confirmation_id: preview.confirmation_id,
          })
        ).order_id;
        assert.ok(order);
        assert.equal(
          (await c.call("cancel_order", { order_id: order })).status,
          "CANCELLED",
        );
        const cart = await c.call("add_to_cart", {
          dish_id: "D0005",
          quantity: 2,
        });
        assert.equal(cart.total, 572);
        version = cart.cart_version;
      } finally {
        await c.close();
      }
    });
    stage = "second process";
    await withServer(async () => {
      const c = await client(token, origin);
      try {
        stage = "persisted cart and order";
        const cart = await c.call("view_cart");
        assert.ok(
          cart.cart_version === version &&
            cart.total === 572 &&
            cart.items.length === 1 &&
            cart.items[0].id === "D0005" &&
            cart.items[0].quantity === 2,
        );
        const { orders } = await c.call("list_orders");
        assert.ok(
          orders.length === 1 &&
            orders[0].order_id === order &&
            orders[0].total === 343 &&
            orders[0].status === "CANCELLED",
        );
        assert.equal((await c.call("clear_cart", { approved: true })).total, 0);
      } finally {
        await c.close();
      }
    });
    const result = {
      completed: new Date().toISOString(),
      provider: "Supabase PostgreSQL",
      appProcesses: 2,
      port: 3210,
      authenticatedAfterRestart: true,
      independentDatabaseLookup: true,
      cartVersionMatched: true,
      quantity: 2,
      cartTotal: 572,
      orderTotal: 343,
      orderStatus: "CANCELLED",
      finalCartTotal: 0,
    };
    writeFileSync(
      ".local/supabase-persistence.json",
      JSON.stringify(result, null, 2) + "\n",
    );
    console.log(result);
  } finally {
    await database.close();
  }
}
main().catch(() => {
  console.error("Persistence test failed at " + stage);
  process.exitCode = 1;
});
