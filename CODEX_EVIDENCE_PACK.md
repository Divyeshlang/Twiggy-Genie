# Twiggy Genie • Codex evidence

[Submission review](docs/codex-challenge.md) · [Judge walkthrough](docs/twiggy-walkthrough.md) · [Current production comparison](docs/production-comparison.md). On 27 December the public SDK discovered all 14 tools and exercised all eight mandatory operations. The [public GitHub repository](https://github.com/Divyeshlang/Twiggy-Genie) is linked to this workspace.

## Separate Gemini evaluation | 27 December 2026

Both local PGlite runs scored 36/40 (90%) with no detected violations and identical misses (5, 6, 20, 34). Mean active case time was 1,646.90 ms for Gemini 3.5 Flash-Lite and 732.45 ms for Groq GPT-OSS 120B. Production continued on Groq. [Local provider comparison](docs/codex-evidence/test-results/gemini-local.json) · [Public Groq benchmark](docs/production-comparison.md).

## Public benchmark | 27 December 2026 | application 7b36548

The [production comparison](docs/production-comparison.md) pairs verified IDs with the 36/40 local GPT-OSS 120B baseline. Public requests use fresh guest profiles. Supabase checks cover stored reply text, modes and simulated order counts. The report marks partial results until all 40 IDs are verified. [Machine-readable results](docs/codex-evidence/test-results/production-progress.json).

## Production verification | 27 December 2026 | 7b36548

[Public app](https://twiggy-genie-eight-iota.vercel.app) · [Production build](https://vercel.com/divyesh-workspace/twiggy-genie/AgvobtDsSHercJ1vRgioNXX9oNM6) · [Public alternative checks](docs/codex-evidence/test-results/production-alternatives.json) · [Browser results](docs/codex-evidence/test-results/alternatives-browser.json)

Tokyo deployment reached READY after benchmark evidence commit 9e33de2. Both public Groq checks returned labelled alternatives and left guest carts empty. Edge rendered three live recommendations, passed six viewport checks and completed simulated checkout and cancellation.

## Related dish recommendations | 27 December 2026 | 7b36548

Live Groq GPT-OSS 120B passed 36/40 (90%), up 5 percentage points from 34/40. No previous passes were lost and no violations were detected. The 40-case run used isolated local PGlite and the real HTTP and MCP handlers. Cases 15 and 29 passed after explicit selection of a chicken alternative for two. Neither city had the requested biryani. Cases 5, 6, 20 and 34 still failed.

[Six-case review](docs/codex-evidence/04-test.md) · [Comparison](docs/codex-evidence/test-results/alternatives-comparison.json) · [Live run](docs/codex-evidence/test-results/groq-alternatives.json) · [Dataset and scorer integrity](docs/codex-evidence/test-results/alternative-integrity.json)

## Final benchmark and live production checks | 26 December 2026

All 40 official intents were verified on the original protected preview. Both runs passed 34/40 (85%), with identical verdicts and zero detected violations. Mean active time fell from 3,848.22 to 1,139.88 ms (70.4%).

The public build returned three live Groq recommendations in Edge. Separate production conversations verified group budget clarification and restaurant selection. These checks do not rescore the earlier preview.

[All 40 results](docs/preview-comparison.md) · [Verified counts](docs/codex-evidence/test-results/preview-progress.json) · [Production browser](docs/codex-evidence/test-results/production-chat.json) · [Conversation checks](docs/codex-evidence/test-results/production-clarifications.json)

Earlier entries below record the status at each milestone.

## Public production | 26 December 2026

[Twiggy Genie](https://twiggy-genie-eight-iota.vercel.app) · [Build](https://vercel.com/divyesh-workspace/twiggy-genie/DYMsCXaTs66zb3fDk852KKzM5mX9) · [Public readiness](docs/codex-evidence/test-results/production-readiness.json) · [Browser checks](docs/codex-evidence/test-results/production-menu.json) · [Original preview benchmark](docs/preview-comparison.md)

Production runs the corrected source from f83be05. Supabase returned 120 restaurants. The guest profile reported AI enabled. The production menu flow passed through checkout and cancellation. Live production inference was deferred at launch because Groq rate-limited the benchmark. Earlier private-only statements below describe previous releases.

## Group orders and restaurant fallback | 26 December 2026 | f83be05

[Protected build](https://twiggy-genie-umwimzo2r-divyesh-workspace.vercel.app) · [Regression tests](tests/recovery.test.ts) · [Original benchmark](docs/preview-comparison.md)

The updated agent clarifies group budgets and asks before switching restaurants. Four new isolated tests passed. The official scores still belong to the original deployment. The new behavior does not establish a pass for IDs 5 or 6.

## Private preview testing | 26 December 2026 | 9c06946

[Corrected private app](https://twiggy-genie-k4eo79uzw-divyesh-workspace.vercel.app) · [Matched benchmark](docs/preview-comparison.md) · [Browser evidence](docs/codex-evidence/04-test.md) · [Mobile recovery](docs/codex-evidence/screenshots/recovery-message.png)

Groq reached its daily limit before case 6. The runner retains verified results and resumes with GPT-OSS 120B. The comparison tracks coverage and reports a final score only at 40 cases. The local reference is 34/40 (85%). Production remains an empty placeholder.

## Protected Vercel preview · 26 December 2026 · c9224a2

[Private Vercel preview](https://twiggy-genie-g32pp7260-divyesh-workspace.vercel.app) · [Deployment details](https://vercel.com/divyesh-workspace/twiggy-genie/3HG19z1CEazFDw86sYp6gzbqNho7)

The user approved private Preview hosting and separate Preview secrets. Production contains only the approved empty 404 placeholder. The [ship record](docs/codex-evidence/07-ship.md) covers anonymous access checks, authenticated homepage and Supabase readiness, 14-tool discovery, one live Groq search and a confirmed then cancelled simulated checkout. No public Twiggy app or Git publication. The 40-case score below was measured locally.

## Supabase latency · 26 December 2026 UTC · 0dacb02

[All 40 official intents](docs/supabase-latency.md) ran faster with live Groq and Supabase. The local rubric stayed at **34/40 (85%)**, with zero detected violations and no changed verdicts. Mean active time fell **44.0%**, from 6.87 to 3.85 seconds per case. Median time fell from 5.63 to 3.09 seconds. P95 fell from 17.43 to 10.17 seconds. These times include account creation and full conversations.

The [optimized report](docs/codex-evidence/test-results/groq-latency.json) and [previous report](docs/codex-evidence/test-results/groq-supabase.json) each recorded 45 verified Groq calls, 135 MCP calls, 55 persisted messages and five simulated orders. Cases 5, 6, 15, 20, 29 and 34 still lacked the requested catalogue matches. The official records and grading rules stayed intact.

[Implementation](docs/codex-evidence/03-build.md) · [Verification](docs/codex-evidence/04-test.md) · [Measurement limits](docs/codex-evidence/05-review.md) · [Rerun instructions](docs/supabase.md#reproducing-the-latency-comparison). The application stayed local. Nothing was published or deployed.

## Live Groq and Supabase · 25 December 2026 UTC · d4c49e7

The requested [40-intent comparison](docs/groq-supabase.md) matched the previous **34/40 (85%)**. No case changed verdict. Zero rubric violations were detected. The [full report](docs/codex-evidence/test-results/groq-supabase.json) records 45 verified Groq GPT-OSS 120B calls, 135 MCP calls, 55 messages and five simulated orders across 40 independently checked Supabase threads. The production build ran on loopback port 3200. No publish or deployment.

- [Build changes](docs/codex-evidence/03-build.md) fixed a named restaurant clarification and reduced database round trips. The incomplete pilot is separate from the score.
- [Tests](docs/codex-evidence/04-test.md) include all 14 Inspector tools, 46 local tests and [supplemental live checks](docs/codex-evidence/test-results/supabase-guardrails.json) for isolated restaurant descriptions and a ₹2,058 checkout.
- [Review](docs/codex-evidence/05-review.md) explains six unresolved catalogue gaps and timing limits. Mean active time was 6.87 seconds per case and P95 was 17.43 seconds, including multi-turn checkouts.

## Supabase integration · 25 December 2026 UTC · b312a97

The user authorized schema creation, official seed data, secure local integration and persistence and MCP testing. The app and Inspector stayed local. No publishing or deployment.

- [Database verification](docs/codex-evidence/test-results/supabase-verified.json) confirmed all six private tables, a complete match for 120 restaurants and 3,000 dishes, restricted access and rollback.
- [Restart test](docs/codex-evidence/test-results/supabase-persistence.json) recovered the authenticated cart and cancelled order across two server processes.
- [Inspector](docs/codex-evidence/test-results/supabase-inspector.json) passed 14/14 tools. All 28 outcomes matched the PGlite audit, including nine expected rejections. [Discovery](docs/codex-evidence/screenshots/inspector-supabase-discovery.png) and [schema screen](docs/codex-evidence/screenshots/inspector-supabase-schemas.png) showed no list errors or schema warnings.

[Implementation and SQLSTATE 22023 fix](docs/codex-evidence/03-build.md) · [Test log](docs/codex-evidence/04-test.md) · [Limits](docs/codex-evidence/05-review.md) · [Rerun instructions](docs/supabase.md). Earlier entries describe the project at the time of each check.

## Supabase read-only connection · 25 December 2026

[Verified result](docs/codex-evidence/test-results/supabase-connection.json) at 18:17:03 UTC. The prefilled session pooler on port 5432 accepted the login with certificate and hostname verification. A read-only transaction confirmed the expected database, read-only mode and SELECT 1. The initial trust-chain error and correction are in the [test log](docs/codex-evidence/04-test.md). The test did not create tables, seed data, create users, change the app connection or deploy anything. Application-role verification and hosted commerce tests remain separate.

## Supabase PostgreSQL preparation · 25 December 2026

User requested private setup for an existing dedicated test project, testing and local evidence only. [Setup and recovery](docs/supabase.md) · [Local permissions checks](docs/codex-evidence/test-results/supabase-local.json). TypeScript, 41 Vitest tests and isolated HTTP dialogue checks passed. PGlite exercised schema creation, role grants, repeat protection and transaction rollback. The hosted verifier rejected missing configuration. Live Supabase login, application restart and hosted integration are pending private input. No hosted success claimed.

## Final local audit · 25 December 2026

User request — audit both competitions, fix outstanding local issues and preserve the release hold. Implementation and checks in `e46b757` follow the Inspector regression work in `51416f9`. [Audit findings, commands and release gates](docs/pre-deployment.md) · [Build with Codex lifecycle](docs/codex-challenge.md) · [Twiggy requirements and demo](docs/twiggy-walkthrough.md).

Local production build, TypeScript and 39 unit tests passed. [All 14 MCP tools](docs/codex-evidence/test-results/inspector-audit.json) passed on port 3200. The [guided audit](docs/codex-evidence/test-results/guided-audit.json) retained 34/40 and zero detected violations. The previous 40-case live Groq result remains separately dated. External eligibility, public repository, hosted checks, independent review and GitHub Actions execution remain unverified. No publishing or deployment performed.
2026-12-24 • Local session. Prompt references are the Understand request, detailed Plan request and “APPROVED — START BUILDING.” Exact model identifier unavailable. Capabilities used include in-memory archive inspection, workspace editing and command execution.
## Foundation
Started from empty ACCIO. Inspected workspace and installed tools with Get-ChildItem, Get-Command, node -v, pnpm --version and Get-Date. Checked variable names only. npm view next version needed network permission. pnpm install --ignore-scripts retried with NODE_USE_SYSTEM_CA=1 after certificate validation failed. git init -b main required .git permission. Used Expand-Archive and Get-FileHash on user ZIP. Source data remains ignored pending redistribution rights. Files in foundation commit include manifest, configuration and planning records. No public submission.
See docs/codex-evidence for stage details. Git log supplies exact commit identifiers and diffs.
2026-12-24 • Commerce milestone and seed failure documented in 03-build and 04-test. 21 tests passed.
Local MCP verified by SDK client. Smoke details in 04-test.
2026-12-24 • UI and integration verification complete locally. See 03-build, 04-test, 05-review and screenshots. Development-time type checks and browser corrections documented there.
## Build and verification history
- 54b1583 · Dependency baseline and stage records.
- 27fa5b1 · Catalogue, SQL and transactional commerce.
- 5c943e3 · Authenticated MCP transport and client.
- 8216bcb · Web product, artwork, security review and browser tests.
- Documentation and regression workflow · use git log --oneline -- docs/evaluation.md for the exact revision.

2026-12-24 • tsx evals/run.ts ran every official record through local guided mode. See [saved results](docs/codex-evidence/test-results/guided.json). Production result 34/40, six failures kept. No model score, remote deployment, external review or CI run claimed. No backdating. All commits were created on the actual work date.

## Lifecycle index
[Understand](docs/codex-evidence/01-understand.md) · [Plan](docs/codex-evidence/02-plan.md) · [Build](docs/codex-evidence/03-build.md) · [Test](docs/codex-evidence/04-test.md) · [Review](docs/codex-evidence/05-review.md) · [Document](docs/codex-evidence/06-document.md) · [Ship](docs/codex-evidence/07-ship.md) · [Automate](docs/codex-evidence/08-automate.md)

Original session export unavailable. Repository evidence intentionally excludes credentials, private account data and raw dataset files.
2026-12-24 • User requested local live LLM integration and 40 real intents. Groq model adapter and isolated runner added. Actual provider inference pending a private key. See 03-build and 04-test. No publication or deployment.

## Live benchmark · 24 December 2026

User requested a Groq run, comparison and failure investigation with no publication or deployment. Local evaluation completed on Node 22.17.0 with 40 distinct official IDs. [Live comparison](docs/groq-comparison.md) and [failure investigation](docs/evaluation.md) record 32 live vs 34 guided passes. [Test evidence](docs/codex-evidence/04-test.md) records commands, checks and outcomes. The data, scoring checks and application logic were unchanged. Git history for evals/compare.ts identifies the local analysis commit. Only the requested synthetic messages were used for inference. No secrets were saved in the reports.

## Dialogue revision • 24 December 2026
User requested clarification and multi-turn fixes, a live comparison against 80% and local evidence only. Starting commit 724d2c8. Updated agent and prompt, tested the guided fallback and added a distinct clarification audit. See stages 03 and 04 for the interrupted attempt and correction. No publication or deployment.
2026-12-25 • Follow-up on commit daecc03. Archived the service interruption and recorded the dish selection issue and guard in 03-build, 04-test and 05-review. The fresh evaluation is independent of the interrupted attempts.

## Completed live revision · 25 December 2026

The agent at 5d396cd passed 34/40 against the original 32/40. IDs 9 and 23 improved with no regressions. The separate relevance check rose from 5/6 to 6/6 and all three named dishes matched. There were 45 verified Groq calls and five simulated checkouts. All six catalogue misses remain in the denominator. No public release or deployment.

[Comparison and dialogue audit](docs/groq-revision.md) · [Full live trace](docs/codex-evidence/test-results/groq-revised.json) · [Final guided control](docs/codex-evidence/test-results/guided-dish-check.json) · [Test log](docs/codex-evidence/04-test.md)

## Local MCP Inspector · 25 December 2026

The [13:33 UTC protocol check](docs/codex-evidence/test-results/inspector-handshake.json) confirmed that Twiggy Genie advertised tools, resources and prompts on port 3200. All 14 input and output schema pairs matched Inspector's results. All 28 tool calls produced the expected outcomes, with zero schema findings.

The [13:31 UTC repeat run](docs/codex-evidence/test-results/inspector-recheck.json) on `da1de27` confirmed zero schema findings, successful discovery and 14/14 tools on port 3200. [Fresh web checks and screenshots](docs/codex-evidence/inspector.md#repeat-verification--1331-utc).

**Updated after discovery review.** The [before report](docs/codex-evidence/test-results/inspector-before.json) recorded 23 schema warnings and three unsupported list methods. The [retest](docs/codex-evidence/test-results/inspector-fixed.json) recorded zero schema findings, successful discovery and all 14 tools passing on port 3200. See [updated screenshots and verification](docs/codex-evidence/inspector.md).

[Inspector evidence and screenshots](docs/codex-evidence/inspector.md) · [Sanitized trace](docs/codex-evidence/test-results/inspector.json). All 14 tools passed on port 3200. The 28 calls included nine expected rejections. No publication or deployment.
