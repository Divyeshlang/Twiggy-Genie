# Twiggy Genie · Judge walkthrough

Open [the public app](https://twiggy-genie-eight-iota.vercel.app) or use [local setup](../README.md), [the scoring matrix](competition-evaluation-matrix.md) and [the audit](pre-deployment.md). No hidden judge tasks have been run.

1. Show a fresh guest account and preferences. The official POST /api/eval/token contract creates a separate identity for each test. Inspector uses its own isolated cart.
2. Ask for spicy vegetarian food under ₹300 without peanuts within 30 minutes. Show the tool trace, prices, ETA and dietary filters. A bare “something nice” asks a preference question. An actionable dietary request searches directly.
3. Choose a result within budget. Ask for two portions. Show the recalculated total or the budget rejection. With multiple possible items, the agent asks which one. Changing an approved cart requires a new preview.
4. Review the cart, say yes, track the simulated order and cancel before preparation. Preview IDs stay under server control for Genie. MCP clients receive the expiring ID and must obtain human consent. The database checks ownership, expiry, fingerprint and replay. Above ₹2,000 a second approval is mandatory.
5. In Inspector show the eight mandatory tools and six extensions. Run view_cart, search_restaurants and get_menu. Explain that the server omits untrusted restaurant descriptions and validates writes regardless of the model response.
6. Show the [live Groq local result](codex-evidence/test-results/groq-alternatives.json), 36/40 (90%). Cases 15 and 29 passed with user-selected alternatives. Keep cases 5, 6, 20 and 34 as misses. Show [public benchmark coverage](production-comparison.md) separately.

Time-of-day ranking was exercised locally at five IST hours. Tool activity streams and the final reply arrives together. Tracking updates the order interface. Preference reuse is limited to a recent delivered cuisine. Full Hinglish, voice and group ordering are outside verified coverage. No bonus points claimed.

The supplied brief requires a public repository created after unlock and public operation. Public operation and the eight required MCP tools passed on 27 December. The [public GitHub repository](https://github.com/Divyeshlang/Twiggy-Genie) was created on 27 December 2026 at 10:04 UTC. See [hosted checks](https://github.com/Divyeshlang/Twiggy-Genie/actions).
