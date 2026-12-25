import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  mkdirSync,
  unlinkSync,
} from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import postgres from "postgres";
import { bootstrap, type Query } from "../src/db";
import { secureOptions, supabaseTarget } from "../src/supabase";
import { provision } from "./provision";

const pending = ".local/supabase.pending";
const env = ".env.local";
let stage = "local checks";
async function hidden(label: string) {
  if (!process.stdin.isTTY) throw Error("TERMINAL_REQUIRED");
  const rl = createInterface({
    input: process.stdin,
    terminal: true,
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
    }),
  });
  rl.on("SIGINT", () => process.exit(1));
  process.stdout.write(label + " (input hidden, press Enter): ");
  try {
    return await rl.question("");
  } finally {
    rl.close();
    process.stdout.write("\n");
  }
}
async function setup() {
  for (const path of [env, pending])
    execFileSync("git", ["check-ignore", "-q", path], { stdio: "ignore" });
  if (
    process.env.DATABASE_URL ||
    (existsSync(env) &&
      /^\s*(?:export\s+)?DATABASE_URL\s*=/m.test(readFileSync(env, "utf8")))
  )
    throw Error("DATABASE_ALREADY_CONFIGURED");
  mkdirSync(".local", { recursive: true });
  if (!existsSync(pending)) {
    stage = "session pooler URI";
    const raw = (
      await hidden("Paste the Session pooler URI with its password placeholder")
    ).trim();
    const target = supabaseTarget(raw, true)!;
    const adminPassword = await hidden("Enter the Supabase database password");
    if (!adminPassword) throw Error("EMPTY_PASSWORD");
    const rolePassword = randomBytes(36).toString("base64url");
    const app = new URL(target);
    app.username = target.username.replace(/^postgres\./, "twiggy_app.");
    app.password = rolePassword;
    stage = "verified TLS and admin login";
    const admin = postgres({
      host: target.hostname,
      port: 5432,
      database: "postgres",
      username: target.username,
      password: adminPassword,
      ...secureOptions(target),
      max: 1,
    });
    try {
      await admin.begin(async (tx) => {
        await tx.unsafe(
          "select pg_advisory_xact_lock(hashtext('twiggy.bootstrap'))",
        );
        stage = "dedicated schema and role checks";
        const q = ((sql: string, params: any[] = []) =>
          tx.unsafe(sql, params)) as Query;
        await provision(q, rolePassword, bootstrap);
        stage = "save pending app credential";
        writeFileSync(pending, app.href, { flag: "wx", mode: 0o600 });
      });
    } finally {
      await admin.end({ timeout: 3 });
    }
  }
  // A retry after a pooler delay must not repeat provisioning or lose the new role.
  stage =
    "restricted app login (retry db:setup if the pooler is still refreshing)";
  const raw = readFileSync(pending, "utf8");
  const target = supabaseTarget(raw);
  if (!target || target.href !== raw) throw Error("INVALID_PENDING_TARGET");
  const app = postgres(raw, { ...secureOptions(target), max: 1 });
  try {
    const [row] = await app.unsafe(
      "select current_user='twiggy_app' as ok, (select count(*) from twiggy.restaurants)::int as r, (select count(*) from twiggy.dishes)::int as d",
    );
    if (!row.ok || row.r !== 120 || row.d !== 3000)
      throw Error("INVALID_BOOTSTRAP");
  } finally {
    await app.end({ timeout: 3 });
  }
  stage = "local app configuration";
  appendFileSync(env, "\nDATABASE_URL=" + raw + "\n", { mode: 0o600 });
  unlinkSync(pending);
  console.log(
    "Connected with verified TLS. Saved the restricted app login locally. Run pnpm db:verify.",
  );
}
setup()
  .then(() => {
    writeFileSync(
      ".local/supabase-status.json",
      JSON.stringify({ configured: true }),
    );
  })
  .catch((e) => {
    const code = String(e?.code ?? e?.message);
    const safeCode =
      /^(?:[0-9A-Z]{5}|E[A-Z_]+|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN|TWIGGY_ALREADY_EXISTS|DATABASE_ALREADY_CONFIGURED|INVALID_BOOTSTRAP)$/.test(
        code,
      )
        ? code
        : "CHECK_CONFIGURATION";
    console.error(
      "Setup stopped at " +
        stage +
        " (" +
        safeCode +
        "). Do not share credentials.",
    );
    if (existsSync(".local"))
      writeFileSync(
        ".local/supabase-status.json",
        JSON.stringify({ configured: false, stage, code: safeCode }),
      );
    process.exitCode = 1;
  });
