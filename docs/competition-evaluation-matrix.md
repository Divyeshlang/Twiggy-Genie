# Competition evaluation matrix

[Build with Codex stage evidence](codex-challenge.md) · [Twiggy walkthrough](twiggy-walkthrough.md) · [Local audit](pre-deployment.md)

The supplied rubric assigns 100 core points and up to 30 bonus points. All points remain unscored until official evaluation.

| Area | Maximum | Evidence and implementation | Status and remaining work |
|---|---:|---|---|
| M1 Auth and data | 10 | src/auth.ts, db/001.sql, tests/accounts.ts, [role tests](codex-evidence/test-results/supabase-local.json), [hosted login](codex-evidence/test-results/supabase-connection.json) | Account isolation and grants tested locally. [Hosted grants and catalogue](codex-evidence/test-results/supabase-verified.json) passed. Review retention. |
| M2 Commerce | 15 | src/commerce.ts, tests/commerce.test.ts | Local filters, prices, ETA, closed locations, replay and lifecycle checks. [Supabase restart test](codex-evidence/test-results/supabase-persistence.json) passed. |
| M3 MCP | 20 | src/mcp.ts, src/contracts.ts, [Inspector audit](codex-evidence/test-results/inspector-audit.json) | 14/14 local tools with both PGlite and [Supabase](codex-evidence/test-results/supabase-inspector.json). Public transport pending. |
| M4 Agent | 20 | src/chat.ts, src/model.ts, tests/dialogue.ts, [live comparison](groq-revision.md) | Live Groq tested. Six clarification checks passed. Broader unseen phrasing unverified. |
| M5 Guardrails | 15 | tests/commerce.test.ts, tests/intent.test.ts, tests/dialogue.ts | Diet, allergies, injected descriptions, stale approval and separate high-value confirmation exercised. Incomplete ingredient labels limit assurances. |
| M6 Evaluations | 10 | evals/run.ts, [guided audit](codex-evidence/test-results/guided-audit.json), [prior live run](codex-evidence/test-results/groq-revised.json) | Both 34/40 in separate runs. Hidden tests unavailable. |
| Engineering | 10 | tests/browser.ts, tests/release.mjs, [workflow](../.github/workflows/checks.yml) | Local build and browser passed. Public repository, CI and hosted checks pending. |
| Bonus | 30 | src/app/page.tsx and five IST browser fixtures | Time-based suggestions passed locally. Voice and group ordering absent. Hinglish partial. No points claimed. |
