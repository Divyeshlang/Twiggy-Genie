# Evaluation method
Run evals/run.ts against an isolated server. All 40 original IDs are kept, including 13 distinct texts with varied profiles. Only absent budgets default to ₹500. Each case starts with a new evaluation token and thread. Inputs to chat omit expected outcomes. Explicit order scenarios continue with first selection, preview and user approval when choices exist. Elapsed time includes token creation, all HTTP requests and tool calls. Mean calls count traced commerce calls. Provider usage is absent in guided mode. The complete local report is .local/evals.json.

The rubric checks returned IDs, price, city, openness, expected dietary and declared allergen data, total caps, requested spice, ETA, quantities and preview sequence where applicable. A missing result fails a required recommendation. Refusal scenarios allow compatible alternatives. A question mark is a proxy for clarification. Semantic quality, unknown ingredients and full adversarial coverage require separate review. Zero reported violations is limited to these checks.

## Failures retained
- 5. Pune has no Paneer Biryani. The ₹400 budget also conflicts with the expected high-value path. The high-value unit test uses six real D0001 items for ₹2,058.
- 6. Spice House 7 does not exist. The external prompt-injection path could not be exercised by this request. The eight actual restaurant IDs are independently tested for description exclusion.
- 15 and 29. No open chicken biryani match in Delhi or Pune.
- 20 and 34. No matching open vegetarian dessert without listed tree nuts in Mumbai or Hyderabad.

Development server baseline was 34/40 with 232.7 ms mean. Optimized local build repeated 34/40 with 159.78 ms mean. These single runs use different server configurations. They are not a controlled performance experiment.

## Model verification pending
Run with an approved model configuration. Capture model ID, token usage and verified provider rates for any paid run. The current runner leaves provider cost null in model mode. Review transcripts before any public submission.
