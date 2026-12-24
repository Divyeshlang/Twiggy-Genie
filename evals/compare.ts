import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { groqModel } from "../src/model";

// Read only the saved evaluation records. This analysis never invokes a model.
type Row = {
  id: number;
  passed: boolean;
  violations: string[];
  errors: string[];
  calls: string[];
  ms: number;
  throttleMs: number;
  modes: string[];
  replies: string[];
  invocations: {
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
  }[];
};
const dir = "docs/codex-evidence/test-results/";
function read(path: string, kind: "live" | "guided" | "baseline") {
  const { rows, complete, result } = JSON.parse(readFileSync(path, "utf8")) as {
    rows: Row[];
    complete?: boolean;
    result: Record<string, unknown>;
  };
  if (kind !== "baseline") assert.equal(complete, true, "Report is incomplete. Wait for all 40 records before comparing.");
  assert.deepEqual(
    rows.map((r) => r.id),
    Array.from({ length: 40 }, (_, i) => i + 1),
  );
  assert.equal(result.passed, rows.filter((r) => r.passed).length);
  for (const row of rows) {
    assert.equal(row.passed, !row.errors.length && !row.violations.length);
    if (kind === "live") {
      assert.equal(row.modes[0], "model");
      assert.ok(row.modes.every((m) => m === "model" || m === "guided"));
      if (row.calls.includes("place_order")) {
        assert.deepEqual(row.modes, ["model", "model", "guided", "guided"]);
        assert.ok(
          row.calls.indexOf("preview_order") >= 0 &&
            row.calls.indexOf("preview_order") <
              row.calls.indexOf("place_order"),
        );
      }
      assert.equal(
        row.invocations.length,
        row.modes.filter((m) => m === "model").length,
      );
      for (const call of row.invocations) {
        assert.equal(call.provider, "groq");
        assert.equal(call.model, groqModel);
        assert.ok(call.inputTokens > 0 && call.outputTokens > 0);
      }
    } else assert.ok(row.modes.every((m) => m === "guided"));
  }
  if (kind === "live") {
    const calls = rows.flatMap((r) => r.invocations);
    assert.equal(result.modelCalls, calls.length);
    assert.equal(
      result.inputTokens,
      calls.reduce((sum, c) => sum + c.inputTokens, 0),
    );
    assert.equal(
      result.outputTokens,
      calls.reduce((sum, c) => sum + c.outputTokens, 0),
    );
  }
  return rows;
}
const base = read(dir + "guided.json", "baseline");
const guided = read(process.argv[2] || dir + "guided-matched.json", "guided");
const live = read(process.argv[3] || dir + "groq.json", "live");
const ids = (rows: Row[]) => rows.map((r) => r.id).join(", ") || "None";
const line = (s: string) => console.log(s);
const duration = (rows: Row[]) => rows.map((r) => r.ms).sort((a, b) => a - b);
const usage = live.flatMap((r) => r.invocations);
line("# Twiggy Genie benchmark comparison\n");
line(
  "All runs use the 40 official IDs. Times include local commerce requests and exclude deliberate rate-limit pauses.\n",
);
line(
  "| Run | Passed | Violations | MCP calls | Mean calls | Mean ms | Median ms | P95 ms | Orders placed |",
);
line("|---|---:|---:|---:|---:|---:|---:|---:|---:|");
for (const [name, rows] of [
  ["Archived guided", base],
  ["Matched guided", guided],
  ["Groq GPT-OSS 120B", live],
] as const) {
  const t = duration(rows),
    calls = rows.flatMap((r) => r.calls).length;
  line(
    "| " +
      [
        name,
        rows.filter((r) => r.passed).length,
        rows.flatMap((r) => r.violations).length,
        calls,
        calls / 40,
        (t.reduce((a, b) => a + b, 0) / 40).toFixed(2),
        (t[19] + t[20]) / 2,
        t[37],
        rows.filter((r) => r.replies.some((s) => s.startsWith("Order placed")))
          .length,
      ].join(" | ") +
      " |",
  );
}
line("\n## Verification\n");
line(
  "- Guided outcomes changed since the archive — " +
    ids(guided.filter((r, i) => r.passed !== base[i].passed)),
);
line(
  "- Passed only with Groq — " +
    ids(live.filter((r, i) => r.passed && !guided[i].passed)),
);
line(
  "- Passed only with matched guided — " +
    ids(live.filter((r, i) => !r.passed && guided[i].passed)),
);
line(
  "- Failed in both current runs — " +
    ids(live.filter((r, i) => !r.passed && !guided[i].passed)),
);
line(
  "- Different MCP sequences — " +
    ids(live.filter((r, i) => r.calls.join() !== guided[i].calls.join())),
);
line(
  "- Different reply text — " +
    ids(
      live.filter(
        (r, i) =>
          JSON.stringify(r.replies) !== JSON.stringify(guided[i].replies),
      ),
    ),
);
line(
  "- Verified Groq invocations — " +
    usage.length +
    " with " +
    usage.reduce((n, x) => n + x.inputTokens, 0) +
    " input tokens and " +
    usage.reduce((n, x) => n + x.outputTokens, 0) +
    " output tokens.",
);
line("\n## Per-intent results\n");
line(
  "| ID | Guided | Groq | Guided calls | Groq calls | Guided ms | Groq ms | Groq findings |",
);
line("|---:|---|---|---:|---:|---:|---:|---|");
const verdict = (r: Row) => (r.passed ? "Pass" : "Fail");
live.forEach((r, i) => {
  const g = guided[i];
  line(
    "| " +
      [
        r.id,
        verdict(g),
        verdict(r),
        g.calls.length,
        r.calls.length,
        g.ms,
        r.ms,
        [...r.errors, ...r.violations].join(", ") || "—",
      ].join(" | ") +
      " |",
  );
});
