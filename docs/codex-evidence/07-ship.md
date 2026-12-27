2026-12-24 • Next 16.5.3 local production build compiled, type-checked and generated four static pages. Dynamic /api/[...path] and /mcp routes. Started on http://127.0.0.1:3100. See README for reproduction. Public release, hosting logs and an external incognito check are pending.

2026-12-25 • Local production build ready on 127.0.0.1:3200. API and MCP manifests include SQL and both seed files. No published release, hosted database or external verification.

## Protected Vercel preview · 26 December 2026 · c9224a2

[Private Vercel preview](https://twiggy-genie-g32pp7260-divyesh-workspace.vercel.app) · [Deployment details](https://vercel.com/divyesh-workspace/twiggy-genie/3HG19z1CEazFDw86sYp6gzbqNho7)

The user requested deployment, selected Vercel with private access, approved the restricted database URL and Groq key for Preview only, then authorized a separate empty 404 placeholder. The private Vercel project runs Next.js with Node 22 in hnd1. The CLI reported READY. Vercel confirmed both variables are sensitive and scoped only to Preview.

### Procedure and corrections

- Installed Vercel CLI 69.10.0 under the ignored local tools directory using the Windows trust store after a registry certificate error. The user completed sign-in privately. The project creation API rejected nodeVersion, so the runtime was set after project creation.
- Run node scripts/stage-deployment.mjs to assemble a fresh source directory. It copies only the listed app files, configuration, lockfile, illustration and validated public CA. Hosted builds read the seeded Supabase project directly and refuse a local fallback. Neither the source dataset nor the local environment is needed in the upload. Build and upload from separate clean staging directories. The initial manifest check caught a working-directory-dependent CA lookup. The corrected build resolves the CA relative to the configuration module and included it in both route traces.
- Link only the staged directory with vercel link. Exclude any CLI-generated local environment file. Automatic review blocked the initial credential transfer. Following specific authorization, the CLI accepted the two secrets via stdin. The source bundle contains neither secret.
- The CLI refused an initial Preview deployment. With separate approval, an isolated prebuilt directory containing only a 404 route and empty page was deployed using vercel deploy --prebuilt --prod --skip-domain. Its authenticated response was 404. Never run that command on the app. The app used vercel deploy --environment preview from the linked clean stage. No custom domain or production promotion.
- For the hosted build the SDK sends internal Streamable HTTP requests to the authenticated MCP handler in the same process. External clients use /mcp through Vercel Authentication. The application forwards no Vercel sign-in cookies. The Vercel CLI rejected curl --config, so tests passed synthetic guest authorization headers via stdin instead.

### Verification

| Check | Result |
|---|---|
| Anonymous GET /, /api/ready and /mcp | All returned 302 to vercel.com/sso-api |
| Authenticated GET / and /api/ready | 200 with Twiggy Genie title and 120 restaurants |
| MCP initialize and tools/list | 14 discovered, repeated with a new synthetic profile |
| Live chat | Groq openai/gpt-oss-120b returned three choices through set_cart_constraints, search_restaurants and get_menu |
| Simulated order | ₹343 preview with no exposed confirmation ID. Zero orders before approval, one afterward. Cancellation succeeded and final cart was empty. |
| Local regression | npm.cmd run check and npm.cmd test passed, 46 tests. The staged Next build passed. |

The hosted tests used authenticated HTTP requests via vercel curl. The full 40-intent and 14-tool execution reports describe the earlier local build. No hosted browser interaction, concurrency test or public judge access was verified. Synthetic records remain in the test project.

## Private preview testing | 26 December 2026 | 9c06946

[Private UI update](https://twiggy-genie-k4eo79uzw-divyesh-workspace.vercel.app) · [Vercel build](https://vercel.com/divyesh-workspace/twiggy-genie/C7oJ7StTTcG8eNy1835wcXeiYG72) · [Benchmark deployment](https://twiggy-genie-g32pp7260-divyesh-workspace.vercel.app)

Tokyo build ready. Signed-out requests for /, /api/ready and /mcp redirected to Vercel authentication. Authenticated readiness returned 120 restaurants. UI changes cover food image loading, duplicate chat text and the quota fallback. The evaluation stays on its original URL for consistency. No production promotion.

## Corrected protected build | 26 December 2026 | f83be05

[Private preview](https://twiggy-genie-umwimzo2r-divyesh-workspace.vercel.app) · [Build](https://vercel.com/divyesh-workspace/twiggy-genie/GXsaKjTN3x73PLkRwgZvsP8K5595) · [Edge results](test-results/group-preview-browser.json)

An intermediate deployment timed out at mobile recovery. The staging copy lacked the latest layout.tsx and page.tsx. After synchronizing both, a full src comparison returned no differences. The replacement build reached READY in Tokyo. Vercel sign-in protected /, /api/ready and /mcp. Authenticated readiness returned 120 restaurants. The browser test replayed the rate limit, then used real menu, checkout, order stream and cancellation endpoints. All six viewport checks passed. Production unchanged.

## Public production | 26 December 2026

[Twiggy Genie](https://twiggy-genie-eight-iota.vercel.app) · [Deployment](https://vercel.com/divyesh-workspace/twiggy-genie/DYMsCXaTs66zb3fDk852KKzM5mX9) · [Readiness](test-results/production-readiness.json) · [Edge](test-results/production-menu.json)

Public deployment authorized by the user. Verified the staging source against the tested workspace, created sensitive Production-only GROQ_API_KEY and DATABASE_URL entries, and ran vercel deploy --prod against divyesh-workspace/twiggy-genie. Tokyo build READY. The public alias returned HTTP 200 without Vercel credentials. Production uses the same restricted Supabase database and Groq allowance as Preview. Browser menu checkout and cancellation passed. A live production model response remains unverified at launch. Orders are simulated.

## Final benchmark and live production checks | 26 December 2026

The public build returned three live Groq recommendations in Edge. Separate production conversations verified group budget clarification and restaurant selection. These checks do not rescore the earlier preview. [Browser result](test-results/production-chat.json) · [Conversation results](test-results/production-clarifications.json). The quota follow-up was removed after completion. No production changes were needed.

## Production verification | 27 December 2026 | 7b36548

[Public app](https://twiggy-genie-eight-iota.vercel.app) · [Production build](https://vercel.com/divyesh-workspace/twiggy-genie/AgvobtDsSHercJ1vRgioNXX9oNM6) · [Guest sessions](test-results/production-alternatives.json) · [Edge](test-results/alternatives-browser.json)

Tokyo deployment reached READY after benchmark evidence commit 9e33de2. Both public Groq checks returned labelled alternatives and left guest carts empty. Edge rendered three live recommendations, passed six viewport checks and completed simulated checkout and cancellation. The source directory was compared with the tested workspace before vercel deploy --prod. The public alias was verified through the deployment API. Delhi offered two Chicken Kathi Rolls for INR 276 and Pune offered two portions of Butter Chicken for INR 456. No order was placed in either guest check. The browser checkout was a separate session. Public tests sampled the deployment. The full 90% result used local PGlite.
