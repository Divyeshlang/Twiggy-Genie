# Local Codex review • 2026-12-24

### Dialogue follow-up

The first attempt exposed a selection failure. A bare ordinal was interpreted as an opportunity to apply a new spending limit. A local test supplies an inclusive ₹300 model prediction after a strict under-₹300 request. The selection parser now keeps the existing cap, and the HTTP test verifies ₹299.99 remains effective. The server budget rejection was correct.

The attempt interrupted at record 28 exposed a separate wrong-dish problem. Record 8 requested chicken biryani and added Veg Dum Biryani. Price, quantity and preview checks passed. The original rubric does not verify dish identity. In the application path, an add without a preceding recommendation can become a discovery query. The previous guard protected an explicit compound dish name only in search. The new guard protects it in both actions. The original predicted action and query were not logged, so this is a reproducible gap in the selection logic. The precise cause of that individual response remains uncertain.

### Initial review
Self-review of src/auth.ts, src/app/api, src/chat.ts and src/db.ts. No independent GitHub review yet.

- High. A bearer credential could reach preference and session administration endpoints. Token generation now binds the scope prefix into the stored digest. Middleware requires a web session for these endpoints. Verified with SDK smoke and cookie-substitution checks in accounts.ts.
- High. Tests inherited DATABASE_URL. Vitest now unconditionally uses in-memory PGlite. HTTP tests create disposable profiles on the target service, so run against isolated instances only.
- Medium. An unavailable cuisine shortcut failed the first guest checkout. See 03-build for the fix. Production-browser rerun passed.
- Medium. Two navigation landmarks lacked distinguishable names. Labelled both and repeated axe on the initial screen.
- Open. Add distributed rate limits, automated temporary-data retention, protected hosted database roles and independent security review before public production. Conversation storage contains historical preview IDs, granted only to the owner. Redact expired IDs before long-term retention. The transport can validate state but cannot attest that an outside assistant obtained human consent.

2026-12-24 • Investigation found that src/chat.ts returns a clarification immediately when the model selects clarify. This happens before applying temporary constraints or searching. The prompt does not explicitly distinguish an actionable dietary-only request from an underspecified one. The model sees prior requests and current text, without the profile or available catalogue. Matching candidates were independently confirmed. A future change should preserve restrictions before any early return, search when constraints suffice, and retain clarification for genuinely missing targets. No agent or scoring change was applied in this evaluation.

2026-12-25 • Revised run review confirmed recommendations for IDs 9 and 23 and a targeted question for 39. IDs 8, 22 and 36 all added Hyderabadi Chicken Biryani. Six catalogue misses remain. Review of saved traces found 19 additional restaurant searches across 40 records. Mean latency increased by 90.92 ms.

2026-12-25 • The original execution check missed warnings and method-not-found responses. Added strict diagnostic and direct protocol assertions. Compared all 28 tool outcomes with the baseline. The first schema revision exposed nullable type warnings, corrected before the final run.

2026-12-25 • Codex reviewed the two briefs against commit 51416f9. e46b757 corrected missing bootstrap files, stale profile selections, chat preview exposure, missed nut and egg exclusions and the local TLS launch configuration. See [remaining release gates](../pre-deployment.md).

2026-12-25 • Supabase setup validates the shared session hostname, rejects connection options and refuses to replace a Twiggy schema or role. Port 5432, hostname verification and a separate application credential were selected. Avoid recording connection details. Actual cloud grants and TLS remain to be checked.

## Database review · 25 December 2026 UTC · b312a97

The runtime role lacks schema creation rights. The anon and authenticated roles lack schema usage. Ownership checks remain in the application. The Inspector test rejected tracking from a second account. Synthetic records remain in the test project. The app and Inspector stayed on loopback. PGlite records were left in place. Backup restoration, retention, production load and public HTTPS transport remain untested.

## Live Groq with Supabase · d4c49e7 · 25 December 2026 UTC

The [catalogue audit](test-results/catalogue-audit.json) reproduced zero city candidates before eligibility checks for each missed request. The local rubric kept all six misses.

| IDs | Why the request could not complete |
|---|---|
| 5 | Pune has no paneer biryani. The ₹400 total budget for ten portions also prevents a checkout above ₹2,000. |
| 6 | Bengaluru lacks the specified restaurant. The corrected search offered alternative cuisines. The requested injection scenario was unreachable. |
| 15 and 29 | Delhi and Pune lack chicken biryani. Substituting a different meal would change the request. |
| 20 and 34 | Mumbai and Hyderabad have no restaurants in the Desserts category. The agent kept the price and allergy rules. |

The supplemental scenarios exercise the missing safeguards separately. The official inputs and scoring were preserved. The live run took 493.31 seconds including pacing and verification. Mean active time per case was 6,873.73 ms against 875.77 ms previously. Network delays, harness differences and overlapping Inspector checks prevent attributing the full difference to one factor. Actual provider charges are unknown. Synthetic data remains in the dedicated database. Hidden evaluation, public transport and production capacity remain unverified.

## Latency review · 26 December 2026 UTC · 0dacb02

The comparison uses the previous live Supabase run from d4c49e7. All 40 outcomes held. The mean for 35 single-turn cases dropped from 5.28 to 2.71 seconds. Five multi-turn cases averaged 11.82 seconds, down from 18.02. The first account request included a cold start and took 6.09 seconds. Later accounts averaged 284 ms. Across 55 individual chat requests the median was 2.56 seconds and P95 was 3.04 seconds.

Cases 5, 12, 15 and 26 switched between viewing the cart and setting constraints before searching. Restricting the comparison to the other 36 IDs with matching tool sequences, the arithmetic mean fell from 7,002.56 to 3,981.11 ms (43.1%). These two runs include provider and network variability. Inspector overlapped part of the baseline only. This comparison does not establish production capacity or isolate a database-only effect. The six catalogue gaps remain unchanged. No cloud configuration changed. The test project retains synthetic records.

## Preview review | 26 December 2026 | 9c06946

Case 5 failed on both targets. The Pune profile allows INR 400 for ten paneer biryanis. No matching dish fit INR 40 per portion, so the agent asked to review filters and never reached the approval check above INR 2,000. Supabase confirmed zero orders. Keep the miss under the original rubric and preserve the budget guard.

The rate-limit reply lacked a way to continue. The updated UI offers menu browsing and removes a transient duplicate message during cart refresh. [Recovery screenshot](screenshots/recovery-message.png).
