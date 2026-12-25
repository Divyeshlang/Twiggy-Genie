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
import { hiddenLine } from "./hidden";
import postgres from "postgres";
import { bootstrap, type Query } from "../src/db";
import { parseSetupUri, secureOptions, supabaseTarget } from "../src/supabase";
import { provision } from "./provision";

const pending = ".local/supabase.pending";
const env = ".env.local";
let stage = "local checks";
async function hidden(label: string) {
  if (!process.stdin.isTTY) throw Error("TERMINAL_REQUIRED");
  return hiddenLine(process.stdin, process.stdout, label);
}
async function promptTarget() {
  const messages: Record<string, string> = {
    EMPTY_PASTE: "No text received. Try Ctrl+Shift+V or right-click to paste.",
    INVALID_DATABASE_URL:
      "Copy the complete single-line URI starting with postgresql://.",
    INVALID_POOLER_HOST:
      "Choose Session pooler with a hostname ending in .pooler.supabase.com.",
    INVALID_POOLER_PORT: "Choose Session pooler on port 5432.",
    INVALID_POOLER_USER:
      "Copy the full postgres.<project reference> username from Connect.",
    INVALID_DATABASE_PATH:
      "Check the part after port 5432. Use /postgres with no extra text. Copy just the URI.",
    UNSUPPORTED_FRAGMENT:
      "The paste contains a # fragment. Copy just the URI with the placeholder.",
    UNSUPPORTED_OPTIONS:
      "Copy the plain URI without extra connection parameters.",
    MISSING_PLACEHOLDER:
      "Leave [YOUR-DATABASE-PASSWORD] in the URI. Do not enter a real password here.",
  };
  while (true) {
    const input = await hidden(
      "Paste the Session pooler URI with [YOUR-DATABASE-PASSWORD]",
    );
    try {
      return parseSetupUri(input);
    } catch (error) {
      const key = error instanceof Error ? error.message : "";
      console.error(messages[key] ?? "Check the URI format.");
    }
  }
}
async function setup() {
  if (process.argv.includes("--check-uri")) {
    console.log(
      "Twiggy Genie | Local URI validation only. No database or file changes. Ctrl+C to exit.",
    );
    await promptTarget();
    console.log(
      "URI accepted. No password needed. No connection made. This window will close automatically.",
    );
    // Windows console input can keep the validation-only process alive.
    setTimeout(() => process.exit(0), 8000);
    return;
  }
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
    const target = process.env.TWIGGY_POOLER_TEMPLATE
      ? parseSetupUri(process.env.TWIGGY_POOLER_TEMPLATE)
      : await promptTarget();
    delete process.env.TWIGGY_POOLER_TEMPLATE;
    console.log(
      "Twiggy Genie | Private Supabase setup | Create schema, app role and seed catalogue",
    );
    writeFileSync(
      ".local/supabase-status.json",
      JSON.stringify({ configured: false, stage: "awaiting password" }),
    );
    const adminPassword = await hidden("Enter the Supabase database password");
    if (!adminPassword) throw Error("EMPTY_PASSWORD");
    writeFileSync(
      ".local/supabase-status.json",
      JSON.stringify({ configured: false, stage: "provisioning" }),
    );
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
        await provision(q, rolePassword, async (query) => {
          stage = "catalogue and table creation";
          await bootstrap(query);
          stage = "runtime grants and restricted login";
        });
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
  const ca =
    process.env.SUPABASE_CA_FILE === ".local/supabase-root-2021.crt" &&
    !(
      existsSync(env) &&
      /^\s*SUPABASE_CA_FILE\s*=/m.test(readFileSync(env, "utf8"))
    )
      ? "SUPABASE_CA_FILE=.local/supabase-root-2021.crt\n"
      : "";
  appendFileSync(env, "\n" + ca + "DATABASE_URL=" + raw + "\n", {
    mode: 0o600,
  });
  unlinkSync(pending);
  console.log(
    "Connected with verified TLS. Saved the restricted app login locally. Run npm.cmd run db:verify.",
  );
}
setup()
  .then(() => {
    if (process.argv.includes("--check-uri")) return;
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
    if (!process.argv.includes("--check-uri") && existsSync(".local"))
      writeFileSync(
        ".local/supabase-status.json",
        JSON.stringify({ configured: false, stage, code: safeCode }),
      );
    process.exitCode = 1;
  });
