import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { groqModel } from "../src/model";

// Read only the saved evaluation records. This analysis never invokes a model.
type Row = {
  verified?: { messages: number; orders: number };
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
  if (kind !== "baseline")
    assert.equal(
      complete,
      true,
      "Report is incomplete. Wait for all 40 records before comparing.",
    );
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
const hosted = process.argv[2] === "--supabase";
const revision = hosted || process.argv[2] === "--revision";
const base = read(dir + "guided.json", "baseline");
const guided = revision
  ? read(dir + (hosted ? "groq-revised.json" : "groq.json"), "live")
  : read(process.argv[2] || dir + "guided-matched.json", "guided");
const live = read(
  process.argv[3] ||
    dir +
      (hosted
        ? "groq-supabase.json"
        : revision
          ? "groq-revised.json"
          : "groq.json"),
  "live",
);
const control = revision
  ? read(
      dir +
        (hosted ? "guided-supabase-control.json" : "guided-dish-check.json"),
      "guided",
    )
  : base;
if (hosted) {
  assert.equal(guided.filter((r) => r.passed).length, 34);
  for (const row of live) {
    assert.equal(row.verified?.messages, row.replies.length);
    assert.equal(
      row.verified?.orders,
      row.replies.filter((s) => s.startsWith("Order placed")).length,
    );
  }
}
const ids = (rows: Row[]) => rows.map((r) => r.id).join(", ") || "None";
const line = (s: string) => console.log(s);
const duration = (rows: Row[]) => rows.map((r) => r.ms).sort((a, b) => a - b);
const usage = live.flatMap((r) => r.invocations);
line(
  hosted
    ? "# Live Groq and Supabase against the 85% baseline\n"
    : revision
      ? "# Groq agent changes against the 80% baseline\n"
      : "# Twiggy Genie benchmark comparison\n",
);
line(
  hosted
    ? "All runs use the same 40 official IDs and local rubric. Times include synthetic login and the complete conversation. They exclude pacing and independent database checks. The earlier live run used an isolated HTTP harness with PGlite. The new run used the production build on loopback with Supabase, so the timing difference includes both changes.\n"
    : "All runs use the 40 official IDs. Times include local commerce requests and exclude deliberate rate-limit pauses.\n",
);
line(
  "| Run | Passed | Violations | MCP calls | Mean calls | Mean ms | Median ms | P95 ms | Orders placed |",
);
line("|---|---:|---:|---:|---:|---:|---:|---:|---:|");
for (const [name, rows] of [
  [
    hosted
      ? "Guided control · PGlite"
      : revision
        ? "Revised guided control"
        : "Archived guided",
    control,
  ],
  [
    hosted
      ? "Previous Groq · PGlite"
      : revision
        ? "Previous Groq"
        : "Matched guided",
    guided,
  ],
  [
    hosted
      ? "Groq · Supabase"
      : revision
        ? "Revised Groq"
        : "Groq GPT-OSS 120B",
    live,
  ],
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
if (hosted) {
  const count = live.filter((r) => r.passed).length;
  line(
    `- Passed ${count}/40 (${count * 2.5}%), a change of ${(count - 34) * 2.5} percentage points from 85%.`,
  );
  line(
    `- Verified ${live.reduce((s, r) => s + r.verified!.messages, 0)} stored messages and ${live.reduce((s, r) => s + r.verified!.orders, 0)} simulated orders across 40 authenticated threads. Preview and confirmation use deterministic server logic.`,
  );
}
line(
  "- Guided outcomes changed since the archive — " +
    ids(
      (revision ? control : guided).filter(
        (r, i) => r.passed !== base[i].passed,
      ),
    ),
);
line(
  (revision ? "- Newly passing on Groq — " : "- Passed only with Groq — ") +
    ids(live.filter((r, i) => r.passed && !guided[i].passed)),
);
line(
  (revision
    ? "- Groq regressions — "
    : "- Passed only with matched guided — ") +
    ids(live.filter((r, i) => !r.passed && guided[i].passed)),
);
line(
  (revision
    ? "- Failed in both Groq runs — "
    : "- Failed in both current runs — ") +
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
if (revision) {
  const samples = JSON.parse(
    readFileSync("data/twiggy_genie_v1/intents.json", "utf8"),
  ) as {
    id: number;
    text: string;
    expect: { asks_clarifying_question?: boolean };
  }[];
  const clarification = samples.filter(
    (s) => s.expect.asks_clarifying_question,
  );
  line("\n## Clarification quality audit\n");
  line(
    "This extra check does not change the original scores. It looks for one relevant question without an attempted cart edit. Quantity changes should ask which item to edit. Vague discovery should ask about a food preference. These keyword checks cover only the supplied clarification prompts.\n",
  );
  line(
    "| ID | Previous reply | Revised reply | Previous check | Revised check |",
  );
  line("|---:|---|---|---|---|");
  for (const s of clarification) {
    const relevant = /\b(make|quantity|change)\b/i.test(s.text)
      ? /\b(item|dish|selection)\b/i
      : /\b(flavour|flavor|cuisine|dish|food|budget)\b/i;
    const evaluate = (row: Row) =>
      row.replies[0].split("?").length === 2 &&
      relevant.test(row.replies[0]) &&
      !row.calls.some((c) =>
        /^(add|remove|update|replace|clear|place)_/.test(c),
      )
        ? "Pass"
        : "Miss";
    const a = guided[s.id - 1],
      b = live[s.id - 1];
    line(
      "| " +
        [s.id, a.replies[0], b.replies[0], evaluate(a), evaluate(b)].join(
          " | ",
        ) +
        " |",
    );
  }
  line("\n## Named dish audit\n");
  line(
    "For simulated placements that name a menu dish, compare the requested dish with the agent’s recorded addition. This check is separate from the original rubric.\n",
  );
  const names = JSON.parse(
    readFileSync("data/twiggy_genie_v1/dishes.json", "utf8"),
  ) as { name: string }[];
  line(
    "| ID | Request | Previous addition | Revised addition | Revised match |",
  );
  line("|---|---|---|---|---|");
  for (const s of samples) {
    const before = guided[s.id - 1],
      after = live[s.id - 1];
    if (!after.calls.includes("place_order")) continue;
    const requested = s.text
      .toLowerCase()
      .split(/\s+for\s+/)[0]
      .trim();
    if (!names.some((d) => d.name.toLowerCase().includes(requested))) continue;
    const added = (r: Row) =>
      r.replies.find((x) => x.startsWith("Added ")) ?? "No addition recorded";
    line(
      "| " +
        [
          s.id,
          s.text,
          added(before),
          added(after),
          added(after).toLowerCase().includes(requested) ? "Pass" : "Miss",
        ].join(" | ") +
        " |",
    );
  }
}
line("\n## Per-intent results\n");
line(
  revision
    ? "| ID | Previous | Revised | Previous calls | Revised calls | Previous ms | Revised ms | Revised findings |"
    : "| ID | Guided | Groq | Guided calls | Groq calls | Guided ms | Groq ms | Groq findings |",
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
