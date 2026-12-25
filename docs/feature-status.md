# Feature status · 25 December 2026

[Supabase read-only login](codex-evidence/test-results/supabase-connection.json) verified on 25 December 2026. [Provisioning](supabase.md), restricted-role verification and hosted application tests remain pending. The local app still uses PGlite.

[Local audit](pre-deployment.md) completed on the production build. No public release or verified competition score.
Embedded seed and commerce tested. Hosted schema and persistence unverified.
SDK HTTP smoke passed locally. OpenAI provider not yet tested.
Local production UI passed guest checkout and separate account tests.
## Verified locally
All 14 Inspector tools, 39 unit tests, stale profile and preview handling, two-step chat approval, checkout and cancellation, six browser sizes and five IST recommendation windows. The browser confirmed the SSE response opened. Full timed delivery was tested through the simulator's state function.
Catalogue import, isolated auth and evaluation users, cart editing, preview, two-step high-value placement, replay rejection, owner isolation, lifecycle derivation, cancellation, remote-style HTTP SDK transport over loopback and guided ordering. See README for exact test scope.

## Partial or unverified
OpenAI intent extraction is optional and untested. Tool activity streams, final text is sent as one reply. Live tracking uses SSE for the latest active order. Suggestions rank available cuisines by IST and a recent delivered cuisine. Full preference memory, complete Hinglish, group orders and voice are unverified or absent. No claimed bonuses. Managed auth, public hosting, cloud isolation, CI and full accessibility review remain pending.

## Live agent · 25 December 2026

Groq GPT-OSS 120B passed 34/40 locally, up from 32/40. The revised guided control passed the same cases. Local HTTP tests cover pending edits, stale cart answers, dietary restrictions and checkout invalidation. See the [dialogue audit](groq-revision.md).
Named-dish guard covers add and search. Secondary dish and clarification checks are kept separate from the original rubric.

[MCP Inspector](codex-evidence/inspector.md) verified all 14 tools locally on port 3200.
