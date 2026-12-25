# Twiggy Genie pre-deployment audit

**Database follow-up · b312a97 · 25 December 2026 UTC**

The local production build uses [Supabase PostgreSQL](supabase.md) through a restricted role over verified TLS. All six tables and the full official catalogue matched. The restart test recovered the token, cart and order. Inspector passed 14/14 tools with 19 successful calls and 9 expected rejections. The audit below describes the earlier PGlite build. Public release remains on hold.

25 December 2026 · Local production build · Implementation `e46b757`

**Decision — local demonstration ready. Public release on hold.** This assessment uses the two supplied briefs. Competition dates, eligibility and cross-entry rules could not be independently verified. No repository was published and no hosted infrastructure was configured.

## Findings and evidence

| Finding | Correction and retest |
|---|---|
| Cold-start inputs missing | Both Next route manifests omitted the SQL migration and two catalogue JSON files. The updated build traces all three in both routes. The startup routine checks catalogue counts, handles a failed connection and serializes PostgreSQL initialization. Hosted concurrency remains untested. |
| Live edit stayed at ₹343 | The original Next process could not verify the Groq certificate chain. An unauthenticated Node check failed with UNABLE_TO_VERIFY_LEAF_SIGNATURE and reached HTTP 401 with the system trust store. dev and start now use --use-system-ca. The same signed-in synthetic edit then used GPT-OSS 120B and reached ₹686. |
| Stale suggestions after profile changes | Profile updates advance the cart version. The API test rejected an add using the earlier version. A null profile body now returns 400. |
| Chat preview data | Browser chat omits the confirmation ID and history omits pending selections and previews. Subsequent turns clear superseded previews in the thread. The MCP contract still returns the ID. Tests verified stale refusal and separate approval for ₹2,058. |
| Ambiguous exclusions | Broad nut exclusions cover peanut and tree nut. Tests include egg exclusions, ordering egg fried rice without peanuts and a rejected tree-nut dish. Catalogue labels cannot guarantee absence of ingredients or cross-contact. |
| Weak automation checks | The workflow now checks startup files, credentials, account isolation and all 40 guided outcomes against the saved control. Local equivalents passed. Remote CI has not run. |

## Reproduction and observed results

Windows, Node 22.17.0, Next 16.5.3, PGlite, Inspector 2.20.0 on Node 24.24.0. Run from the project root using [README setup](../README.md). Set APP_ORIGIN to http://127.0.0.1:3200 in both shells. Stop the old Next instance before rebuilding. The build ignored a parent lockfile outside the project.

| Command or check | Local result |
|---|---|
| pnpm check and pnpm test | Underlying tsc --noEmit and vitest run passed, 39 tests in three files |
| node --import tsx evals/live.ts --check | Isolated guided HTTP dialogue, constraints, separate high-value confirmation and cancellation passed |
| pnpm build and pnpm start -H 127.0.0.1 -p 3200 | next build --webpack passed. Local production server started. |
| node --import tsx tests/accounts.ts | Signup, wrong password, profile, stale cart, token scope and revocation, logout, live quantity edit and stale approval passed |
| node --import tsx tests/mcp-smoke.ts | SDK discovered 14 and exercised eight mandatory tools including isolation and replay rejection |
| [Inspector CLI](codex-evidence/test-results/inspector-audit.json) | 14 tools, 19 successful calls, nine expected rejections, zero strict findings and matching schemas. Resource and prompt checks passed. |
| node --import tsx tests/browser.ts | Fresh Edge context. No horizontal overflow at 390, 430, 768, 1366, 1440 and 1920 px. Zero initial axe findings, no page errors, guest checkout and cancellation passed. SSE returned HTTP 200 with event-stream content. |
| Browser clock checks | At 08, 13, 17, 20 and 02 hours IST the first picks were South Indian, North Indian, Street Food, South Indian and Chinese. Each opened the selected cuisine with restaurant results. |
| node --import tsx evals/live.ts --guided and node tests/check-guided.mjs | [40 IDs](codex-evidence/test-results/guided-audit.json), 34 passes, six catalogue misses, zero detected violations. No previous passes lost. |
| node --env-file-if-exists=.env.local tests/release.mjs | No matches for tested credential patterns or configured secret values in tracked files, reachable Git objects and browser assets. Both bootstrap file checks passed. This scan cannot detect every secret or read text inside screenshots. |

## Release gates after authorization

1. Confirm the [Codex competition conditions](codex-challenge.md), Twiggy brief unlock, submission deadlines and permission to enter the same project. Review every image and export for personal information. Preserve the real commit dates.
2. Use a private build step to acquire the official ZIP, verify the README hash and extract into data before building. Git excludes the source archive and catalogue. Do not assume a repository checkout contains them. Run the release check on a full clone.
3. Use a Node host that supports Streamable HTTP, SSE and server-side requests to its own origin. Configure APP_ORIGIN to the exact HTTPS URL without a trailing slash. Set DATABASE_URL for an isolated PostgreSQL database and GROQ_API_KEY privately on the server. Keep test flags off. Never upload .env.local or .local.
4. Test initial seeding, a second cold start and persistence across restarts. Review database grants, backups, temporary account and abandoned preview retention, per-client throttling and provider spending limits. The current account creation limiter is process-local. No distributed controls were tested.
5. After separate approval for public access, check /api/ready, the guest and registered flows in an incognito session, authenticated /mcp discovery, checkout and SSE through the public proxy. Use synthetic data only. Run CI and record logs, URL and commit. Keep the current Inspector harness on loopback. Never expose the Inspector proxy publicly.
6. Hold the release on failed isolation, confirmation, startup, or catalogue checks. Restore the last verified build and database backup if a hosted rollout fails. No rollback has been rehearsed.
