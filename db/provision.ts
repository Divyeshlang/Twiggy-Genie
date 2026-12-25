import { readFileSync } from "node:fs";
import type { Query } from "../src/db";

// Caller owns the transaction. Existing objects are never adopted or reset.
export async function provision(
  q: Query,
  password: string,
  seed: (query: Query) => Promise<void>,
) {
  const [existing] = await q<{ busy: boolean }>(
    "select to_regnamespace('twiggy') is not null or exists (select from pg_roles where rolname='twiggy_app') as busy",
  );
  if (existing.busy) throw Error("TWIGGY_ALREADY_EXISTS");
  await q("create role twiggy_app nologin noinherit");
  await seed(q);
  for (const sql of readFileSync("db/runtime.sql", "utf8").split(";"))
    if (sql.trim()) await q(sql);
  // Bind the password separately from SQL text and quote it on the server.
  await q("select set_config('twiggy.new_password',$1,true)", [password]);
  await q(
    "do $$ begin execute format('alter role twiggy_app login password %L', current_setting('twiggy.new_password')); end $$",
  );
}
