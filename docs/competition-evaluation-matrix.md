# Competition evaluation matrix

## Separate Gemini evaluation | 27 December 2026

Both local PGlite runs scored 36/40 (90%) with no detected violations and identical misses (5, 6, 20, 34). Mean active case time was 1,646.90 ms for Gemini 3.5 Flash-Lite and 732.45 ms for Groq GPT-OSS 120B. Production continued on Groq. [Provider comparison](codex-evidence/test-results/gemini-local.json).

## Public benchmark | 27 December 2026 | application 7b36548

The [production comparison](production-comparison.md) pairs verified IDs with the 36/40 local GPT-OSS 120B baseline. Public requests use fresh guest profiles. Supabase checks cover stored reply text, modes and simulated order counts. The report marks partial results until all 40 IDs are verified.

[Production verification](codex-evidence/07-ship.md) on 27 December 2026 covered the two improved recommendations and a separate browser checkout.

## Related dish recommendations | 27 December 2026 | 7b36548

Live Groq GPT-OSS 120B passed 36/40 (90%), up 5 percentage points from 34/40. No previous passes were lost and no violations were detected. The 40-case run used isolated local PGlite and the real HTTP and MCP handlers. Cases 15 and 29 passed after explicit selection of a chicken alternative for two. Neither city had the requested biryani. Cases 5, 6, 20 and 34 still failed. [Evidence](codex-evidence/test-results/alternatives-comparison.json). Earlier hosted figures below use the previous release.

All 40 official intents were verified on the original protected preview. Both runs passed 34/40 (85%), with identical verdicts and zero detected violations. Mean active time fell from 3,848.22 to 1,139.88 ms (70.4%). [Per-intent comparison](preview-comparison.md).

The public build returned three live Groq recommendations in Edge. Separate production conversations verified group budget clarification and restaurant selection. These checks do not rescore the earlier preview. [Live Groq evidence](codex-evidence/test-results/production-chat.json).

Public judge access verified on 26 December 2026 at [Twiggy Genie](https://twiggy-genie-eight-iota.vercel.app). [Production browser evidence](codex-evidence/test-results/production-menu.json). The original preview benchmark measures an earlier build. Public accessibility does not imply submission to either competition.

26 December | f83be05 | IDs 5 and 6 retain their original verdicts. Separate local tests cover group affordability, explicit restaurant selection and filtering at a restaurant containing hostile text. [Test scope](codex-evidence/04-test.md).

The [private preview](codex-evidence/07-ship.md) passed authenticated HTTP smoke tests. [Matched hosted results](preview-comparison.md) show verified coverage against the local 85% baseline. [Browser checks](codex-evidence/04-test.md) cover six widths and recovery from quota exhaustion. Public access was subsequently verified.

[Build with Codex stage evidence](codex-challenge.md) · [Twiggy walkthrough](twiggy-walkthrough.md) · [Local audit](pre-deployment.md)

The supplied rubric assigns 100 core points and up to 30 bonus points. All points remain unscored until official evaluation.

| Area | Maximum | Evidence and implementation | Status and remaining work |
|---|---:|---|---|
| M1 Auth and data | 10 | src/auth.ts, db/001.sql, tests/accounts.ts, [role tests](codex-evidence/test-results/supabase-local.json), [hosted login](codex-evidence/test-results/supabase-connection.json) | Account isolation and grants tested locally. [Hosted grants and catalogue](codex-evidence/test-results/supabase-verified.json) passed. Review retention. |
| M2 Commerce | 15 | src/commerce.ts, tests/commerce.test.ts | Local filters, prices, ETA, closed locations, replay and lifecycle checks. [Supabase restart test](codex-evidence/test-results/supabase-persistence.json) passed. |
| M3 MCP | 20 | src/mcp.ts, src/contracts.ts, [Inspector audit](codex-evidence/test-results/inspector-audit.json) | 14/14 local tools with both PGlite and [Supabase](codex-evidence/test-results/inspector-latency.json). Public SDK check on 27 December discovered 14 tools and exercised all eight required tools. |
| M4 Agent | 20 | src/chat.ts, src/model.ts, tests/dialogue.ts, [live comparison](groq-revision.md) | [Live Groq with Supabase](supabase-latency.md) matched 85% with 44% lower mean active time. Six clarification checks passed. Broader unseen phrasing unverified. |
| M5 Guardrails | 15 | tests/commerce.test.ts, tests/intent.test.ts, tests/dialogue.ts | Diet, allergies, injected descriptions, stale approval and separate high-value confirmation exercised. [Supplemental live checks](codex-evidence/test-results/supabase-guardrails.json) passed. Ingredient labels remain limited. |
| M6 Evaluations | 10 | evals/run.ts, [guided audit](codex-evidence/test-results/guided-audit.json), [prior live run](codex-evidence/test-results/groq-revised.json) | [Production loopback with Supabase](codex-evidence/test-results/groq-latency.json) previously scored 34/40. Latest local Groq and Gemini tests passed 36/40. See [public comparison](production-comparison.md). Hidden tests unavailable. |
| Engineering | 10 | tests/browser.ts, tests/release.mjs, [workflow](../.github/workflows/checks.yml) | Local build and browser passed. Public browser and SDK checks passed. See the [public GitHub repository](https://github.com/Divyeshlang/Twiggy-Genie) and [CI status](https://github.com/Divyeshlang/Twiggy-Genie/actions). |
| Bonus | 30 | src/app/page.tsx and five IST browser fixtures | Time-based suggestions passed locally. Voice and group ordering absent. Hinglish partial. No points claimed. |
