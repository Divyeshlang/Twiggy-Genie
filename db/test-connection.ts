import { writeFileSync, mkdirSync } from "node:fs";
import postgres from "postgres";
import { hiddenLine } from "./hidden";
import { parseSetupUri, secureOptions } from "../src/supabase";

const file = ".local/supabase-connection.json";
function record(status: string, details: Record<string, unknown> = {}) {
  writeFileSync(
    file,
    JSON.stringify(
      { time: new Date().toISOString(), status, ...details },
      null,
      2,
    ) + "\n",
  );
}
async function test() {
  mkdirSync(".local", { recursive: true });
  const target = parseSetupUri(process.env.TWIGGY_POOLER_TEMPLATE ?? "");
  delete process.env.TWIGGY_POOLER_TEMPLATE;
  if (!process.stdin.isTTY || process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0")
    throw Error("UNSAFE_ENVIRONMENT");
  console.log(
    "Twiggy Genie | Supabase read-only connection test | Session pooler 5432",
  );
  console.log(
    "URI prefilled. No changes will be made. Enter only the database password.",
  );
  record("waiting");
  const password = await hiddenLine(
    process.stdin,
    process.stdout,
    "Database password",
  );
  if (!password) throw Error("EMPTY_PASSWORD");
  record("connecting");
  const sql = postgres({
    host: target.hostname,
    port: 5432,
    database: "postgres",
    username: target.username,
    password,
    ...secureOptions(target),
    max: 1,
    fetch_types: false,
  });
  try {
    const result = await sql.begin("read only", async (tx) => {
      const [row] = await tx.unsafe(
        "select 1 as ping, current_setting('transaction_read_only') as readonly, current_database()='postgres' as expected_db",
      );
      return row;
    });
    if (
      Number(result.ping) !== 1 ||
      result.readonly !== "on" ||
      ![true, "t"].includes(result.expected_db)
    )
      throw Error("CHECK_FAILED");
    record("passed", {
      provider: "Supabase PostgreSQL",
      mode: "session pooler",
      port: 5432,
      tlsPeerVerified: true,
      authenticated: true,
      readOnly: true,
      selectOne: true,
    });
    console.log("Connection verified. The read-only query passed.");
  } finally {
    await sql.end({ timeout: 3 });
  }
}
test()
  .catch((error) => {
    const code = String(error?.code ?? error?.message);
    const reason =
      /^(?:28P01|28000|3D000|53300|ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|CONNECT_TIMEOUT|UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT_LOCALLY|SELF_SIGNED_CERT_IN_CHAIN|ERR_TLS_CERT_ALTNAME_INVALID|CERT_HAS_EXPIRED|EMPTY_PASSWORD|ABORT_ERR|CHECK_FAILED|UNSAFE_ENVIRONMENT)$/.test(
        code,
      )
        ? code
        : "CONNECTION_FAILED";
    record("failed", { reason });
    console.error("Connection test stopped. " + reason);
    process.exitCode = 1;
  })
  .finally(() => setTimeout(() => process.exit(process.exitCode ?? 0), 6000));
