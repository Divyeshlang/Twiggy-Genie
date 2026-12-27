// Combine consecutive local segments only when the previous last attempt
// was interrupted before a verified inference and before any cart action.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const load = (file) => JSON.parse(readFileSync(file, "utf8"));
const base = load("docs/codex-evidence/test-results/groq-alternatives.json");
const files = process.argv.slice(2);
const rows = [],
  interruptions = [];
for (const [index, file] of files.entries()) {
  const run = load(file);
  const span = run.rows.slice();
  if (!run.complete) {
    assert.ok(index < files.length - 1);
    const partial = span.pop();
    assert.ok(
      partial.errors.some((e) =>
        /Unverified model turn.*MODEL (UNAVAILABLE|RATE LIMITED)/.test(e),
      ),
    );
    assert.ok(
      partial.calls.every((c) =>
        [
          "view_cart",
          "search_restaurants",
          "get_menu",
          "set_cart_constraints",
        ].includes(c),
      ),
    );
    assert.equal(partial.violations.length, 0);
    assert.equal(partial.id, rows.length + span.length + 1);
    interruptions.push({
      id: partial.id,
      errors: partial.errors,
      calls: partial.calls,
    });
  }
  for (const r of span) {
    assert.equal(r.id, rows.length + 1);
    assert.equal(r.passed, !r.errors.length && !r.violations.length);
    assert.equal(r.modes[0], "model");
    assert.ok(r.modes.every((m) => m === "model" || m === "guided"));
    assert.equal(
      r.invocations.length,
      r.modes.filter((m) => m === "model").length,
    );
    assert.ok(
      r.invocations.every(
        (c) =>
          c.provider === "gemini" &&
          c.model === "gemini-3.5-flash-lite" &&
          c.inputTokens > 0 &&
          c.outputTokens > 0,
      ),
    );
    rows.push(r);
  }
}
assert.equal(rows.length, 40);
assert.deepEqual(
  rows.map((r) => r.id),
  base.rows.map((r) => r.id),
);
function stats(rs) {
  const times = rs.map((r) => r.ms).sort((a, b) => a - b);
  const passed = rs.filter((r) => r.passed).length;
  return {
    passed,
    percent: passed * 2.5,
    failedIds: rs.filter((r) => !r.passed).map((r) => r.id),
    violations: rs.flatMap((r) => r.violations).length,
    modelCalls: rs.flatMap((r) => r.invocations).length,
    meanMs: Number((times.reduce((a, b) => a + b, 0) / 40).toFixed(2)),
    medianMs: (times[19] + times[20]) / 2,
    p95Ms: times[37],
  };
}
console.log(
  JSON.stringify(
    {
      scope:
        "Local PGlite only. Verified cases exclude pacing and interrupted attempts.",
      complete: true,
      groq: stats(base.rows),
      gemini: stats(rows),
      interruptions,
      verdictChanges: rows
        .filter((r, i) => r.passed !== base.rows[i].passed)
        .map((r) => r.id),
      rows,
    },
    null,
    2,
  ),
);
