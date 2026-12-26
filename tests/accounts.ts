import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const base = (process.env.APP_ORIGIN || "http://127.0.0.1:3100") + "/api/";
const profile = { diet: "veg", allergens: [], budget: 800, city: "Bengaluru" };
const credentials = {
  email: randomUUID() + "@example.invalid",
  password: randomUUID(),
};
const call = (
  path: string,
  cookie = "",
  data?: object,
  method = data ? "POST" : "GET",
) =>
  fetch(base + path, {
    method,
    headers: { cookie, "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
const cookie = (r: Response) => r.headers.get("set-cookie")!.split(";")[0];
async function test() {
  const web = cookie(await call("signup", "", { ...credentials, profile }));
  const duplicate = await call("signup", "", { ...credentials, profile });
  assert.equal(duplicate.status, 422);
  assert.ok(!duplicate.headers.has("set-cookie"));
  assert.equal(
    (await call("login", "", { ...credentials, password: randomUUID() }))
      .status,
    401,
  );
  assert.equal((await call("profile", web)).status, 200);
  const before = (await (await call("cart", web)).json()).cart_version;
  assert.equal(
    (
      await fetch(base + "profile", {
        method: "PATCH",
        headers: { cookie: web, "Content-Type": "application/json" },
        body: "null",
      })
    ).status,
    400,
  );
  assert.equal(
    (await call("profile", web, { ...profile, budget: 950 }, "PATCH")).status,
    200,
  );
  assert.equal(
    (await (await call("cart", web)).json()).cart_version,
    before + 1,
  );
  assert.equal(
    (
      await (
        await call("cart/items", web, {
          dish_id: "D0001",
          expected_cart_version: before,
        })
      ).json()
    ).code,
    "STALE_CART",
  );
  const { token } = await (await call("mcp/tokens", web, {})).json();
  assert.equal((await call("profile", "twiggy=" + token)).status, 403);
  assert.equal((await call("logout", web, {})).status, 200);
  assert.equal((await call("profile", web)).status, 401);
  const second = cookie(await call("login", "", credentials));
  assert.equal((await (await call("profile", second)).json()).budget, 950);
  await call("mcp/tokens", second, undefined, "DELETE");
  assert.equal((await call("cart", "twiggy=" + token)).status, 401);
  const thread = randomUUID();
  assert.equal(
    (await call("chat", "twiggy=" + token, { thread, text: "Preview order" }))
      .status,
    401,
  );
  const chat = async (text: string) =>
    JSON.parse(
      (await (await call("chat", second, { text, thread })).text())
        .trim()
        .split("\n")
        .at(-1)!,
    ).message;
  assert.equal((await chat("Yes")).traces.length, 0);
  await call("cart/items", second, { dish_id: "D0001" });
  const edit = await chat("Make it two");
  assert.ok(
    edit.traces.includes("update_cart_item"),
    "Quantity edit failed in " + edit.mode + " mode",
  );
  console.log("Quantity edit mode", edit.mode, edit.model || "local");
  assert.equal((await (await call("cart", second)).json()).total, 686);
  const m = await chat("Preview order");
  assert.equal(m.preview.total, 686);
  assert.ok(!("confirmation_id" in m.preview));
  // Reusing a thread UUID in another account must not expose or invalidate
  // the original account's active preview.
  const other = cookie(await call("guest", "", profile));
  const foreign = await call("chat", other, { thread, text: "Yes" });
  const last = JSON.parse((await foreign.text()).trim().split("\n").at(-1)!);
  assert.equal(last.message.traces.length, 0);
  assert.ok(!last.message.preview);
  await call("logout", other, {});
  const history = await (await call("conversations", second)).json();
  assert.ok(
    history.length &&
      history.every((r: { body: object }) => !("preview" in r.body)),
  );
  await call("cart/items/D0001", second, { quantity: 1 }, "PATCH");
  assert.match((await chat("Yes")).reply, /INVALIDATED/);
  assert.equal((await (await call("orders", second)).json()).orders.length, 0);
  await call("logout", second, {});
  console.log(
    "Profile persistence, wrong password, logout, token revocation, multi-turn editing and stale approval passed",
  );
}
test().catch((e) => {
  console.error(e.message.slice(0, 140));
  process.exitCode = 1;
});
