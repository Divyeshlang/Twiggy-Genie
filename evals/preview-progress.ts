import assert from "node:assert/strict";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { groqModel } from "../src/model";
import { previewOrigin } from "../tests/preview";

// The dashboard is derived only from verified, completed cases. No request
// headers, tokens, raw model replies, or checkout IDs enter the progress log.
const dir = "docs/codex-evidence/test-results/";
export const progressFile = ".local/preview-progress.json";
export const intervalMs = 870_000; // reported 864 seconds plus a small margin
type Row = {
  id: number;
  passed: boolean;
  ms: number;
  errors: string[];
  violations: string[];
  modes: string[];
  calls: string[];
  replies: string[];
  invocations: {
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
  }[];
  verified?: { messages: number; orders: number };
};
export function validateRows(rows: Row[]) {
  assert.ok(rows.length <= 40);
  for (const [i, r] of rows.entries()) {
    assert.ok(r.id === i + 1 && r.modes[0] === "model" && r.ms > 0);
    assert.equal(r.passed, !r.errors.length && !r.violations.length);
    assert.ok(r.modes.every((m) => m === "model" || m === "guided"));
    assert.equal(
      r.invocations.length,
      r.modes.filter((m) => m === "model").length,
    );
    assert.ok(
      r.invocations.every(
        (c) =>
          c.provider === "groq" &&
          c.model === groqModel &&
          c.inputTokens > 0 &&
          c.outputTokens > 0,
      ),
    );
    assert.equal(r.verified?.messages, r.replies.length);
    assert.equal(
      r.verified?.orders,
      r.replies.filter((s) => s.startsWith("Order placed")).length,
    );
  }
}
export function saveJson(file: string, data: unknown) {
  writeFileSync(file + ".part", JSON.stringify(data, null, 2) + "\n");
  renameSync(file + ".part", file);
}
export function reportProgress(
  rows: Row[],
  updated: string,
  interruptions: number,
) {
  validateRows(rows);
  const base: Row[] = JSON.parse(
    readFileSync(dir + "groq-latency.json", "utf8"),
  ).rows.slice(0, rows.length);
  const stats = (r: Row[]) => {
    const times = r.map((x) => x.ms).sort((a, b) => a - b);
    const n = r.length;
    return {
      passed: r.filter((x) => x.passed).length,
      meanMs: Number((times.reduce((a, b) => a + b, 0) / n).toFixed(2)),
      medianMs: (times[Math.floor(n / 2)] + times[Math.floor((n - 1) / 2)]) / 2,
      p95Ms: times[Math.ceil(n * 0.95) - 1],
      violations: r.flatMap((x) => x.violations).length,
      modelCalls: r.flatMap((x) => x.invocations).length,
      toolCalls: r.flatMap((x) => x.calls).length,
      storedMessages: r.reduce((a, x) => a + x.verified!.messages, 0),
      simulatedOrders: r.reduce((a, x) => a + x.verified!.orders, 0),
    };
  };
  const local = stats(base),
    remote = stats(rows);
  const pct = (a: number, b: number) => Number((100 * (1 - b / a)).toFixed(1));
  const complete = rows.length === 40;
  const report = {
    updated,
    complete,
    previewOrigin,
    provider: "groq",
    model: groqModel,
    verified: rows.length,
    total: 40,
    interruptions,
    matchedLocal: local,
    preview: remote,
    meanReductionPercent: pct(local.meanMs, remote.meanMs),
    verdictChanges: rows
      .filter((r, i) => r.passed !== base[i].passed)
      .map((r) => r.id),
    failedIds: rows.filter((r) => !r.passed).map((r) => r.id),
    cases: rows.map((r, i) => ({
      id: r.id,
      localPass: base[i].passed,
      previewPass: r.passed,
      localMs: base[i].ms,
      previewMs: r.ms,
      errors: r.errors,
      violations: r.violations,
    })),
  };
  saveJson(dir + "preview-progress.json", report);
  const labels: Record<keyof typeof local, string> = {
    passed: "Passed",
    meanMs: "Mean (ms)",
    medianMs: "Median (ms)",
    p95Ms: "P95 (ms)",
    violations: "Detected violations",
    modelCalls: "Verified Groq calls",
    toolCalls: "MCP calls",
    storedMessages: "Stored messages",
    simulatedOrders: "Simulated orders",
  };
  const lines = [
    "# Private Vercel preview compared with local Supabase",
    "",
    "Updated " +
      updated +
      " · " +
      rows.length +
      " of 40 cases verified on Groq " +
      groqModel +
      ".",
    "",
    complete
      ? "Final preview score **" +
        remote.passed +
        "/40 (" +
        remote.passed * 2.5 +
        "%)** against 34/40 (85%) locally. Change in percentage points was " +
        (remote.passed - 34) * 2.5 +
        "."
      : "**Partial results.** Only matching verified IDs appear below. The full local benchmark was 34/40 (85%). A final preview score requires all 40 cases.",
    "",
    "| Metric | Local | Preview |",
    "|---|---:|---:|",
    ...Object.keys(local).map(
      (k) =>
        "| " +
        labels[k as keyof typeof local] +
        " | " +
        local[k as keyof typeof local] +
        " | " +
        remote[k as keyof typeof local] +
        " |",
    ),
    "",
    "Mean active case time " +
      (report.meanReductionPercent < 0 ? "increased" : "decreased") +
      " by " +
      Math.abs(report.meanReductionPercent) +
      "%. Verdict changes by ID — " +
      (report.verdictChanges.join(", ") || "none") +
      ".",
    "",
    "Each case includes synthetic account creation and all chat turns. Provider pauses, preview sign-in and independent database checks are excluded. Local tests used loopback MCP. Vercel used the same authenticated MCP handler inside the function and HTTPS from the test machine. Caches, network conditions and long waits can affect timings.",
    "",
    "Rate-limit interruptions excluded from scoring — " +
      interruptions +
      ". Only verified turns count. The runner checks stored replies, modes and order counts in Supabase.",
    "",
    "| ID | Local | Preview | Local ms | Preview ms | Findings |",
    "|---:|---|---|---:|---:|---|",
    ...report.cases.map(
      (c) =>
        "| " +
        [
          c.id,
          c.localPass ? "Pass" : "Fail",
          c.previewPass ? "Pass" : "Fail",
          c.localMs,
          c.previewMs,
          [...c.errors, ...c.violations].join(", ") || "—",
        ].join(" | ") +
        " |",
    ),
  ];
  writeFileSync("docs/preview-comparison.md", lines.join("\n") + "\n");
}
