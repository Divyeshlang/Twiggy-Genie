import { checkRole } from "./check-role";
import { mkdirSync, writeFileSync } from "node:fs";
import { db, catalogue } from "../src/db";
import assert from "node:assert/strict";
import { supabaseTarget } from "../src/supabase";

async function verify() {
  if (
    !process.env.DATABASE_URL ||
    !supabaseTarget(process.env.DATABASE_URL) ||
    process.env.VITEST ||
    process.env.TWIGGY_EVAL_LOCAL
  )
    throw Error("SUPABASE_NOT_CONFIGURED");
  const d = await db();
  try {
    const expected = catalogue();
    assert.deepEqual(d.rs, expected.rs);
    assert.deepEqual(d.ds, expected.ds);
    const tables = await d.tx((q) =>
      q<{ name: string }>(
        "select table_name as name from information_schema.tables where table_schema='twiggy' and table_type='BASE TABLE' order by table_name",
      ),
    );
    assert.deepEqual(
      tables.map((t) => t.name),
      ["accounts", "dishes", "messages", "orders", "restaurants", "tokens"],
    );
    await checkRole(d);
    const report = {
      completed: new Date().toISOString(),
      provider: "Supabase PostgreSQL",
      connection: "session pooler",
      tlsPeerVerified: true,
      restaurants: d.rs.length,
      dishes: d.ds.length,
      catalogueMatches: true,
      tables: tables.map((t) => t.name),
      restrictedRole: true,
      apiRolesExcluded: true,
      syntheticWritesRolledBack: true,
    };
    mkdirSync(".local", { recursive: true });
    writeFileSync(
      ".local/supabase-verified.json",
      JSON.stringify(report, null, 2) + "\n",
    );
    console.log(report);
  } finally {
    await d.close();
  }
}
verify().catch((e) => {
  const code = String(e?.code ?? e?.message);
  console.error(
    "Database verification failed",
    /^(?:[0-9A-Z]{5}|SUPABASE_NOT_CONFIGURED|APP_ROLE_REQUIRED|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ERR_ASSERTION)$/.test(
      code,
    )
      ? code
      : "CHECK_CONNECTION_OR_GRANTS",
  );
  process.exitCode = 1;
});
