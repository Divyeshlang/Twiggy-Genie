# Twiggy Genie verification

[Public app](https://twiggy-genie-eight-iota.vercel.app) · [GitHub Actions](https://github.com/Divyeshlang/Twiggy-Genie/actions/runs/52092484345) · [MCP connection](../../README.md#external-mcp-connection)

The public MCP SDK check on 27 December 2026 discovered 14 tools and exercised the eight mandatory operations. It covered separate accounts, diet rejection, confirmation replay and order cancellation. [Inspector details](inspector.md).

The [local benchmark](test-results/alternatives-comparison.json) scored 36/40 with Groq GPT-OSS 120B. Cases 15 and 29 passed with explicitly selected chicken alternatives. Cases 5, 6, 20 and 34 remained misses. The [separate Gemini run](test-results/gemini-local.json) got the same verdicts. [Public benchmark status](../production-comparison.md) covers the hosted run separately.

The [production build](https://vercel.com/divyesh-workspace/twiggy-genie/AgvobtDsSHercJ1vRgioNXX9oNM6) passed [live checkout in Edge](test-results/alternatives-browser.json), [alternative menu checks](test-results/production-alternatives.json) and [menu checkout](test-results/public-menu-recheck.json). All orders are simulated.
