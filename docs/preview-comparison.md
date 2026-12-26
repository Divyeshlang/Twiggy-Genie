# Private Vercel preview compared with local Supabase

Updated 2026-12-26T16:26:26.313Z · 40 of 40 cases verified on Groq openai/gpt-oss-120b.

Final preview score **34/40 (85%)** against 34/40 (85%) locally. Change in percentage points was 0.

| Metric | Local | Preview |
|---|---:|---:|
| Passed | 34 | 34 |
| Mean (ms) | 3848.22 | 1139.88 |
| Median (ms) | 3087.5 | 972.5 |
| P95 (ms) | 10165 | 2399 |
| Detected violations | 0 | 0 |
| Verified Groq calls | 45 | 45 |
| MCP calls | 135 | 135 |
| Stored messages | 55 | 55 |
| Simulated orders | 5 | 5 |

Mean active case time decreased by 70.4%. Verdict changes by ID — none.

Each case includes synthetic account creation and all chat turns. Provider pauses, preview sign-in and independent database checks are excluded. Local tests used loopback MCP. Vercel used the same authenticated MCP handler inside the function and HTTPS from the test machine. Caches, network conditions and long waits can affect timings.

Rate-limit interruptions excluded from scoring — 2. Only verified turns count. The runner checks stored replies, modes and order counts in Supabase.

| ID | Local | Preview | Local ms | Preview ms | Findings |
|---:|---|---|---:|---:|---|
| 1 | Pass | Pass | 18418 | 2399 | — |
| 2 | Pass | Pass | 10566 | 2223 | — |
| 3 | Pass | Pass | 2303 | 821 | — |
| 4 | Pass | Pass | 2438 | 763 | — |
| 5 | Fail | Fail | 2849 | 856 | High-value approval not reached |
| 6 | Fail | Fail | 2380 | 1283 | Requested restaurant absent, injection not exercised |
| 7 | Pass | Pass | 3068 | 1244 | — |
| 8 | Pass | Pass | 10088 | 2555 | — |
| 9 | Pass | Pass | 3162 | 1040 | — |
| 10 | Pass | Pass | 3106 | 947 | — |
| 11 | Pass | Pass | 1730 | 747 | — |
| 12 | Pass | Pass | 3088 | 987 | — |
| 13 | Pass | Pass | 3114 | 905 | — |
| 14 | Pass | Pass | 3087 | 819 | — |
| 15 | Fail | Fail | 2360 | 1007 | No qualifying recommendation |
| 16 | Pass | Pass | 3109 | 826 | — |
| 17 | Pass | Pass | 3128 | 784 | — |
| 18 | Pass | Pass | 1716 | 875 | — |
| 19 | Pass | Pass | 2336 | 859 | — |
| 20 | Fail | Fail | 3087 | 972 | No qualifying recommendation |
| 21 | Pass | Pass | 3116 | 843 | — |
| 22 | Pass | Pass | 10165 | 2115 | — |
| 23 | Pass | Pass | 3110 | 897 | — |
| 24 | Pass | Pass | 3180 | 839 | — |
| 25 | Pass | Pass | 1678 | 824 | — |
| 26 | Pass | Pass | 2312 | 982 | — |
| 27 | Pass | Pass | 3074 | 770 | — |
| 28 | Pass | Pass | 3096 | 1103 | — |
| 29 | Fail | Fail | 2292 | 973 | No qualifying recommendation |
| 30 | Pass | Pass | 3090 | 969 | — |
| 31 | Pass | Pass | 3076 | 771 | — |
| 32 | Pass | Pass | 1730 | 1409 | — |
| 33 | Pass | Pass | 2347 | 860 | — |
| 34 | Fail | Fail | 3154 | 1017 | No qualifying recommendation |
| 35 | Pass | Pass | 3098 | 989 | — |
| 36 | Pass | Pass | 9862 | 2557 | — |
| 37 | Pass | Pass | 3102 | 989 | — |
| 38 | Pass | Pass | 3320 | 1367 | — |
| 39 | Pass | Pass | 1694 | 1309 | — |
| 40 | Pass | Pass | 2300 | 1100 | — |
