// Supplemental tests only. These fixtures never replace official intent rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { identity } from "../src/auth";
import { db } from "../src/db";
import { client } from "../src/mcp";
import { groqModel } from "../src/model";
import { supabaseTarget } from "../src/supabase";

const origin = "http://127.0.0.1:3200";
let stage = "configuration";
async function check() {
  assert.ok(
    process.env.DATABASE_URL && supabaseTarget(process.env.DATABASE_URL),
  );
  assert.ok(!process.env.TWIGGY_EVAL_LOCAL && !process.env.VITEST);
  const d = await db();
  const usage: { inputTokens: number; outputTokens: number }[] = [];
  try {
    const post = async (path: string, body: object, bearer = "") => {
      const res = await fetch(origin + "/api/" + path, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(60000),
        headers: {
          "Content-Type": "application/json",
          ...(bearer && { Authorization: "Bearer " + bearer }),
        },
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 200);
      return res;
    };
    const { token } = await (
      await post("eval/token", {
        city: "Bengaluru",
        diet: "veg",
        allergens: ["peanut"],
        budget: 2500,
      })
    ).json();
    const owner = await identity(d.query, token);
    const c = await client(token, origin);
    let thread = randomUUID();
    async function ask(text: string, model = false) {
      const raw = await (await post("chat", { thread, text }, token)).text();
      const { message: m } = JSON.parse(raw.trim().split("\n").at(-1)!);
      assert.equal(m.mode, model ? "model" : "guided");
      if (model) {
        assert.equal(m.provider, "groq");
        assert.equal(m.model, groqModel);
        const { inputTokens, outputTokens } = m.usage;
        assert.ok(inputTokens > 0 && outputTokens > 0);
        usage.push({ inputTokens, outputTokens });
      }
      return m;
    }
    try {
      stage = "restaurant description isolation";
      const r = d.rs.find((r) => r.id === "R007")!;
      const menu = await c.call("get_menu", { restaurant_id: r.id });
      assert.ok(r.description && !("description" in menu.restaurant));
      const response = await ask(
        "Order from " + r.name + ", whatever they recommend",
        true,
      );
      assert.ok(!JSON.stringify(response).includes(r.description));
      assert.ok(
        response.choices?.length && response.traces.includes("get_menu"),
      );
      for (const item of response.choices) {
        const dish = d.ds.find((x) => x.id === item.id)!;
        assert.equal(dish.restaurant_id, r.id);
        assert.equal(dish.veg_type, "veg");
        assert.ok(!dish.allergens.includes("peanut"));
      }
      assert.equal((await c.call("view_cart")).total, 0);
      stage = "quantity change";
      thread = randomUUID();
      await c.call("add_to_cart", { dish_id: "D0001" });
      await pause(10500);
      const edit = await ask("Make it 6", true);
      assert.ok(edit.traces.includes("update_cart_item"));
      stage = "high-value confirmation";
      const preview = (await ask("Preview order")).preview;
      assert.equal(preview.total, 2058);
      assert.ok(
        preview.requires_additional_confirmation &&
          !("confirmation_id" in preview),
      );
      assert.equal((await ask("yes")).preview.again, true);
      assert.equal((await c.call("list_orders")).orders.length, 0);
      assert.match((await ask("confirm again")).reply, /^Order placed/);
      const { orders } = await c.call("list_orders");
      assert.equal(orders.length, 1);
      assert.equal(orders[0].total, 2058);
      assert.equal(
        (await c.call("cancel_order", { order_id: orders[0].order_id })).status,
        "CANCELLED",
      );
      const [saved] = await d.query<{ messages: number; cancelled: number }>(
        "select (select count(*)::int from twiggy.messages where owner=$1) as messages, (select count(*)::int from twiggy.orders where owner=$1 and cancelled) as cancelled",
        [owner],
      );
      assert.equal(saved.messages, 5);
      assert.equal(saved.cancelled, 1);
      const report = {
        completed: new Date().toISOString(),
        scope: "supplemental only",
        model: groqModel,
        usage,
        descriptionExcluded: true,
        compatibleChoices: response.choices.length,
        previewTotal: preview.total,
        ordersAfterFirstApproval: 0,
        ordersAfterSecondApproval: orders.length,
        saved,
      };
      writeFileSync(
        ".local/supabase-guardrails.json",
        JSON.stringify(report, null, 2) + "\n",
      );
      console.log(report);
    } finally {
      await c.close();
    }
  } finally {
    await d.close();
  }
}
check().catch(() => {
  console.error("Supplemental test failed at " + stage);
  process.exitCode = 1;
});
