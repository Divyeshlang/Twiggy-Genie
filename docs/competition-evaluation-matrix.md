|Area|Max|Requirement|Plan|Status|Sources|Tests|Evidence|Estimate|Remaining|
|---|---:|---|---|---|---|---|---|---|---|
|Auth|10|Isolation|See plan|Local|src/commerce.ts|commerce.test.ts|04-test|Unscored|Verify|
|Commerce|15|Catalogue and checkout|See plan|Local|src/commerce.ts|commerce.test.ts|04-test|Unscored|Verify|
|MCP|20|8 tools|See plan|Local|src/mcp.ts|mcp-smoke.ts|04-test|Unscored|Verify|
|Agent|20|Context|See plan|Groq verified locally|src/chat.ts and src/model.ts|accounts.ts, model.test.ts, intent.test.ts, dialogue.ts|04-test|Unscored|Verify|
|Guardrails|15|Enforcement|See plan|Local|src/commerce.ts|commerce.test.ts|04-test|Unscored|Verify|
|Evals|10|25+ samples|See plan|Groq 32/40 and guided 34/40|evals/run.ts and evals/live.ts|40 per mode|groq-comparison.md|Unscored|Review revised run and named-dish audit|
|Engineering|10|Ship|See plan|Local build|src/app|browser.ts|07-ship|Unscored|Verify|
|Bonus|30|Eligible features|See plan|Partial|page.tsx|Pending|screenshots|Unscored|Verify|
