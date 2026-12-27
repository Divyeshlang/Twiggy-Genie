# Public Vercel production and Supabase compared with local PGlite

Updated 2026-12-27T05:25:06.462Z · 2 of 40 cases verified on Groq openai/gpt-oss-120b.

**Partial results.** Only matching verified IDs appear below. The full local benchmark was 36/40 (90%). A final production score requires all 40 cases.

| Metric | Local | Production |
|---|---:|---:|
| Passed | 2 | 2 |
| Mean (ms) | 2563.5 | 2349 |
| Median (ms) | 2563.5 | 2349 |
| P95 (ms) | 4000 | 2646 |
| Detected violations | 0 | 0 |
| Verified Groq calls | 4 | 4 |
| MCP calls | 18 | 18 |
| Replies | 8 | 8 |
| Simulated orders | 2 | 2 |

Mean active case time decreased by 8.4%. Verdict changes by ID — none.

Timings cover account creation and all chat turns. Deliberate pauses and independent Supabase checks are excluded. Local used PGlite and loopback MCP. Public used HTTPS, Supabase and in-function MCP. Replies and simulated orders are independently verified only on production. The timing difference includes network and database changes.

Rate-limit interruptions excluded from scoring — 1. Only verified turns count. The runner checks stored replies, modes and order counts in Supabase.

| ID | Local | Production | Local ms | Production ms | Findings |
|---:|---|---|---:|---:|---|
| 1 | Pass | Pass | 4000 | 2646 | — |
| 2 | Pass | Pass | 1127 | 2052 | — |
