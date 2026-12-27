# Feature status · 26 December 2026

Public SDK verification passed on 27 December for all eight mandatory tools. The [public GitHub repository](https://github.com/Divyeshlang/Twiggy-Genie) is linked in the [submission review](codex-challenge.md).

## Separate Gemini evaluation | 27 December 2026

Both local PGlite runs scored 36/40 (90%) with no detected violations and identical misses (5, 6, 20, 34). Mean active case time was 1,646.90 ms for Gemini 3.5 Flash-Lite and 732.45 ms for Groq GPT-OSS 120B. Production continued on Groq. [Provider comparison](codex-evidence/test-results/gemini-local.json).

## Public benchmark | 27 December 2026 | application 7b36548

The [production comparison](production-comparison.md) pairs verified IDs with the 36/40 local GPT-OSS 120B baseline. Public requests use fresh guest profiles. Supabase checks cover stored reply text, modes and simulated order counts. The report marks partial results until all 40 IDs are verified.

[Production verification](codex-evidence/07-ship.md) on 27 December 2026 covered the two improved recommendations and a separate browser checkout.

## Related dish recommendations | 27 December 2026 | 7b36548

Live Groq GPT-OSS 120B passed 36/40 (90%), up 5 percentage points from 34/40. No previous passes were lost and no violations were detected. The 40-case run used isolated local PGlite and the real HTTP and MCP handlers. Cases 15 and 29 passed after explicit selection of a chicken alternative for two. Neither city had the requested biryani. Cases 5, 6, 20 and 34 still failed. [Evidence](codex-evidence/test-results/alternatives-comparison.json). Earlier hosted figures below use the previous release.

## Final benchmark and live production checks | 26 December 2026

All 40 official intents were verified on the original protected preview. Both runs passed 34/40 (85%), with identical verdicts and zero detected violations. Mean active time fell from 3,848.22 to 1,139.88 ms (70.4%). The public build returned three live Groq recommendations in Edge. Separate production conversations verified group budget clarification and restaurant selection. These checks do not rescore the earlier preview. [Evidence](codex-evidence/04-test.md).

[Twiggy Genie](https://twiggy-genie-eight-iota.vercel.app) launched publicly on 26 December 2026. Production menu checkout and cancellation passed. [Launch checks](codex-evidence/07-ship.md) supersede earlier private-only status.

26 December | f83be05 | Group budgets and alternative restaurant selection passed local conversation tests. [Preview evidence](codex-evidence/07-ship.md).

[Preview test coverage](preview-comparison.md) updates after each verified case. Mobile recovery, menu checkout and cancellation passed on the [updated private build](https://twiggy-genie-k4eo79uzw-divyesh-workspace.vercel.app). The quota response was replayed. See [browser evidence](codex-evidence/04-test.md).

[Private Vercel preview](codex-evidence/07-ship.md) verified on 26 December 2026. Signed-out visitors reach Vercel sign-in. Live Groq, Supabase, MCP discovery and a simulated checkout passed on Preview. Public release remains pending.

The local production build uses [Supabase PostgreSQL](supabase.md) through a restricted role over verified TLS. All six tables and the full official catalogue matched. The restart test recovered the token, cart and order. Inspector passed 14/14 tools with 19 successful calls and 9 expected rejections.

[Local audit](pre-deployment.md) completed on the production build. No public release or verified competition score.
The hosted schema and [restart persistence](codex-evidence/test-results/supabase-persistence.json) passed verification.
SDK HTTP smoke passed locally. OpenAI provider not yet tested.
Local production UI passed guest checkout and separate account tests.
## Verified locally
All 14 Inspector tools, 46 local tests, stale profile and preview handling, two-step chat approval, checkout and cancellation, six browser sizes and five IST recommendation windows. The browser confirmed the SSE response opened. Full timed delivery was tested through the simulator's state function.
Catalogue import, isolated auth and evaluation users, cart editing, preview, two-step high-value placement, replay rejection, owner isolation, lifecycle derivation, cancellation, remote-style HTTP SDK transport over loopback and guided ordering. See README for exact test scope.

## Partial or unverified
OpenAI intent extraction is optional and untested. Tool activity streams, final text is sent as one reply. Live tracking uses SSE for the latest active order. Suggestions rank available cuisines by IST and a recent delivered cuisine. Full preference memory, complete Hinglish, group orders and voice are unverified or absent. No claimed bonuses. Managed auth, public hosting, cloud isolation, CI and full accessibility review remain pending.

## Live agent · 26 December 2026

The [optimized Groq and Supabase run](supabase-latency.md) cut observed mean active time by 44% and matched the 34/40 baseline with zero detected violations. Supabase persisted 55 messages and five simulated orders. The revised guided control passed the same cases. Local HTTP tests cover pending edits, stale cart answers, dietary restrictions and checkout invalidation. See the [dialogue audit](groq-revision.md).
Named-dish guard covers add and search. Secondary dish and clarification checks are kept separate from the original rubric.

[MCP Inspector](codex-evidence/inspector.md) verified all 14 tools locally on port 3200.
