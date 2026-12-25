// Use the real Inspector launcher. Supply ephemeral credentials over a private
// stdin pipe so neither tokens nor preview IDs appear in OS command arguments.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const origin = "http://127.0.0.1:3200";
const pkg = ".local/inspector/node_modules/@modelcontextprotocol/inspector/";
const version = JSON.parse(readFileSync(pkg + "package.json", "utf8")).version;
const launcher = pathToFileURL(pkg + "clients/launcher/build/index.js").href;
const entry = `import {readFileSync} from 'node:fs';
const [url,...args]=JSON.parse(readFileSync(0,'utf8'));
process.argv=[process.execPath,'mcp-inspector',...args];
await import(url)`;
async function account() {
  const r = await fetch(origin + "/api/eval/token", {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      diet: "veg",
      allergens: ["peanut"],
      budget: 1000,
      city: "Bengaluru",
    }),
  });
  assert.equal(r.status, 200);
  const { token } = await r.json();
  assert.ok(token);
  return token;
}
// Complete direct HTTP checks before synchronous Inspector subprocesses
// can leave the parent event loop holding an idle keep-alive socket.
const unauthenticated = (await fetch(origin + "/mcp", { method: "POST" }))
  .status;
assert.equal(unauthenticated, 401);
const owner = await account();
if (process.argv.includes("--web")) {
  process.argv = [
    process.execPath,
    "mcp-inspector",
    "--server-url",
    origin + "/mcp",
    "--transport",
    "http",
    "--header",
    "Authorization: Bearer " + owner,
  ];
  await import(launcher);
} else {
  const methods = {};
  // Inspector can return an empty list for unsupported methods. Check the
  // authenticated JSON-RPC responses as well as the CLI discovery results.
  async function rpc(method, params = {}) {
    const response = await fetch(origin + "/mcp", {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + owner,
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    assert.equal(response.status, 200, method);
    const body = await response.json();
    assert.ok(body.id === 1 && body.result && !body.error, method);
    methods[method] = "success";
    return body.result;
  }
  const uri = "twiggy://guide/ordering";
  const prompt = "review-cart";
  const init = await rpc("initialize", {
    protocolVersion: "2025-11-25",
    clientInfo: { name: "twiggy-inspector-check", version: "1.0.0" },
    capabilities: {},
  });
  assert.equal(init.serverInfo.name, "twiggy-genie");
  const capabilities = Object.keys(init.capabilities).sort();
  for (const key of ["tools", "resources", "prompts"]) {
    assert.ok(capabilities.includes(key), "Missing MCP capability " + key);
  }
  const initialized = await fetch(origin + "/mcp", {
    method: "POST",
    redirect: "error",
    headers: {
      Authorization: "Bearer " + owner,
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      "MCP-Protocol-Version": init.protocolVersion,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    }),
  });
  assert.equal(initialized.status, 202);
  const directTools = (await rpc("tools/list")).tools;
  assert.ok((await rpc("resources/list")).resources.some((r) => r.uri === uri));
  assert.deepEqual(
    (await rpc("resources/templates/list")).resourceTemplates,
    [],
  );
  assert.ok((await rpc("prompts/list")).prompts.some((p) => p.name === prompt));
  assert.match(
    (await rpc("resources/read", { uri })).contents[0].text,
    /preview_order/,
  );
  assert.match(
    (await rpc("prompts/get", { name: prompt })).messages[0].content.text,
    /view_cart/,
  );
  function inspect(name, args = {}, token = owner) {
    const flags = name.includes("/")
      ? ["--method", name, ...(name === "tools/list" ? ["--strict"] : [])]
      : [
          "--method",
          "tools/call",
          "--tool-name",
          name,
          "--tool-args-json",
          JSON.stringify(args),
        ];
    const child = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", entry],
      {
        input: JSON.stringify([
          launcher,
          "--cli",
          origin + "/mcp",
          "--transport",
          "http",
          ...flags,
          "--format",
          "json",
          "--header",
          "Authorization: Bearer " + token,
        ]),
        timeout: 20000,
        encoding: "utf8",
        windowsHide: true,
      },
    );
    let out;
    try {
      out = JSON.parse(child.stdout);
    } catch {
      throw Error(
        "Inspector output unavailable for " +
          (name || "list") +
          " exit " +
          child.status,
      );
    }
    assert.ok(out.result, "No Inspector result for " + (name || "list"));
    assert.equal(child.status, out.result.isError ? 5 : 0, name);
    if (name === "tools/list") {
      assert.deepEqual(out.schemaFindings ?? [], []);
      assert.doesNotMatch(child.stderr, /Warning: tool|Error: tool/i);
    }
    return out.result;
  }
  const other = await account();
  assert.notEqual(owner, other);
  const rows = [];
  assert.ok(inspect("resources/list").resources.some((r) => r.uri === uri));
  assert.ok(inspect("prompts/list").prompts.some((p) => p.name === prompt));
  const tools = inspect("tools/list").tools;
  // Verify the schemas received by Inspector against the server's wire response.
  for (const tool of tools) {
    const direct = directTools.find((t) => t.name === tool.name);
    assert.deepEqual(tool.inputSchema, direct?.inputSchema, tool.name);
    assert.deepEqual(tool.outputSchema, direct?.outputSchema, tool.name);
  }
  assert.equal(directTools.length, tools.length);
  console.log("Discovery, resource read, prompt get and strict schemas passed");
  const discovered = tools.map((t) => t.name).sort();
  assert.equal(discovered.length, 14);
  assert.ok(tools.every((t) => t.inputSchema && t.outputSchema));
  const successful = new Set();
  function call(tool, args = {}, expected = null, token = owner) {
    const result = inspect(tool, args, token);
    const error = result.isError ? result.content[0].text : null;
    assert.equal(error, expected, tool);
    if (!expected) {
      assert.ok(result.structuredContent, tool);
      assert.ok(
        JSON.stringify(JSON.parse(result.content[0].text)) ===
          JSON.stringify(result.structuredContent),
        tool + " response mismatch",
      );
      successful.add(tool);
    }
    rows.push({
      tool,
      account: token === owner ? "owner" : "other",
      outcome: error || "success",
    });
    console.log(tool, error || "OK");
    return result.structuredContent;
  }
  const restaurant_id = "R001",
    dish_id = "D0001",
    cart_item_id = dish_id;
  const search = call("search_restaurants", { query: "dosa" });
  assert.ok(search.restaurants.some((r) => r.id === restaurant_id));
  const menu = call("get_menu", { restaurant_id });
  assert.equal(menu.dishes.length, 25);
  assert.ok(
    menu.dishes.some(
      (d) => d.id === dish_id && d.compatible && d.price === 343,
    ),
  );
  const initial = call("view_cart");
  assert.equal(initial.total, 0);
  const limited = call("set_cart_constraints", {
    budget: 700,
    allergens: ["gluten"],
  });
  assert.equal(limited.budget, 700);
  assert.ok(limited.constraints.allergens.includes("gluten"));
  call("add_to_cart", { dish_id: "D0002" }, "DIET_CONFLICT");
  call("add_to_cart", { dish_id: "D0003" }, "ALLERGEN_CONFLICT");
  call("add_to_cart", { dish_id, quantity: 3 }, "BUDGET_EXCEEDED");
  const added = call("add_to_cart", { dish_id });
  assert.equal(added.total, 343);
  assert.equal(call("view_cart", {}, null, other).total, 0);
  call(
    "update_cart_item",
    { cart_item_id, quantity: 2, expected_cart_version: initial.cart_version },
    "STALE_CART",
  );
  const old = call("preview_order");
  assert.equal(
    call("update_cart_item", {
      cart_item_id,
      quantity: 2,
      expected_cart_version: added.cart_version,
    }).total,
    686,
  );
  call(
    "place_order",
    { confirmation_id: old.confirmation_id },
    "CONFIRMATION_INVALIDATED",
  );
  const replacement = call("replace_cart_item", {
    cart_item_id,
    dish_id: "D0005",
  });
  assert.equal(replacement.items[0].id, "D0005");
  assert.equal(replacement.items[0].quantity, 2);
  assert.equal(replacement.total, 572);
  assert.equal(
    call("remove_cart_item", { cart_item_id: "D0005" }).items.length,
    0,
  );
  call("add_to_cart", { dish_id });
  const cleared = call("clear_cart", { approved: true });
  assert.equal(cleared.items.length, 0);
  assert.equal(cleared.budget, 1000);
  call("preview_order", {}, "EMPTY_CART");
  call("add_to_cart", { dish_id });
  const preview = call("preview_order");
  assert.ok(
    preview.confirmation_id &&
      preview.total === 343 &&
      preview.items.length === 1 &&
      preview.items[0].id === dish_id &&
      !preview.requires_additional_confirmation,
  );
  // Simulated approval fixture for a single verified item on this local test account.
  const approval = { confirmation_id: preview.confirmation_id };
  const order = call("place_order", approval);
  assert.ok(order.order_id && order.status === "PLACED" && order.total === 343);
  const ref = { order_id: order.order_id };
  assert.equal(call("track_order", ref).status, "PLACED");
  call("place_order", approval, "CONFIRMATION_INVALIDATED");
  call("track_order", ref, "RESOURCE_NOT_FOUND", other);
  assert.equal(call("cancel_order", ref).status, "CANCELLED");
  call("cancel_order", ref, "INVALID_ORDER_TRANSITION");
  const history = call("list_orders").orders;
  assert.ok(
    history.length === 1 &&
      history[0].order_id === order.order_id &&
      history[0].status === "CANCELLED",
  );
  assert.equal(call("view_cart").total, 0);
  assert.deepEqual([...successful].sort(), discovered);
  const report = {
    completed: new Date().toISOString(),
    inspector: version,
    node: process.version,
    endpoint: origin + "/mcp",
    transport: "Streamable HTTP",
    unauthenticated,
    methods,
    handshake: {
      protocol: init.protocolVersion,
      capabilities,
      initialized: initialized.status,
      matchingToolSchemas: tools.length,
    },
    inspectorDiscovery: { uri, prompt, strict: true, schemaFindings: [] },
    discovered,
    successfulTools: successful.size,
    menuSize: menu.dishes.length,
    previewTotal: preview.total,
    finalOrder: history[0].status,
    finalCartTotal: 0,
    calls: rows,
  };
  const file = ".local/inspector-" + Date.now() + ".json";
  writeFileSync(file, JSON.stringify(report, null, 2) + "\n");
  console.log("Passed", successful.size, "tools,", rows.length, "calls.", file);
}
