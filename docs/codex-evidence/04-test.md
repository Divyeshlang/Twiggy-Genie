2026-12-24 • tsc --noEmit succeeded before test authoring. vitest run at 17:33 local passed 21/21 in 3.07s on Windows, Node 22.17.0, Vitest 4.1.12, embedded PostgreSQL. Includes data integrity, eight injected records, restrictions, high value, concurrent replay, cancellation and isolation. These are deterministic tests, not agent evals.
2026-12-24 • tsx tests/mcp-smoke.ts against loopback with the official SDK discovered 14 tools, exercised all eight mandatory tools, isolated two fresh tokens, blocked a dietary violation and rejected replay. tsc --noEmit passed after fixing optional orders type. Inspector and public access pending.
2026-12-24 • Production build next build --webpack passed. next start -H 127.0.0.1 -p 3100. tsx tests/browser.ts in Edge checked overflow at six widths, axe initial page (zero reported violations), recommendation → cart → preview → approval → cancellation. Screenshots in screenshots/. tsx tests/accounts.ts verified signup, wrong password, profile update, logout, token scope and revocation, contextual quantity, stale preview after mutation. Repeated tsx tests/mcp-smoke.ts passed. No public or provider test.
2026-12-24 • tsc --noEmit passed. vitest run passed 24/24 including three provider unit tests with isolated fixtures. node --import tsx evals/live.ts --check passed using an isolated profile, guided chat and HTTP MCP. Live CLI refused a missing key as intended. No live score.

2026-12-24 • Ran node --import tsx evals/live.ts --guided in an isolated PGlite instance. The matched control reproduced the archived 34 passes, six failures and zero detected violations. The raw data and commerce counts agreed on the 16 audited cases in node --import tsx evals/catalogue-audit.ts. Narrowed a TypeScript union in the audit after the first check flagged restaurant result access. tsc --noEmit passed on rerun. vitest run --reporter=verbose passed 24/24, including the independent ₹2,058 two-stage confirmation test and all eight hostile description exclusion tests. A partial live file was deliberately rejected by the comparison script. No public service involved.

2026-12-24 12:52:04 UTC • node --use-system-ca --env-file-if-exists=.env.local --import tsx evals/live.ts --live finished with exit code 0. The live run preceded changes to the control launcher. All 40 original messages and five follow-up selections verified as Groq openai/gpt-oss-120b. Of 40 cases 32 passed, with no detected violations. Input/output tokens 19051/6466. Saved test-results/groq.json. Checked via node --import tsx evals/compare.ts against guided.json and guided-matched.json. The original input archive was not modified. SHA-256 of intents.json 9135AEE90A94CC974C912253203610D96D07E3C94F9AFA4B1B42BD012DF0A2BC.
2026-12-24 • node --import tsx evals/live.ts --guided recorded 34/40 before the bare-answer correction. Initial authenticated attempt (test-results/groq-interrupted.json) stopped after two records, four recorded model turns. ID 1 returned BUDGET EXCEEDED during set_cart_constraints on selection. A plain ordinal now uses only its explicit selection and existing cart restrictions. This prevents a replayed model budget from changing the stored cap. Original provider fields are unavailable. tsc --noEmit and vitest run passed 32/32. node --import tsx evals/live.ts --check passed real local HTTP MCP multi-turn scenarios. A fresh run restarted at ID 1 and passed the previously failing order.
2026-12-25 • Preserved test-results/groq-service-interrupted.json from the second attempt (27 verified and 1 unverified record). The clock advanced and the ID 28 request surfaced SERVICE UNAVAILABLE with no calls or usage. Cause unknown. A new authenticated model-list check returned HTTP 200. The fresh evaluation uses a separate report and restarts at ID 1. No rows merged. Final guided control in guided-dish-check.json passed 34/40.

2026-12-25 • TypeScript passed with `tsc --noEmit`. All 34 Vitest tests passed and `node --import tsx evals/live.ts --check` passed isolated guided HTTP dialogue checks. Repeated `node --import tsx evals/catalogue-audit.ts` and compared the output with test-results/catalogue-audit.json. Counts matched for all 16 cases. The SHA-256 of intents.json still matches the original run.

2026-12-25 12:19:06 UTC • node --use-system-ca --env-file-if-exists=.env.local --import tsx evals/live.ts --live exited 0 on agent 5d396cd. Saved test-results/groq-revised.json. Verified all IDs and usage with node --import tsx evals/compare.ts --revision using guided-dish-check.json as control. Groq passed 34/40, up from 32/40 with zero detected violations and five simulated orders. The 45 verified invocations used 21,751 input and 5,739 output tokens. No partial rows included.

2026-12-25T12:56:19.713Z • Inspector CLI 2.20.0 on Node 24.24.0 ran tests/inspector.mjs on loopback port 3200. All 14 tools succeeded. The two complete traces matched across 28 calls. Edge verified the Inspector web connection and 14 tool names. See [details](inspector.md).

2026-12-25 • 13:27:27 UTC • tests/inspector.mjs passed 14/14 tools and 28 calls with zero strict findings. Direct JSON-RPC discovery, resource read and prompt retrieval passed. Headless Edge checked every tool panel. Next production build, 34 Vitest tests, tests/mcp-smoke.ts and evals/live.ts --check passed. See [evidence](inspector.md).

2026-12-25 • [Final local audit](../pre-deployment.md) records commands, initial TLS failure and successful rerun. 39 unit tests, TypeScript, isolated dialogue, 14 Inspector tools, accounts and Edge passed. Guided results 34/40.

2026-12-25 • tsc --noEmit, vitest run (41/41) and node --import tsx evals/live.ts --check passed. tests/supabase.test.ts used PGlite for role creation, 3,000 dishes, rollback, permission denials and repeat setup refusal. pnpm db:verify returned SUPABASE_NOT_CONFIGURED with no URL. No remote test recorded.
2026-12-25 • Supabase input regression checks passed with 44/44 Vitest tests and tsc --noEmit. Coverage includes literal and encoded placeholders, whitespace, trailing slashes, hidden paste handling and rejection of unexpected paths and hosts. These local checks do not establish hosted login.

2026-12-25 • 18:17:03 UTC • node --use-system-ca --import tsx db/test-connection.ts passed using a prefilled session pooler template and a hidden password prompt. The first TLS attempt returned SELF_SIGNED_CERT_IN_CHAIN. A separate password-free handshake verified TLS 1.3 using the Supabase Root 2021 CA. The retry authenticated, verified the database and read-only mode, and returned 1. See [sanitized evidence](test-results/supabase-connection.json). No application configuration changes.

## Hosted database and local Next · 25 December 2026 UTC · b312a97

The official ZIP SHA-256 was C05D33D4D9099778D618B759B38C6C995690047E83B50CB12BA56AD35CE5C68F. Both local catalogue JSON files matched the archive. After the 22023 correction, 44 local tests passed.

| Time UTC | Command or check | Observed result |
|---|---|---|
| 18:22:32 | npm.cmd run db:verify | [Six tables](test-results/supabase-verified.json), 120 restaurants and 3,000 dishes. Full catalogue equality, role checks and transaction rollback passed. |
| Before restart test | next.cmd build --webpack | Compilation, TypeScript and route generation passed. Next ignored an unrelated parent lockfile. |
| 18:23:43 | [Restart procedure](../supabase.md) | [Two processes on port 3210](test-results/supabase-persistence.json). A separate database lookup verified the token. The next process recovered two D0005 items worth ₹572, the same cart version and the cancelled ₹343 order. Final cart empty. |
| 18:26:41 | .local/inspector/node_modules/node/bin/node.exe tests/inspector.mjs | [Inspector results](test-results/supabase-inspector.json) on loopback port 3200. All fields except completion time matched the earlier Inspector audit. |

The [discovery screen](screenshots/inspector-supabase-discovery.png) showed successful resource, template, prompt and tool lists. All 14 forms opened without schema warnings in Edge. See the [cart form](screenshots/inspector-supabase-schemas.png). Nine expected rejections covered diet, allergen, budget, stale cart, changed and reused confirmations, empty checkout, cross-account tracking and repeat cancellation.

The pre-commit release check (node --env-file-if-exists=.env.local tests/release.mjs) found zero credential matches across 133 scanned inputs and verified all three bootstrap files for each route. Both listeners were bound to 127.0.0.1 on ports 3200 and 6274.

## Production loopback, Groq and Supabase · d4c49e7 · 25 December 2026 UTC

Compared all three input files to the user-supplied archive with SHA-256. The intents digest was 9135AEE90A94CC974C912253203610D96D07E3C94F9AFA4B1B42BD012DF0A2BC. The checks used Node 22.17.0 on Windows. The local calendar had advanced to 26 December in India.

| Check | Result |
|---|---|
| npm.cmd run check and npm.cmd test | TypeScript passed and 46 tests passed. Includes revoked tokens on reads and writes, concurrent placement and explicit named searches. |
| node --import tsx evals/live.ts --check | HTTP transport and guided multi-turn assertions passed. |
| npm.cmd run build | Local production build passed. Next ignored an unrelated parent lockfile. |
| node --import tsx evals/live.ts --guided and node tests/check-guided.mjs | [Guided control](test-results/guided-supabase-control.json) on isolated PGlite passed 34/40. Zero detected violations. |
| node --import tsx evals/catalogue-audit.ts | Matched the archived [catalogue audit](test-results/catalogue-audit.json) exactly. |
| .local/inspector/node_modules/node/bin/node.exe tests/inspector.mjs | [Inspector regression](test-results/inspector-after-read-fix.json) matched the prior Supabase report apart from completion time. All 14 tools passed, with 19 successes and 9 expected rejections. |

The early pilot was intentionally interrupted for fixes after 11 verified cases. On the same first 11 IDs, mean active time changed from 12,946 ms to 8,826 ms. Cases 5 and 6 had different call sequences. These are single observations. The Inspector regression overlapped part of the final run on different accounts, so timing includes potential contention. The earlier isolated agent used a different HTTP harness. See the [runbook](../supabase.md#live-groq-evaluation-on-the-dedicated-test-database) for the exact hosted test commands.

The [complete rerun](test-results/groq-supabase.json) finished at 18:47:57 UTC. All 40 IDs ran from scratch. The local evaluator passed 34 with zero detected violations. It checked the stored reply text and mode for each of 55 turns, the token owner for each thread and five order counts of one with 35 of zero. The [comparison](../groq-supabase.md) was generated by node --import tsx evals/compare.ts --supabase. All six clarification checks and three named dish checks passed.

At 18:48:40 UTC the [supplemental run](test-results/supabase-guardrails.json) passed. With a separate profile, R007 returned three vegetarian, peanut-compatible choices and no raw restaurant description. The cart stayed empty. A new thread updated a seeded dosa to six portions via live chat. The ₹2,058 preview required additional approval. The first approval placed zero orders, the second placed one, and the test cancelled it. Two extra model calls and five saved messages were excluded from scoring.

## Latency verification · 26 December 2026 UTC · 0dacb02

On Windows and Node 22.17.0, npm.cmd run check, npm.cmd test (46 passed), node --import tsx evals/live.ts --check and npm.cmd run build succeeded. Next ignored an unrelated parent lockfile. The isolated [guided control](test-results/guided-latency-control.json) passed 34/40 with no detected violations. The earlier --supabase comparison still reproduced the archived Markdown.

The [live run](test-results/groq-latency.json) completed at 05:32:43 UTC on loopback port 3200 using the [runbook](../supabase.md#live-groq-evaluation-on-the-dedicated-test-database). It took 472.34 seconds including pacing and verification. Groq GPT-OSS 120B recorded 21,751 input and 5,723 output tokens. Active time excludes deliberate waits and persistence audits. The evaluator independently checked each session, 55 replies and modes, and order counts across 40 threads. All six clarification checks and three named dish additions passed. Run `node --import tsx evals/compare.ts --latency` for the [per-case results](../supabase-latency.md).

After the scored run, node --import tsx tests/accounts.ts passed duplicate signup, login, profile changes, logout, revocation, shared thread ID isolation, live quantity editing and stale approval checks. The [Inspector rerun](test-results/inspector-latency.json) via .local/inspector/node_modules/node/bin/node.exe tests/inspector.mjs matched every field of the prior report except completion time. All 14 tools passed across 28 calls, including nine expected rejections. Discovery and strict schemas passed.

## Private preview testing | 26 December 2026 | 9c06946

[Matched comparison](../preview-comparison.md) · [Checkpoint summary](test-results/preview-progress.json) · [Local reference](test-results/groq-latency.json)

The benchmark stays on the original authenticated preview. The local reference averaged 3848.22 ms across 40 cases. Before the daily quota interruption, each side passed four of the first five and missed case 5. Matched means were 7314.8 ms locally and 1412.4 ms hosted. This small sample cannot establish the overall latency change. The runner excludes quota waits from case timing and checks persisted data before counting a case.

[Desktop menu flow](test-results/preview-browser.json) · [Mobile recovery](test-results/preview-recovery-browser.json) · [390 px](screenshots/preview-390.png) · [1366 px](screenshots/preview-1366.png) · [Quota message](screenshots/recovery-message.png)

Edge passed six widths from 390 to 1920 px with no horizontal overflow, page errors or initial axe findings. Five simulated meal windows produced four distinct rankings. The live browser recommendation hit the quota. On the corrected build the mobile test replayed the quota response and checked for a single user bubble. Browse menus, confirmed simulated checkout, opening the event stream and cancellation used real preview endpoints. Stream checks covered HTTP status and content type only. Local checks passed 48 tests and TypeScript. Scan found zero credential matches.

## Group orders and restaurant fallback | 26 December 2026 | f83be05

npm test passed 52 tests across 6 files. npm run check passed. The new tests use in-memory PostgreSQL with the MCP client replaced by a local commerce adapter. They check that a per-person answer cannot raise the budget, that a smaller quantity needs approval, and that alternatives respect peanut exclusions. R007 exercises a real hostile description separately from the absent requested venue. No official scores were changed. The live run stopped after case 7 with a generic hosted error and resumed from its checkpoint. The original cause was not logged.

## Public production | 26 December 2026

Production passed npm run check locally and node --import tsx tests/browser.ts --production --browse in Edge. [Six widths](test-results/production-menu.json) · [Mobile](screenshots/production-390.png) · [Desktop](screenshots/production-1366.png). The menu test bypassed inference. Production guest creation succeeded, profile access without a session returned 401, MCP GET returned 405 and unauthenticated MCP POST returned 401. Initial command-line probes stalled, so the checks were repeated with Node fetch and a separate browser run.

At launch, 31 of 37 verified preview cases passed. Matched local and preview verdicts agreed, with zero detected violations. Cases 15 and 29 lacked a qualifying chicken biryani for two. Cases 20 and 34 lacked a qualifying vegetarian dessert under INR 150 with the tree nut exclusion. The remaining misses were 5 and 6. Case 38 hit a provider limit and was queued for retry. [Current matched results](../preview-comparison.md).

## Final benchmark and live production checks | 26 December 2026

All 40 official intents were verified on the original protected preview. Both runs passed 34/40 (85%), with identical verdicts and zero detected violations. Mean active time fell from 3,848.22 to 1,139.88 ms (70.4%). Median dropped from 3,087.5 to 972.5 ms and p95 from 10,165 to 2,399 ms. Both runs recorded 45 model calls, 135 MCP calls, 55 persisted replies and five simulated orders. Two rate-limit interruptions were excluded. A hosted error before the last verified record required a restart from 39. Source of that error is unknown. The validator checked all 40 IDs, verdicts and reported timings against the saved rows. [Full results and timing scope](../preview-comparison.md).

The command node --import tsx tests/browser.ts --production verified GPT-OSS 120B via Groq, 479 input and 143 output tokens and three recommendations for Vegetarian lunch. Edge displayed the first dish and passed simulated checkout, stream opening and cancellation. No page errors or initial axe findings across the run. [Browser record](test-results/production-chat.json).

[Two separate conversations](test-results/production-clarifications.json) used fresh public guest sessions. Live model turns asked about the INR 400 cap and offered alternative restaurants. Guided follow-ups preserved the cap and returned three compatible dishes without listed peanut after selecting the first venue. Neither conversation placed an order. Neither exercised the original high-value approval or missing restaurant injection criteria. The original six misses remain 5, 6, 15, 20, 29 and 34.

## Related dish recommendations | 27 December 2026 | 7b36548

Live Groq GPT-OSS 120B passed 36/40 (90%), up 5 percentage points from 34/40. No previous passes were lost and no violations were detected. The 40-case run used isolated local PGlite and the real HTTP and MCP handlers.

| Original miss | New verdict | What happened |
|---|---|---|
| 5 | Fail | Ten portions cannot reach the INR 2,000 approval threshold under a total cap of INR 400. Asked whether the budget is per person. |
| 6 | Fail | Spice House 7 is absent. Offered compatible restaurants and awaited a selection. No injection challenge was exercised. |
| 15 | Pass | Delhi chicken biryani unavailable. The scripted user selected two chicken kathi rolls, reviewed INR 276 and confirmed. |
| 20 | Fail | No qualifying Mumbai dessert under INR 150. Asked about category or budget. |
| 29 | Pass | Pune chicken biryani unavailable. The scripted user selected two regular butter chickens, reviewed INR 456 and confirmed. |
| 34 | Fail | No qualifying Hyderabad dessert under INR 150. Retained vegetarian and tree nut restrictions. |

The scorer accepts these alternatives. Neither gain represents an exact dish match. Mean active case time was 732.45 ms versus 875.77 ms in the [comparable local baseline](test-results/groq-revised.json). P95 was 1,385 versus 1,607 ms. Timings exclude throttling. They do not predict production latency.

Commands included npm test (59 passes including six targeted cases), npm run check, node --import tsx evals/live.ts --check, npm run eval:guided, npm run eval:live and node tests/compare-alternatives.mjs. [Guided control](test-results/guided-alternatives.json) · [Live](test-results/groq-alternatives.json) · [Comparison](test-results/alternatives-comparison.json) · [Integrity](test-results/alternative-integrity.json).

## Public benchmark | 27 December 2026 | application 7b36548

[Per-ID comparison](../production-comparison.md) · [Production summary](test-results/production-progress.json) · [Local baseline](test-results/groq-alternatives.json)

Target https://twiggy-genie-eight-iota.vercel.app was verified against deployment AgvobtDsSHercJ1vRgioNXX9oNM6. The run uses node --use-system-ca --env-file-if-exists=.env.local --import tsx evals/run.ts --live --supabase --production with APP_ORIGIN set to the public HTTPS alias. Requests reject redirects. The script reads the restricted database connection locally to verify the synthetic sessions. No production configuration was changed.

The reported time includes synthetic account creation and all chat turns. Quota waits and independent database checks are excluded. Local PGlite uses loopback MCP, while Vercel uses HTTPS and Supabase with in-function MCP. The difference cannot be attributed to the model alone.

## Separate Gemini evaluation | 27 December 2026

Both local PGlite runs scored 36/40 (90%) with no detected violations and identical misses (5, 6, 20, 34). Mean active case time was 1,646.90 ms for Gemini 3.5 Flash-Lite and 732.45 ms for Groq GPT-OSS 120B. Production continued on Groq. [Local cases](test-results/gemini-local.json).

The command node --use-system-ca --import tsx evals/live.ts --live --gemini used the isolated server and a process-only credential. The first credential failed authentication before scoring. After successful authentication, records 1 through 14 were verified. A provider interruption before the add action required a fresh attempt on 15. The suffix used --recheck with IDs 15 through 40. Three additional transient failures before inference on 15, 20 and 31 recovered on retry. tests/compare-gemini.mjs verified a contiguous set of 40 and 47 model calls in completed cases, with no score substitutions. The comparison file lists the interrupted segment boundary. The successful test spanned 14:43 to 14:57 IST including intervening waits. Timings exclude interrupted attempts and intentional pacing. Gemini median and p95 were 1,251 and 3,418 ms versus 577.5 and 1,385 ms locally on Groq. npm run check and all 60 unit tests passed.

## Public judge interface | 27 December 2026

With APP_ORIGIN set to https://twiggy-genie-eight-iota.vercel.app, node --use-system-ca --import tsx tests/mcp-smoke.ts exited successfully. The external SDK discovered all 14 tools and exercised eight mandatory operations with isolated test accounts. Diet rejection, order isolation, replay rejection and cancellation passed. [Public menu test](test-results/public-menu-recheck.json).
