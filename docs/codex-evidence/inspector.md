# MCP Inspector verification · 25 December 2026

## Protocol verification · 13:33 UTC

The [latest run](test-results/inspector-handshake.json) negotiated MCP 2025-11-25 and verified the server advertised tools, resources and prompts. The initialized notification returned HTTP 202. The test compared every input and output schema from the direct tools/list response with Inspector's strict CLI results. All 14 pairs matched, with zero warnings or errors. Direct list, resource read and prompt retrieval checks passed.

In a fresh Edge session, all four list requests showed OK. All 14 tool panels opened without warnings. The Prompts and Resources tabs displayed review-cart and ordering-guide. The 28 CLI calls matched the prior run, including nine expected rejections. The simulated order was cancelled and the cart finished empty. No server changes were needed for this run.

## Repeat verification · 13:31 UTC

The [fresh report](test-results/inspector-recheck.json) on commit `da1de27` matched the 13:27 UTC report in every field except completion time. Inspector 2.20.0 found no schema warnings or errors. All 14 tools succeeded on port 3200 across 28 calls, including nine expected rejections. The simulated order ended cancelled and the cart was empty.

In a fresh Edge session, all four list requests returned OK. Each of the 14 tool panels opened without a portability warning. [Discovery screenshot](screenshots/inspector-discovery-recheck.png) · [Tool panel screenshot](screenshots/inspector-schemas-recheck.png)

## Schema and discovery retest · 13:27 UTC

Inspector 2.20.0 reported **zero warnings and zero errors** on the rebuilt local server at `http://127.0.0.1:3200/mcp`. [Before](test-results/inspector-before.json) and [after](test-results/inspector-fixed.json) preserve the diagnostic results. All 28 tool outcomes matched the earlier run, including 19 successful calls covering 14 distinct tools and nine expected rejections.

| Check | Before | After |
|---|---|---|
| Strict tool schema inspection | 23 untyped output warnings across 14 tools | No findings |
| resources/list | Method not found | ordering-guide |
| prompts/list | Method not found | review-cart |
| resources/templates/list | Method not found | Valid empty list |
| resources/read and prompts/get | Unavailable | Guide text and review instructions retrieved |

The first test checked tool execution but missed portability warnings and optional discovery. Inspector CLI could return empty lists even when direct JSON-RPC responses contained error -32601. The revised test checks authenticated responses directly, verifies the guide and prompt contents, and checks strict CLI findings independently of the exit code.

The server now describes the returned fields explicitly. A first pass exposed additional nullable type warnings. Explicit branches for nonempty conflict codes and null resolved them. The ordering guide is static and the cart review prompt only returns instructions. Neither endpoint changes cart state.

Headless Edge verified the four successful list messages and opened each of the 14 tool panels. Reconnect an existing Inspector session to refresh the capabilities and distinguish new requests from old messages.

![Successful list requests](screenshots/inspector-discovery-fixed.png)

![Updated add_to_cart panel and tools](screenshots/inspector-schemas-fixed.png)

## Original local tool test

The existing Twiggy Genie production server answered on `http://127.0.0.1:3200/mcp`. Inspector 2.20.0 ran on an isolated Node 24.24.0 runtime. Both listeners were bound to loopback. No cloud connection, deployment or Groq inference was needed for the tool calls.

The Inspector web client connected over Streamable HTTP and listed all 14 tools. The Inspector CLI executed all 14 against two disposable profiles. The final run had 19 successful calls and nine expected rejections. A separate request without credentials returned HTTP 401. The [report](test-results/inspector.json) omits credentials, confirmation values and order IDs.

| Tested operations | Observed result |
|---|---|
| search_restaurants, get_menu | Dosa search included R001. The menu had 25 dishes including D0001 at ₹343. |
| view_cart, set_cart_constraints | New cart empty. Applied a ₹700 limit and gluten exclusion. A second profile saw an empty cart after the owner added a dish. |
| add_to_cart, update_cart_item | One dosa cost ₹343 and two cost ₹686. Diet, allergen, budget and stale version violations were rejected. |
| replace_cart_item, remove_cart_item, clear_cart | Two Idli Sambar portions cost ₹572. Removal emptied the cart. Clearing a refilled cart restored the ₹1,000 profile budget. |
| preview_order, place_order | Empty preview, invalidated approval and replay were rejected. The test simulated approval for one verified ₹343 dosa. |
| track_order, cancel_order, list_orders | Owner saw PLACED. The other account was denied access. Cancellation succeeded once, repeat cancellation failed and history showed one CANCELLED order. The cart finished empty. |

The first harness attempt hit a closed idle HTTP socket after the synchronous CLI calls. Moving the unauthenticated check before the subprocesses resolved it. Two subsequent full runs passed. No application change was necessary. This checks local interoperability. Public access and hosted isolation remain untested.

[Reproduction steps](../../README.md#local-mcp-inspector-on-port-3200) · [Test harness](../../tests/inspector.mjs)

![Connected Inspector session](screenshots/inspector-connection.png)

![Inspector tool list](screenshots/inspector-tools.png)
