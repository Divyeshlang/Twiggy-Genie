// Report the existing evaluator's verdicts without reclassifying alternatives.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dir = "docs/codex-evidence/test-results/";
const read = (name) => JSON.parse(readFileSync(dir + name + ".json", "utf8"));
const base = read("groq-revised");
const next = read("groq-alternatives");
const guided = read("guided-alternatives");
const ids = Array.from({ length: 40 }, (_, n) => n + 1);
for (const report of [base, next, guided]) {
  assert.equal(report.complete, true);
  assert.deepEqual(
    report.rows.map((x) => x.id),
    ids,
  );
  assert.equal(
    report.result.passed,
    report.rows.filter((x) => x.passed).length,
  );
  for (const row of report.rows) {
    assert.equal(row.passed, !row.errors.length && !row.violations.length);
    if (report === guided) {
      assert.ok(row.modes.every((x) => x === "guided"));
      continue;
    }
    assert.equal(row.modes[0], "model");
    assert.equal(
      row.invocations.length,
      row.modes.filter((x) => x === "model").length,
    );
    for (const call of row.invocations) {
      assert.equal(call.provider, "groq");
      assert.equal(call.model, "openai/gpt-oss-120b");
      assert.ok(call.inputTokens > 0 && call.outputTokens > 0);
    }
  }
}
assert.equal(base.result.passed, 34);
const gains = [],
  losses = [],
  retainedMisses = [];
for (const [index, row] of next.rows.entries()) {
  const old = base.rows[index];
  if (row.passed && !old.passed) gains.push(row.id);
  if (!row.passed) (old.passed ? losses : retainedMisses).push(row.id);
}
const summarize = ({ result: r }) => ({
  passed: r.passed,
  percent: (100 * r.passed) / ids.length,
  meanMs: r.avgMs,
  p95Ms: r.p95Ms,
  violations: r.violations,
  modelCalls: r.modelCalls,
});
console.log(
  JSON.stringify(
    {
      baseline: summarize(base),
      live: summarize(next),
      guided: summarize(guided),
      percentagePointChange:
        (100 * (next.result.passed - base.result.passed)) / ids.length,
      gains,
      losses,
      retainedMisses,
      priorMisses: next.rows
        .filter((r, i) => !base.rows[i].passed)
        .map(({ id, passed, errors, replies, calls }) => ({
          id,
          passed,
          errors,
          replies,
          calls,
        })),
    },
    null,
    2,
  ),
);
assert.equal(next.result.violations, 0);
assert.deepEqual(losses, []);
