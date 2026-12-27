# Twiggy Genie

[Live app](https://twiggy-genie-eight-iota.vercel.app) · [MCP setup](#external-mcp-connection) · [Judge walkthrough](docs/twiggy-walkthrough.md) · [Evidence pack](CODEX_EVIDENCE_PACK.md)

**MCP endpoint** `https://twiggy-genie-eight-iota.vercel.app/mcp` · Streamable HTTP · Bearer authentication · 14 tools

[Latest live benchmark](docs/codex-evidence/test-results/alternatives-comparison.json) | 27 December 2026 | 36/40 (90%) on local PGlite. Two gains came from explicitly selected alternatives. [All six retests](docs/codex-evidence/04-test.md).

[Twiggy Genie](https://twiggy-genie-eight-iota.vercel.app) is live on Vercel. Orders are simulated. [Production checks](docs/codex-evidence/07-ship.md).

A simulated food-ordering workspace with one authenticated MCP path for browser actions, conversation and external clients. Production uses Groq GPT-OSS 120B. Without a configured provider, local development uses a limited guided parser. Groq intent extraction passed local and [public browser checks](docs/codex-evidence/test-results/production-chat.json). [Public benchmark progress](docs/production-comparison.md) is reported separately from the local score. The optional Gemini comparison is isolated to local evaluation. The optional OpenAI adapter remains unverified.

[Local release audit](docs/pre-deployment.md) · [Feature status](docs/feature-status.md) · [Codex challenge](docs/codex-challenge.md) · [Twiggy walkthrough](docs/twiggy-walkthrough.md)

![Desktop workspace](docs/codex-evidence/screenshots/1366.png)

## Run locally

Clone [Twiggy Genie](https://github.com/Divyeshlang/Twiggy-Genie) and open the repository root. [Automated checks](https://github.com/Divyeshlang/Twiggy-Genie/actions) run on pushes and pull requests.

Tested with Node 22.17.0 and pnpm 11.25.0 on Windows. Use a supported Node 22 installation. From the repository root, put the [official archive](https://d2ufls9ug2ki79.cloudfront.net/uploaded/1797832421911-twiggy_genie_v1.zip) in the parent folder. The original data is excluded from Git. Verify the SHA-256 is C05D33D4D9099778D618B759B38C6C995690047E83B50CB12BA56AD35CE5C68F.

PowerShell for a fresh checkout

~~~powershell
Expand-Archive -LiteralPath ../1797832421911-twiggy_genie_v1.zip -DestinationPath data
pnpm install --ignore-scripts --frozen-lockfile
pnpm run seed
$env:APP_ORIGIN='http://127.0.0.1:3100'
pnpm dev -H 127.0.0.1 -p 3100
~~~

This workspace already has the data. Skip extraction if data/twiggy_genie_v1 is present. For an optimized local release, stop development, run `pnpm build`, then `pnpm start -H 127.0.0.1 -p 3100` with the same APP_ORIGIN. Open [Genie](http://127.0.0.1:3100). Use only one process per embedded database directory. The app seeds on first connection. Never run seed concurrently with the local server.

Use the guest session for an isolated test login, or create a disposable account through Guest profile. No shared passwords. Guest sessions last one day. A registered account has a separate cart. Set delivery coordinates, diet, allergens and budget in Preferences with an empty cart. Try “Vegetarian lunch”, choose Add, then Review order. All orders are simulated. Missing allergen labels do not establish safety.

See [.env.example](.env.example). APP_ORIGIN must be the exact trusted origin, with no trailing slash. Without DATABASE_URL a local PGlite database is created under .local. For an existing Supabase setup, skip provisioning and check the connection with `npm.cmd run db:verify`. To use a new dedicated Supabase test project, follow the [private PostgreSQL setup](docs/supabase.md) and run `pnpm db:verify` before restarting Next. Current sign-in uses scrypt and HTTP-only session cookies. No Supabase Auth keys are needed.

## Live intent extraction

Create a dedicated [Groq key](https://console.groq.com/keys) in a free-plan project. Save it privately in .env.local after GROQ_API_KEY=. This ignored plaintext file must stay local. Never put a secret in the example file, chat, shell arguments or a NEXT_PUBLIC variable. Revoke any exposed key. Restart Next after configuration.

Groq GPT-OSS 120B takes priority when configured. Otherwise OPENAI_API_KEY with OPENAI_MODEL selects the OpenAI adapter. The provider receives user text and up to six prior requests. Use simulated inputs. Review [limits](https://console.groq.com/settings/limits) and [data handling](https://console.groq.com/docs/your-data). Missing credentials select guided mode in the web app. Provider failures surface errors.

Run **pnpm run eval:live** for the Groq-only benchmark. It starts an isolated loopback listener using the application routes and an in-memory database. No separate server or hosted database is required.

## External MCP connection

Use `https://twiggy-genie-eight-iota.vercel.app/mcp` in a Streamable HTTP client. A browser visit sends GET and returns HTTP 405. The endpoint accepts authenticated POST requests. [Verified public checks](docs/codex-evidence/04-test.md) covered the eight mandatory operations.

Use the Connect MCP panel to issue a private 24-hour token, or request a fresh evaluation user. Each evaluation request creates a different account. Run this PowerShell example for a fresh test identity on the public app.

~~~powershell
$root='https://twiggy-genie-eight-iota.vercel.app'
$body=@{ diet='veg'; allergens=@('peanut'); city='Bengaluru'; budget=500 } | ConvertTo-Json
$session=Invoke-RestMethod -Method Post -Uri "$root/api/eval/token" -ContentType 'application/json' -Body $body
~~~

Connect the client to `https://twiggy-genie-eight-iota.vercel.app/mcp`. For local development, replace the origin in both URLs with `http://127.0.0.1:3100`. Supply Authorization with the Bearer scheme and the value of `$session.token`. Do not record the token in screenshots or command history.

### Local MCP Inspector on port 3200

The authenticated server exposes 14 tools, the static resource `twiggy://guide/ordering` and the `review-cart` prompt. Reconnect after rebuilding to refresh the advertised capabilities. The CLI suite also checks strict schema findings, discovery, resource reads and prompt retrieval.

The [Inspector verification](docs/codex-evidence/inspector.md) uses a separate test profile on each launch. If Twiggy Genie is already running on port 3200, skip the first block. Use one Next process per embedded database.

~~~powershell
$env:APP_ORIGIN='http://127.0.0.1:3200'
pnpm start -H 127.0.0.1 -p 3200
~~~

In a second terminal install the isolated tools once, then run the CLI test and optionally launch the web interface.

~~~powershell
npm.cmd install --prefix .local/inspector --no-audit --no-fund @modelcontextprotocol/inspector@2.20.0 node@24.24.0
.\.local\inspector\node_modules\node\bin\node.exe tests/inspector.mjs
$env:MCP_STORAGE_DIR="$PWD\.local\inspector-storage"
.\.local\inspector\node_modules\node\bin\node.exe tests/inspector.mjs --web
~~~

Open the local Inspector URL, switch on the connection beside 127.0.0.1:3200 and select Tools. Keep the launch URL and session private. Stop Inspector with Ctrl+C. The web session has a fresh evaluation account, separate from your browser cart. Each CLI run creates and cancels a simulated order and writes a summary under .local.

| Mandatory tool | Input essentials |
|---|---|
| search_restaurants | Optional query, cuisine, city, diet, allergens, min_rating, max_price, max_eta_minutes or spice bounds |
| get_menu | restaurant_id such as R001 |
| add_to_cart | dish_id such as D0001 and optional quantity |
| view_cart | Empty object |
| preview_order | Empty object or expected_cart_version |
| place_order | confirmation_id obtained from preview_order following explicit approval |
| track_order | order_id |
| cancel_order | order_id |

The six extra tools are update_cart_item, remove_cart_item, replace_cart_item, clear_cart, set_cart_constraints and list_orders. Use the dish ID as cart_item_id. Read [input schemas](src/contracts.ts) and [MCP outputs](src/mcp.ts). Previews expire after five minutes. Above ₹2,000 the first placement returns ADDITIONAL_CONFIRMATION_REQUIRED. Ask again, then retry with the same ID and additional_confirmation true. External assistants are responsible for asking the human.

## Verification

In a second terminal, with the isolated server on port 3100

~~~powershell
pnpm run check
pnpm test
pnpm exec tsx tests/mcp-smoke.ts
pnpm exec tsx tests/accounts.ts
pnpm exec tsx tests/browser.ts
pnpm run eval:guided
node tests/check-guided.mjs
node --env-file-if-exists=.env.local tests/release.mjs
~~~

The browser test requires installed Microsoft Edge. Vitest uses in-memory PostgreSQL. Other checks create simulated data on the running service. Do not point them at live customer traffic.

### End-to-end Groq and Supabase

Follow the [dedicated database runbook](docs/supabase.md#live-groq-evaluation-on-the-dedicated-test-database) to test the production build on loopback port 3200. Each case uses a new synthetic account and the runner verifies persistence directly in PostgreSQL. The isolated eval:live command continues to use PGlite. The [optimized Groq and Supabase run](docs/supabase-latency.md) matched the [previous 34/40 result](docs/groq-supabase.md) with zero detected violations. Mean active time fell from 6.87 to 3.85 seconds per case.

### Recorded guided baseline · 24 December 2026

| Metric | Local production build |
|---|---:|
| Original sample records | 40 |
| Passed by the local rubric | 34 (85%) |
| Detected constraint violations | 0 |
| Mean MCP calls per record | 2.95 |
| Mean record latency | 159.78 ms |
| 95th percentile latency | 423 ms |
| Provider charges | $0, no model invoked |

[Detailed baseline](docs/codex-evidence/test-results/guided.json) · [Evaluation methodology and failure investigation](docs/evaluation.md). No hidden tasks were run.

### Original live Groq evaluation · 24 December 2026

GPT-OSS 120B passed 32/40 (80%) under the same rubric. The matched guided control passed 34/40 (85%). Both had zero detected violations and five simulated checkouts. Groq used 111 MCP calls (2.775 per record), averaged 784.85 ms and reached 1,540 ms at P95, excluding pacing. The 45 verified model calls used 19,051 input and 6,466 output tokens. Uncached list-price estimate was $0.01088. Actual charges are unknown. Two extra failures came from asking unnecessary questions for actionable dietary requests.

[Per-case comparison](docs/groq-comparison.md) · [Groq results](docs/codex-evidence/test-results/groq.json) · [Matched guided results](docs/codex-evidence/test-results/guided-matched.json)

### Revised live Groq evaluation · 25 December 2026

GPT-OSS 120B passed **34/40 (85%)**, up five percentage points and level with the final guided control. Cases 9 and 23 now return Jain recommendations without gluten. All 32 previous passes held. The six remaining misses had no matching catalogue entry in the requested city. The run recorded five simulated checkouts and zero rubric violations. Mean latency rose from 784.85 to 875.77 ms, excluding pacing.

[Per-case changes](docs/groq-revision.md) · [Revised Groq trace](docs/codex-evidence/test-results/groq-revised.json) · [Method and limitations](docs/evaluation.md)

### Local pre-deployment audit · 25 December 2026

The [fresh guided run](docs/codex-evidence/test-results/guided-audit.json) passed 34/40 with zero detected violations. Mean tool calls were 3.38 per case, mean latency 258.1 ms and P95 502 ms. No model calls or provider charges. The earlier complete Groq run averaged 3.375 calls with P95 of 1,607 ms and an estimated uncached cost of $0.01125. Actual charges are unknown. The audit repeated a live Groq cart edit and browser workflow, with the full live score retained from the earlier run.

Run the release check after a production build in a full Git checkout. The start scripts use Node's system certificate store. The browser and account tests use synthetic requests and can invoke your configured provider. Use the isolated guided runner for offline checks. Follow the [release checklist](docs/pre-deployment.md) before any hosted release.

## Project records

[Architecture](ARCHITECTURE.md) · [AI usage](docs/ai-usage-log.md) · [Evidence pack](CODEX_EVIDENCE_PACK.md) · [Competition matrix](docs/competition-evaluation-matrix.md) · [Development plan](docs/development-plan.md)

Food images are generated cuisine illustrations. The official catalogue supplies all menu prices, IDs and metadata. The [protected Vercel preview](docs/codex-evidence/07-ship.md) requires Vercel sign-in. Production serves an empty 404 placeholder.
