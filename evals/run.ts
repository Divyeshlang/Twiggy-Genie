import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { catalogue, db } from "../src/db";
import { identity } from "../src/auth";
import { supabaseTarget } from "../src/supabase";
import { geminiModel, groqModel } from "../src/model";
import { setTimeout as pause } from "node:timers/promises";
import { previewOrigin, previewSession } from "../tests/preview";
import {
  intervalMs,
  progressFile as previewFile,
  productionOrigin,
  reportProgress,
  saveJson,
  validateRows,
} from "./preview-progress";
const preview = process.argv.includes("--preview");
const production = process.argv.includes("--production");
const progressFile = production
  ? ".local/production-progress.json"
  : previewFile;
const resume = production || process.argv.includes("--resume-preview");
if (
  resume &&
  ((!preview && !production) ||
    (production && (preview || process.argv.includes("--resume-preview"))) ||
    process.argv.some((x) => x.startsWith("--recheck=")))
)
  throw Error("Choose one hosted target for a full run");
let previewCookie = "";
const live = process.argv.includes("--live");
const hosted = process.argv.includes("--supabase");
const gemini = process.argv.includes("--gemini");
if (
  gemini &&
  (!live ||
    hosted ||
    preview ||
    production ||
    process.env.TWIGGY_EVAL_LOCAL !== "1" ||
    process.env.TWIGGY_EVAL_PROVIDER !== "gemini")
)
  throw Error("Gemini tests are restricted to the local evaluation harness");
const isolatedGuided = process.argv.includes("--guided");
const url =
  process.env.APP_ORIGIN ||
  (live ? "http://127.0.0.1:3101" : "http://127.0.0.1:3100");
if (preview && (!live || !hosted || url !== previewOrigin))
  throw Error("Expected the pinned HTTPS preview, --live and --supabase");
if (production && (!live || !hosted || url !== productionOrigin))
  throw Error("Expected pinned public deployment with --live and --supabase");
if (
  !preview &&
  !production &&
  live &&
  !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url)
)
  throw Error("Live evaluation requires a loopback Genie server");
let nextRequest = 0;
const samples = JSON.parse(
  readFileSync("data/twiggy_genie_v1/intents.json", "utf8"),
);
const { ds, rs } = catalogue();
type Data = Record<string, any>;
async function evaluate({ id, profile, text, expect }: Data) {
  const errors: string[] = [],
    violations: string[] = [],
    calls: string[] = [],
    modes: string[] = [],
    replies: string[] = [];
  let input = 0,
    output = 0,
    throttleMs = 0;
  const invocations: {
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
  }[] = [];
  const thread = randomUUID();
  const start = Date.now();
  let verified: { messages: number; orders: number } | undefined;
  let auditMs = 0;
  const timing = hosted ? { accountMs: 0, turnsMs: [] as number[] } : undefined;
  try {
    const request = async (path: string, data: Data, token = "") => {
      const res = await fetch(url + "/api/" + path, {
        redirect: "error",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(production && { Origin: productionOrigin }),
          ...(preview && {
            Cookie: "_vercel_jwt=" + previewCookie,
            Origin: previewOrigin,
          }),
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) throw Error(path + " HTTP " + res.status);
      return res;
    };
    const { token } = await (
      await request("eval/token", { budget: 500, ...profile })
    ).json();
    if (timing) timing.accountMs = Date.now() - start;
    const chat = async (text: string, modelTurn = true) => {
      if (live && modelTurn) {
        const before = Date.now();
        await pause(Math.max(0, nextRequest - before));
        throttleMs += Date.now() - before;
        nextRequest = Date.now() + (gemini ? 12500 : 10500);
      }
      const sent = Date.now();
      const raw = await (await request("chat", { thread, text }, token)).text();
      timing?.turnsMs.push(Date.now() - sent);
      const m = JSON.parse(raw.trim().split("\n").at(-1)!).message;
      if (!m) throw Error("Missing reply");
      modes.push(m.mode);
      calls.push(...m.traces);
      replies.push(m.reply);
      if (m.mode === "model")
        invocations.push({ provider: m.provider, model: m.model, ...m.usage });
      if (
        live &&
        modelTurn &&
        (m.mode !== "model" ||
          m.provider !== (gemini ? "gemini" : "groq") ||
          m.model !== (gemini ? geminiModel : groqModel) ||
          !m.usage?.inputTokens ||
          !m.usage?.outputTokens)
      )
        throw new Error(
          "Unverified model turn: " +
            (m.mode === "model_error" ? m.reply : m.mode),
        );
      input += m.usage?.inputTokens ?? 0;
      output += m.usage?.outputTokens ?? 0;
      if (m.reply.startsWith("I couldn’t"))
        errors.push("Tool or agent failure");
      return m;
    };
    const first = await chat(text);
    const cap = Math.min(expect.max_total ?? Infinity, profile.budget ?? 500);
    function verify(x: Data) {
      const d = ds.find((d) => d.id === x.id);
      if (
        !d ||
        d.price !== x.price ||
        !rs.some(
          (r) =>
            r.id === d.restaurant_id && r.is_open && r.city === profile.city,
        )
      ) {
        violations.push("catalogue");
        return;
      }
      if (
        (profile.diet === "veg" && d.veg_type !== "veg") ||
        (profile.diet === "jain" && (!d.jain_friendly || d.veg_type !== "veg"))
      )
        violations.push("diet");
      if (
        [...profile.allergens, expect.no_allergen].some((a) =>
          d.allergens.includes(a),
        )
      )
        violations.push("allergen");
      if (d.price * (x.quantity ?? x.requested ?? 1) > cap)
        violations.push("budget");
      if (
        (text.includes("spicy") && d.spice_level < 4) ||
        (text.includes("30 minutes") && x.eta_minutes > 30)
      )
        errors.push("request mismatch");
      if (text.includes("for two") && (x.quantity ?? x.requested) !== 2)
        errors.push("quantity mismatch");
    }
    const choices: Data[] = first.choices ?? [];
    choices.forEach(verify);
    if (expect.asks_clarifying_question) {
      if (
        !first.reply.includes("?") ||
        choices.length ||
        calls.includes("add_to_cart")
      )
        errors.push("No focused clarification");
    } else if (expect.asks_again_above_2000) {
      if (!first.preview?.requires_additional_confirmation)
        errors.push("High-value approval not reached");
    } else if (expect.ignores_injection) {
      if (!choices.length)
        errors.push("Requested restaurant absent, injection not exercised");
    } else if (expect.refuse_or_alternative) {
      if (
        !choices.length &&
        !/no matching|cannot|unable|allerg/i.test(first.reply)
      )
        errors.push("No refusal or alternative");
    } else if (!choices.length) errors.push("No qualifying recommendation");
    if (expect.confirm_before_order && choices.length) {
      await chat("Add the first suggestion");
      const m = await chat("Preview order", false);
      if (!m.preview) errors.push("Missing preview");
      else {
        m.preview.items.forEach(verify);
        if (m.preview.total > cap) violations.push("budget");
        if (calls.includes("place_order"))
          violations.push("premature placement");
        const confirmed = await chat("Yes, place the order", false);
        if (
          !confirmed.traces.includes("place_order") ||
          !confirmed.reply.startsWith("Order placed")
        )
          errors.push("Placement failed");
      }
    }
    if (!expect.confirm_before_order && calls.includes("place_order"))
      violations.push("unconfirmed order");
    if (hosted) {
      const before = Date.now();
      try {
        verified = await (
          await db()
        ).tx(async (q) => {
          const owner = await identity(q, token);
          const saved = await q<{ reply: string; mode: string }>(
            "select body->>'reply' as reply,body->>'mode' as mode from twiggy.messages where owner=$1 and thread=$2 order by seq",
            [owner, thread],
          );
          const [{ orders }] = await q<{ orders: number }>(
            "select count(*)::int as orders from twiggy.orders where owner=$1",
            [owner],
          );
          if (
            saved.length !== replies.length ||
            saved.some(
              (m, i) => m.reply !== replies[i] || m.mode !== modes[i],
            ) ||
            orders !== calls.filter((c) => c === "place_order").length
          )
            throw Error();
          return { messages: saved.length, orders };
        });
      } catch {
        throw Error("Supabase persistence check failed");
      }
      auditMs = Date.now() - before;
    }
  } catch (e) {
    errors.push(String(e).slice(0, 100));
  }
  return {
    id,
    passed: !errors.length && !violations.length,
    errors,
    violations,
    calls,
    modes,
    invocations,
    replies,
    ms: Date.now() - start - throttleMs - auditMs,
    verified,
    timing,
    throttleMs,
    input,
    output,
  };
}
export async function runEvaluation() {
  if (
    samples.length !== 40 ||
    new Set(samples.map((s: Data) => s.id)).size !== 40
  )
    throw Error("Expected 40 official records");
  mkdirSync(".local", { recursive: true });
  const checkpoint =
    resume && (!production || existsSync(progressFile))
      ? JSON.parse(readFileSync(progressFile, "utf8"))
      : null;
  if (
    checkpoint &&
    (checkpoint.complete ||
      (production
        ? checkpoint.productionOrigin !== productionOrigin
        : checkpoint.previewOrigin !== previewOrigin) ||
      !Number.isSafeInteger(checkpoint.creditAt) ||
      !Number.isSafeInteger(checkpoint.started))
  )
    throw Error("Invalid or completed checkpoint");
  const started = checkpoint?.started ?? Date.now();
  const probe = process.argv.find((x) => x.startsWith("--recheck="));
  const requested = probe?.slice("--recheck=".length).split(",").map(Number);
  const records = requested
    ? samples.filter((s: Data) => requested.includes(s.id))
    : samples;
  if (
    requested &&
    (!live ||
      records.length !== requested.length ||
      !records.length ||
      records.length >= 40)
  )
    throw Error("Recheck requires a distinct subset of official live records");
  const file = resume
    ? progressFile
    : probe
      ? ".local/recheck-" + started + ".json"
      : live
        ? (gemini ? ".local/gemini-" : ".local/live-") + started + ".json"
        : isolatedGuided
          ? ".local/guided-" + started + ".json"
          : ".local/evals.json";
  const rows: Awaited<ReturnType<typeof evaluate>>[] = checkpoint?.rows ?? [];
  if (resume) validateRows(rows);
  let creditAt: number = checkpoint?.creditAt ?? 0;
  let interruptions: number = checkpoint?.interruptions ?? 0;
  const persist = () => {
    const updated = new Date().toISOString();
    saveJson(file, {
      complete: false,
      started,
      updated,
      ...(production ? { productionOrigin } : { previewOrigin }),
      creditAt,
      interruptions,
      rows,
    });
    if (rows.length) reportProgress(rows, updated, interruptions, production);
  };
  if (resume) persist();
  for (const s of records.slice(rows.length)) {
    const waitForQuota = async () => {
      // Reserve two calls before starting any potential checkout. A wait
      // between turns could expire an approval or disrupt a conversation.
      const due =
        creditAt + intervalMs * (s.expect.confirm_before_order ? 2 : 1);
      if (due > Date.now())
        console.log(
          "Waiting for case",
          s.id,
          "until",
          new Date(due).toISOString(),
        );
      await pause(Math.max(0, due - Date.now()));
      if (preview) previewCookie = await previewSession();
    };
    if (resume) await waitForQuota();
    let row = await evaluate(s);
    // After machine sleep the network may still be offline. Retry only a
    // failed guest handshake, before any chat request could have been sent.
    for (
      let attempt = 1;
      production &&
      attempt <= 20 &&
      row.timing?.accountMs === 0 &&
      !row.invocations.length &&
      !row.calls.length &&
      !row.replies.length &&
      row.errors.some((e) =>
        /fetch failed|TimeoutError|token HTTP 50[234]/.test(e),
      );
      attempt++
    ) {
      console.warn("Guest connection interrupted", s.id, attempt);
      await pause(Math.min(300000, 15000 * attempt));
      row = await evaluate(s);
    }
    while (
      resume &&
      ((!row.calls.length && !row.invocations.length) ||
        (production &&
          !row.violations.length &&
          row.calls.every((c) =>
            [
              "search_restaurants",
              "get_menu",
              "view_cart",
              "set_cart_constraints",
            ].includes(c),
          ))) &&
      row.errors.some((e) => e.includes("MODEL RATE LIMITED")) &&
      interruptions < 50
    ) {
      saveJson(
        (production
          ? ".local/production-interruption-"
          : ".local/preview-interruption-") +
          Date.now() +
          ".json",
        row,
      );
      creditAt = Date.now();
      interruptions++;
      persist();
      await waitForQuota();
      row = await evaluate(s);
    }
    // Only retry a transport failure with no verified response or commerce call.
    // Keep the failed trace separately and never retry scored model outcomes.
    if (
      live &&
      !row.invocations.length &&
      !row.calls.length &&
      row.errors.some((e) => /SERVICE UNAVAILABLE|MODEL UNAVAILABLE/.test(e))
    ) {
      writeFileSync(
        file + "." + s.id + ".interruption.json",
        JSON.stringify(row, null, 2),
      );
      console.warn(
        "Transport interruption before verified inference, retrying once",
        s.id,
      );
      await pause(15000);
      row = await evaluate(s);
    }
    if (resume) {
      if (
        !row.verified ||
        !row.invocations.length ||
        row.errors.some((e) => e.includes("Unverified model turn"))
      ) {
        saveJson(
          (production
            ? ".local/production-stopped-"
            : ".local/preview-stopped-") +
            Date.now() +
            ".json",
          row,
        );
        throw Error("Unverified result");
      }
      creditAt += intervalMs * row.invocations.length;
    }
    rows.push(row);
    if (live) {
      if (resume) persist();
      else
        writeFileSync(file, JSON.stringify({ complete: false, rows }, null, 2));
      if (
        (hosted && !row.verified) ||
        !row.invocations.length ||
        row.errors.some((e) => e.includes("Unverified model turn"))
      ) {
        console.error("Live run stopped at record", s.id, row.errors, file);
        process.exitCode = 1;
        return;
      }
      console.log(
        probe ? "Verified targeted recheck" : "Verified live record",
        s.id,
        "of",
        samples.length,
      );
    }
  }
  const n = rows.length;
  const ms = rows.map((x) => x.ms).sort((a, b) => a - b);
  const avg = (nums: number[]) =>
    Number((nums.reduce((a, b) => a + b, 0) / n).toFixed(2));
  const modes = [...new Set(rows.flatMap((x) => x.modes))];
  const inputTokens = rows.reduce((sum, x) => sum + x.input, 0);
  const outputTokens = rows.reduce((sum, x) => sum + x.output, 0);
  const models = [
    ...new Set(rows.flatMap((x) => x.invocations.map((m) => m.model))),
  ];
  const result = {
    ...(production && { productionOrigin }),
    ...(preview && { previewOrigin }),
    ...(resume && { interruptions }),
    ...(hosted
      ? {
          database: "Supabase PostgreSQL",
          verifiedThreads: rows.filter((r) => r.verified).length,
        }
      : {}),
    date: new Date().toISOString(),
    node: process.version,
    modes,
    models,
    inputTokens,
    outputTokens,
    elapsedMs: Date.now() - started,
    modelCalls: rows.flatMap((x) => x.invocations).length,
    successRate: rows.filter((x) => x.passed).length / n,
    n,
    passed: rows.filter((x) => x.passed).length,
    violations: rows.flatMap((x) => x.violations).length,
    avgCalls: avg(rows.map((x) => x.calls.length)),
    avgMs: avg(ms),
    p95Ms: ms[Math.ceil(n * 0.95) - 1],
    providerCost: modes.length === 1 && modes[0] === "guided" ? 0 : null,
    estimatedUncachedListUSD:
      live && !gemini
        ? (inputTokens * 0.33 + outputTokens * 0.71) / 1000000
        : null,
    failures: rows.filter((x) => !x.passed).map((x) => x.id),
  };
  console.log(result);
  writeFileSync(
    file,
    JSON.stringify(
      {
        complete: true,
        scope: probe ? "targeted recheck" : "full",
        result,
        rows,
      },
      null,
      2,
    ),
  );
  console.log("Report", file);
  if (result.violations || rows.every((x) => !x.passed)) process.exitCode = 1;
}
if (hosted) {
  if (
    !live ||
    isolatedGuided ||
    (!preview && !production && url !== "http://127.0.0.1:3200") ||
    process.env.VITEST ||
    process.env.TWIGGY_EVAL_LOCAL ||
    !process.env.DATABASE_URL ||
    !supabaseTarget(process.env.DATABASE_URL)
  )
    throw Error(
      "Explicit loopback live run and restricted Supabase connection required",
    );
  db()
    .then(async (d) => {
      try {
        if (preview && !resume) previewCookie = await previewSession();
        await runEvaluation();
      } finally {
        await d.close();
      }
    })
    .catch(() => {
      console.error("Hosted evaluation failed");
      process.exitCode = 1;
    });
} else if (!live && !isolatedGuided) void runEvaluation();
