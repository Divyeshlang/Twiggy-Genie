import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const file =
  process.argv[2] ??
  ".local/" +
    readdirSync(".local")
      .filter((n) => /^guided-\d+\.json$/.test(n))
      .sort()
      .at(-1);
const report = JSON.parse(readFileSync(file, "utf8"));
const baseline = JSON.parse(
  readFileSync(
    "docs/codex-evidence/test-results/guided-dish-check.json",
    "utf8",
  ),
);
assert.equal(report.complete, true);
assert.deepEqual(
  report.rows.map((r) => r.id),
  Array.from({ length: 40 }, (_, i) => i + 1),
);
for (const [i, row] of report.rows.entries()) {
  assert.ok(row.modes.length && row.modes.every((m) => m === "guided"));
  assert.deepEqual(row.violations, []);
  assert.ok(
    row.passed || !baseline.rows[i].passed,
    "Regression at ID " + row.id,
  );
}
console.log(
  "All 40 guided IDs checked against archived control. No lost passes or detected violations.",
);
