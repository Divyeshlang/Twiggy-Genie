2026-12-24 • Foundation 54b1583. pnpm install succeeded with system certificates. Implemented db/001.sql, db/seed.ts, src/{db,auth,commerce,contracts}.ts and tests/commerce.test.ts. pnpm seed rejected spice 0. Group-Object spice_level confirmed 430 zero values. Preserved 0–5 and reran tsx db/seed.ts successfully (120/3000, 9 closed). Local PGlite for credential-free PostgreSQL tests. Compact cart and preview JSON per account under SQL row lock. Online Supabase not configured.
2026-12-24 • Commerce commit 27fa5b1. Added Next routes, authenticated SDK server and client, guided chat and optional model intent extraction. next dev --webpack on sandbox port 3000 timed out. Restarted verified service on 127.0.0.1:3100 outside sandbox and set APP_ORIGIN. Next generated agent notices and tsconfig updates.
2026-12-24 • SDK milestone 5c943e3. Added responsive workspace, generated culinary sprite, guided fallback, optional OpenAI intent extraction, browser and account tests. First screenshot test needed browser.newContext for axe. Navigation landmarks were indistinguishable, so added labels. A healthy lunch returned no matches in Bengaluru. Verified the catalogue has no Healthy restaurant there. Filtered tiles by MCP search and replaced shortcut with Vegetarian lunch. Repeated checkout succeeded.
2026-12-24 • Local live LLM request. Reviewed Groq model, data policy and limits. Added src/model.ts, updated src/chat.ts, profile route, src/db.ts, .env.example, package.json, evals/live.ts and evals/run.ts. Git check-ignore verified .env.local. Network DNS failed in sandbox, unauthenticated Groq HTTPS probe outside sandbox returned expected 401. No credential recorded.

2026-12-24 • Paired benchmark requested after local key configuration. Starting revision e190e79. Kept the production agent, prompt, catalogue and scoring checks unchanged. Added --guided in evals/live.ts and evals/run.ts with a separate package script to disable both provider credentials and run the same handler setup. Added evals/compare.ts for ID alignment and usage verification and evals/catalogue-audit.ts to reproduce candidate counts from raw data and commerce queries.
2026-12-24 • Updated src/chat.ts and src/model.ts to prioritize actionable constraints, resolve pending answers with cart-version checks and suggest compatible cuisines when unavailable. Extended evals/live.ts --check, tests/dialogue.ts, tests/intent.test.ts and the local CI definition. evals/compare.ts --revision adds a secondary check without altering evals/run.ts. No official fixture edits.
2026-12-25 • User asked to continue. Case 8 on daecc03 exposed loss of specificity in a recommendation. Extended the dish guard to add as well as search, and require compatible position/name references. Added tests/intent.test.ts coverage. Added named-dish checks in evals/compare.ts, a separate optional subset mode and a single transport retry in evals/run.ts for unavailable requests before verified usage or commerce calls. Scoring criteria unchanged.

2026-12-25 • Reused catalogue schemas for MCP outputs, excluded restaurant descriptions and described cart, order and approval fields explicitly. Registered an authenticated ordering guide and cart review prompt. Rebuilt Next locally on port 3200.

2026-12-25 • e46b757 updated Next tracing, startup, DB initialization, chat and API privacy, profile versions, tests and CI. See git show --stat e46b757.

2026-12-25 • Added db/setup.ts, db/provision.ts, db/runtime.sql, src/supabase.ts, db/check-role.ts and db/verify.ts. Shared the catalogue bootstrap in src/db.ts. Added setup and verification commands and a private input guide.

2026-12-25 • Added a password-only read-only test in db/test-connection.ts and shared hidden input in db/hidden.ts. Updated src/supabase.ts, db/setup.ts, tests/supabase.test.ts and docs/supabase.md for URI normalization and terminal behavior.

## Supabase integration · 25 December 2026 UTC · b312a97

Following the login check in 6e4aae2, the user requested private schema creation, official data, persistence and all 14 tools. db/setup.ts supports a prefilled template, hidden password and sanitized status. db/provision.ts, db/001.sql and db/runtime.sql created the schema, six tables and restricted runtime access in one transaction. The pending credential was removed after the restricted login succeeded.

The first attempt stopped with SQLSTATE 22023. The retry bound serialized values as text before casting to JSONB in src/db.ts, src/auth.ts, src/chat.ts, src/commerce.ts, the catch-all API route and db/check-role.ts. db/verify.ts now compares complete catalogue contents and table names. tests/supabase-persistence.ts exercises real restarts.

## Live Groq with Supabase · 25 December 2026 UTC

The user requested a complete rerun against the 85% baseline, fixes and local evidence without publishing. The existing live harness sets TWIGGY_EVAL_LOCAL and therefore always uses PGlite. evals/run.ts adds an explicit Supabase path through the local production server and verifies each thread via a second database connection. evals/compare.ts checks model identity, usage, preview order and stored message and order counts. The scoring conditions are unchanged.

The [11-case pilot](test-results/groq-supabase-pilot.json) stopped after a named restaurant triggered a generic clarification. src/chat.ts now searches an explicit restaurant, preserves named food when the model unnecessarily asks a question and shows a per-portion limit for multi-portion misses. src/db.ts, src/commerce.ts, src/mcp.ts, src/chat.ts and the API route reduce network round trips for single-statement reads. Token expiry and ownership are checked on each tool call. Writes retain transactions and account locks. Regression checks are in tests/intent.test.ts and tests/commerce.test.ts. tests/supabase-guardrails.ts covers two additional scenarios separately.

## Supabase latency · 26 December 2026 UTC · 0dacb02

The user requested lower database latency, another 40 live Groq cases and an updated comparison with 85% while keeping the app local. Read-only SELECT 1 on the existing session pooler took 130, 132, 127, 127 and 130 ms. The same query in an explicit transaction took 386, 385, 382, 387 and 382 ms. These five samples per path measure round-trip overhead on the test machine.

- src/auth.ts and the API route combine signup and token issuance and avoid redundant transaction commands for standalone statements.
- src/chat.ts reads the owner and thread history together, starts MCP setup alongside inference and commits preview invalidation and the new message in one statement.
- src/commerce.ts and src/mcp.ts share the authenticated read result within one HTTP request. Mutations retain the locked database check. No database schema, Supabase setting, connection limit, model, input or grading rule changed.
- evals/run.ts adds account and turn timing fields. evals/compare.ts accepts --latency to compare matched IDs and verify persistence. tests/accounts.ts, tests/commerce.test.ts and tests/dialogue.ts exercise duplicate signup, invalid or revoked credentials and shared thread UUIDs.
