import { checkRole } from "./check-role";
import { mkdirSync, writeFileSync } from "node:fs";
import { db } from "../src/db";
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
    await checkRole(d);
    const report = {
      completed: new Date().toISOString(),
      provider: "Supabase PostgreSQL",
      connection: "session pooler",
      tlsPeerVerified: true,
      restaurants: d.rs.length,
      dishes: d.ds.length,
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
