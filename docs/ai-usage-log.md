2026-12-24 • Codex analysed the supplied brief and archive, planned architecture and began the approved local build. No verified model identifier. No generated evaluation results.
Codex authored the SQL, commerce service, auth, contracts and tests. Observed spice gap corrected.
Codex authored transport, local SDK smoke test, optional agent and guided mode.
2026-12-24 • Codex authored UI, test scripts and evaluation harness. Imagegen generated a nine-tile illustrative food contact sheet. No customer imagery. Guided evals used no model.
Codex wrote the guided evaluation harness, reviewed results and authored the README, architecture and CI configuration. See 05-review for findings.
2026-12-24 • Codex consulted Groq docs and implemented a Groq adapter, transport check and live evaluation runner. Provider fixtures in unit tests are excluded from the benchmark.
2026-12-24 • User requested live benchmark and failure analysis after privately configuring Groq. GPT-OSS 120B extracted intents from 40 simulated requests and five selection follow-ups. Deterministic code controlled MCP and checkout. Codex ran a local control and audited records without publishing or deploying.
2026-12-24 • Codex revised agent policy and built regression tests. Interrupted Groq attempt saved separately. Provider identity and aggregate token counts only in traces. No raw credentials.
2026-12-25 • Codex continued the evaluation, diagnosed a wrong-dish selection and preserved the interrupted trace separately. The final benchmark uses one version from ID 1.

2026-12-25 • Codex verified the completed Groq run against the 80% baseline and final guided control. The live agent passed 34/40. Saved the per-case comparison and kept the additional quality checks outside the scoring rubric. No publication or deployment.

2026-12-25 • Codex installed isolated local Inspector tooling, verified 14 tools via CLI and captured the connected web interface in headless Edge. No model inference used by the MCP test.

2026-12-25 • User requested the final dual-competition local audit. Codex reviewed the supplied criteria, corrected packaging, chat and API handling, and extended regression checks in e46b757. Synthetic requests used the configured Groq integration. The 40-case repeat was guided. No publication or deployment.

2026-12-25 • Codex prepared local Supabase provisioning and verification for the existing test project. A hidden terminal collects input. Local SQL tests passed and hosted verification is pending.

2026-12-25 • Codex ran the requested password-only Supabase login test and recorded a sanitized result. The user supplied private input directly to the local process. No password, project identifier or URI was included in the evidence.

2026-12-25 UTC • The user requested the remaining Supabase setup, seed, persistence and MCP verification without publishing. Codex implemented b312a97, diagnosed SQLSTATE 22023, provisioned the dedicated database using a privately entered administrator password, verified the runtime role and ran the restart and Inspector tests. All orders were simulated. No public release.

2026-12-25 UTC • User requested live Groq with Supabase against 85%, fixes and local evidence. Codex implemented d4c49e7, stopped an 11-case pilot for fixes, reran all 40 official IDs and verified 45 calls to openai/gpt-oss-120b through Groq. The revised build matched 34/40. Two additional model calls checked separate fixtures. No publishing or deployment.

2026-12-26 UTC • The user requested Supabase latency improvements, a live Groq rerun and comparison against 85% with no deployment. Codex measured database round trips, changed the request paths and added timing and isolation checks in 0dacb02. Groq openai/gpt-oss-120b handled 45 verified benchmark calls. The 40 official cases preserved all verdicts and mean active time decreased 44%. An additional account test used live chat outside the benchmark.

2026-12-26 • User authorized private Vercel deployment, sensitive Preview credentials and an empty 404-only initialization in Production. Codex staged the deployment, adapted internal MCP transport and verified protected HTTP routes in c9224a2. One live Groq search used openai/gpt-oss-120b. The synthetic order was cancelled.

2026-12-26 | 9c06946 | Codex added protected browser tests and checkpointed evaluation, removed a duplicate pending message and added menu access after quota limits. Groq openai/gpt-oss-120b completed the first five cases before the daily limit interrupted case 6. No substitute model. [Progress](preview-comparison.md).

2026-12-26 | f83be05 | After approval to address intents 5 and 6, Codex changed src/chat.ts and added tests/recovery.test.ts. The isolated tests use guided parsing and real local commerce via a test adapter. No live model calls in those tests. The unchanged GPT-OSS 120B benchmark resumed at case 8 after a hosted failure.

2026-12-26 | User authorized public Vercel deployment with Groq and Supabase. Codex configured sensitive Production variables, deployed source f83be05, verified public access and added a production option to tests/browser.ts. No credentials recorded. The original preview benchmark resumed at case 32 and reached 37 before another Groq rate limit.

2026-12-26 | Following the request for final results, Codex resumed the original run at case 40 after a hosted error, validated all 40 rows against the local reference, strengthened tests/browser.ts to verify model, tokens and a displayed recommendation, and checked the public deployment recorded in e290cb8. Three production requests used Groq openai/gpt-oss-120b. The two short clarification replies used guided logic. No new deployment or rubric changes.

2026-12-27 | 7b36548 | User requested improvements, six retests and all 40 live intents before deployment. Codex updated src/chat.ts and tests/recovery.test.ts, added tests/compare-alternatives.mjs and used 47 verified Groq openai/gpt-oss-120b calls. All three JSON inputs matched the supplied ZIP. git diff against 0edb2a0 confirmed unchanged evals/run.ts and evals/live.ts.

2026-12-27 | Deployed tested source 7b36548 after saving the full evidence in 9e33de2. Verified three separate public Groq GPT-OSS 120B requests, including node --import tsx tests/browser.ts --production. See [production verification](codex-evidence/07-ship.md).

2026-12-27 | Public evaluation of release 7b36548 requested after the 90% local run. Codex added a pinned public origin in evals/run.ts and production reporting in evals/preview-progress.ts. The grading block matched 815623c. Production requires neither a Vercel cookie nor a local agent. Groq rate-limited case 3 after two verified cases. The runner saved the interruption outside the scored records.

2026-12-27 | User requested a parallel local Gemini test while keeping production on Groq. Codex implemented opt-in local selection in src/model.ts, evals/live.ts and evals/run.ts, with provider safeguards in tests/model.test.ts and a separate tests/compare-gemini.mjs. The first key was rejected. The replacement authenticated successfully. No secrets entered the reports and Vercel was unchanged.

2026-12-27 | Submission readiness question. Codex reviewed the supplied checklists and Git dates, corrected stale hosted status in the walkthrough and challenge notes, and verified all eight mandatory tools through the public MCP endpoint. No external submission or repository publication.

2026-12-27 | The user supplied the public GitHub destination. Codex verified the empty repository, linked origin, expanded credential scanning for Google keys and encrypted files, and prepared the existing main history for publication. Competition entries remain separate.
