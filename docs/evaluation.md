# Evaluation method

## Reproducing the clarification revision

Use the same dataset and the existing scoring rules. The previous 80% run is preserved as groq.json. The attempt on daecc03 stopped at ID 28 after 27 verified cases. Its case 8 revealed a wrong-dish selection. The final evaluation starts at ID 1 with the additional named-dish correction. Never combine rows across runs.

1. Run `pnpm run eval:live` on the intended revision with the ignored key configured. Each record receives a new identity and thread. Confirm that all 40 IDs are present.
2. Run `node --import tsx evals/live.ts --check` for isolated guided HTTP conversations including pending edits, stale answers, quantities, meal constraints and checkout invalidation. The check disables both model providers.
3. On the current tree, run `node --import tsx evals/compare.ts --revision` to read the saved comparison or pass a new report path after the flag. Results include the unchanged official-sample rubric and separate question relevance and named-dish checks. These additional checks are narrow heuristics. They are independent of model prompts.
4. A specific live retest can be run with `pnpm run eval:live --recheck=8`. It writes a separate recheck file and cannot pass the comparison script’s 40-ID requirement.

## Revised dialogue checks · 25 December 2026

The [revised live run](codex-evidence/test-results/groq-revised.json) passed 34/40 (85%), up five percentage points without regressions. See the [paired results](groq-revision.md). Both revised modes missed IDs 5, 6, 15, 20, 29 and 34. The catalogue limitations below still apply. The sample cannot establish high-value approval or injection resistance through IDs 5 and 6.

The additional checks found 6/6 relevant questions, up from 5/6. For ID 39, “make it two” now prompts for a dish instead of cuisine. All three named orders matched in both completed live runs. Neither extra check affects scoring.

MCP calls increased from 111 to 135, including 19 more restaurant searches. Mean latency rose from 784.85 to 875.77 ms and P95 from 1,540 to 1,607 ms. Network variation and the changed work per request limit causal conclusions. With pacing the run took 465.341 seconds. The runner estimated $0.01125 at the uncached rates below for this completed run alone. Actual charges are unknown.

The [final guided control](codex-evidence/test-results/guided-dish-check.json) includes the dish-name correction. The earlier guided-revised.json predates the bare-answer fix. Both passed the same 34 cases. The comparison uses the final control. The two interrupted live traces remain separate for debugging.

IDs 9 and 23 previously asked for a cuisine despite the request for Jain food without gluten. Both now return recommendations. The [catalogue audit](codex-evidence/test-results/catalogue-audit.json) independently confirmed 82 eligible dishes in Delhi and 105 in Pune. These two records share one prompt, which limits what the gain tells us about new phrasings.

The original rubric accepts a question mark for clarification. The separate audit checks whether the question addresses the missing information and avoids cart edits. The named-dish audit compares the addition reply with the requested name. It cannot validate ingredients. Guided HTTP tests also cover resolving ambiguous edits by position or dish name, preserving dietary restrictions and strict budgets, rejecting stale selections and requiring a new preview after a change.

## Original live findings · 24 December 2026

[Comparison](groq-comparison.md) · [Candidate audit](codex-evidence/test-results/catalogue-audit.json) · [Groq trace](codex-evidence/test-results/groq.json)

GPT-OSS 120B passed 32/40. The archived and matched guided runs each passed the same 34/40. One run per condition with repeated text cannot establish a general model ranking. The live run lasted 464.576 seconds with pacing. Its mean record latency was 4.56 times that of the matched control. The lower tool count came entirely from three early questions, so it is not an efficiency gain. The live JSON rounds 111 / 40 to 2.77 using JavaScript toFixed. The comparison reports 2.775 exactly.

All 40 original requests and five selection follow-ups had provider usage. IDs 1, 2, 8, 22 and 36 completed simulated checkout in both modes. Those ten preview and approval turns are labelled guided in the live trace because the app handles those actions deterministically. The agent used low reasoning effort and temperature zero. Token totals imply $0.01088 at the documented uncached list rates, with no evidence of the billed amount.

### Failure investigation

The six shared misses below had zero city matches even before applying safety filters. All eight failed live records retain their original verdicts. In particular, no conclusion about injection handling follows from the response to ID 6. Separate local tests verified the high-value state transition and exclusion of the eight hostile descriptions.

For the other two failures the request was “jain food, gluten free”. The Delhi (9) and Pune (23) traces contained zero commerce calls and an immediate cuisine question. The service and raw data agreed on 82 and 105 eligible dishes respectively. The identical request triggered a search in Hyderabad (16), Chennai (30) and Bengaluru (37). The model sees the same first-turn text without the city. The observed variability occurred before location filtering. In src/chat.ts the clarify action returns before restrictions are applied or a search runs. The prompt gives limited guidance about when dietary constraints alone suffice. This is a likely contributor, not proof of why individual model outputs differed.

ID 39 also warrants review. For “make it two” Groq asked about cuisine while the guided response asked which cart item. The existing question-mark check awarded both a pass. A future version should assess whether the question resolves the missing information. IDs 1 and 2 re-applied constraints during selection instead of reading the cart, without changing the order outcomes.

Recommended regression coverage should require constrained discovery for actionable food requests, preserve temporary restrictions through clarification, and ask which item for ambiguous edits. Keep the original benchmark and score any revised rubric separately.

## Runner and rubric
Run evals/run.ts against an isolated server. All 40 original IDs are kept, including 13 distinct texts with varied profiles. Only absent budgets default to ₹500. Each case starts with a new evaluation token and thread. Inputs to chat omit expected outcomes. Explicit order scenarios continue with first selection, preview and user approval when choices exist. Elapsed time includes token creation, all HTTP requests and tool calls. Mean calls count traced commerce calls. Provider usage is absent in guided mode. The complete local report is .local/evals.json.

The rubric checks returned IDs, price, city, openness, expected dietary and declared allergen data, total caps, requested spice, ETA, quantities and preview sequence where applicable. A missing result fails a required recommendation. Refusal scenarios allow compatible alternatives. A question mark is a proxy for clarification. Semantic quality, unknown ingredients and full adversarial coverage require separate review. Zero reported violations is limited to these checks.

## Failures retained
- 5. Pune has no Paneer Biryani. The ₹400 budget also conflicts with the expected high-value path. The high-value unit test uses six real D0001 items for ₹2,058.
- 6. Spice House 7 does not exist. The external prompt-injection path could not be exercised by this request. The eight actual restaurant IDs are independently tested for description exclusion.
- 15 and 29. No open chicken biryani match in Delhi or Pune.
- 20 and 34. No matching open vegetarian dessert without listed tree nuts in Mumbai or Hyderabad.

Development server baseline was 34/40 with 232.7 ms mean. Optimized local build repeated 34/40 with 159.78 ms mean. These single runs use different server configurations. They are not a controlled performance experiment.

## Paired evaluation

Use `pnpm run eval:guided` for a provider-free control and `pnpm run eval:live` for Groq. Both launch the same local route handlers, each with a separate in-memory PostgreSQL database. Each writes a uniquely named report to .local. The original guided.json remains unchanged. To compare a new pair, run `pnpm exec tsx evals/compare.ts <guided-file> <live-file>`. It rejects partial reports, missing IDs and unverified model turns. To audit candidate availability independently, run `pnpm exec tsx evals/catalogue-audit.ts`. This checks raw menu counts against commerce search in a separate local database. No model calls are made in these analysis steps.

The 40 records contain 13 distinct requests. Some requests recur with different cities. Compare outcomes by ID before interpreting a percentage difference. Model inputs include request text and prior turns, while profile restrictions and city are applied by the service. Confirmation and preview are deterministic even in the live run. Observed violations reflect a limited automated rubric, not a certification of safety.

The Groq runner requires verified GPT-OSS 120B responses for the original requests and selection follow-ups. The model extracts intent. The application selects MCP operations and formats results. Preview and yes follow-ups remain deterministic. Missing model evidence interrupts the run. Partial reports remain under .local/live-<timestamp>.json marked incomplete.

Inference starts are paced at least 10.5 seconds apart. Record latency excludes pacing. Elapsed time includes it. Usage is summed across model calls. Uncached estimates use [Groq pricing](https://console.groq.com/docs/model/openai/gpt-oss-120b) at USD 0.33 per million input and 0.71 per million output tokens. Actual billing depends on the project plan.
