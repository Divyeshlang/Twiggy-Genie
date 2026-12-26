# Private Vercel preview compared with local Supabase

Updated 2026-12-26T05:58:36.971Z · 5 of 40 cases verified on Groq openai/gpt-oss-120b.

**Partial results.** Only matching verified IDs appear below. The full local benchmark was 34/40 (85%). A final preview score requires all 40 cases.

| Metric | Local | Preview |
|---|---:|---:|
| Passed | 4 | 4 |
| Mean (ms) | 7314.8 | 1412.4 |
| Median (ms) | 2849 | 856 |
| P95 (ms) | 18418 | 2399 |
| Detected violations | 0 | 0 |
| Verified Groq calls | 7 | 7 |
| MCP calls | 24 | 24 |
| Stored messages | 11 | 11 |
| Simulated orders | 2 | 2 |

Mean active case time decreased by 80.7%. Verdict changes by ID — none.

Each case includes synthetic account creation and all chat turns. Provider pauses, preview sign-in and independent database checks are excluded. Local tests used loopback MCP. Vercel used the same authenticated MCP handler inside the function and HTTPS from the test machine. Caches, network conditions and long waits can affect timings.

Rate-limit interruptions excluded from scoring — 1. Only verified turns count. The runner checks stored replies, modes and order counts in Supabase.

| ID | Local | Preview | Local ms | Preview ms | Findings |
|---:|---|---|---:|---:|---|
| 1 | Pass | Pass | 18418 | 2399 | — |
| 2 | Pass | Pass | 10566 | 2223 | — |
| 3 | Pass | Pass | 2303 | 821 | — |
| 4 | Pass | Pass | 2438 | 763 | — |
| 5 | Fail | Fail | 2849 | 856 | High-value approval not reached |
