import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { randomBytes } from "node:crypto";
import { bootstrap, type Query } from "../src/db";
import { provision } from "../db/provision";
import { checkRole } from "../db/check-role";
import { secureOptions, supabaseTarget } from "../src/supabase";
const uri = new URL(
  "postgresql://aws-0-example.pooler.supabase.com:5432/postgres",
);
uri.username = "postgres.abcdefghijklmnopqrst";
uri.password = "[YOUR-PASSWORD]";
it("validates session mode and binds TLS to the named pooler", () => {
  const valid = supabaseTarget(uri.href, true)!;
  expect(secureOptions(valid).ssl).toMatchObject({
    rejectUnauthorized: true,
    servername: uri.hostname,
  });
  expect(() => supabaseTarget(uri.href)).toThrow();
  for (const bad of [
    uri.href + "?sslmode=disable",
    uri.href.replace("5432", "6543"),
    uri.href.replace(".com:", ".com.invalid:"),
    "invalid",
  ])
    expect(() => supabaseTarget(bad, true)).toThrow();
});
it("provisions once, restricts the runtime role and blocks API roles", async () => {
  const pg = new PGlite();
  try {
    await pg.exec("create role anon; create role authenticated;");
    const setup = () =>
      pg.transaction(async (tx) => {
        const q: Query = async <R>(s: string, args: any[] = []) =>
          (await tx.query<R>(s, args)).rows;
        await provision(q, randomBytes(36).toString("base64url"), bootstrap);
      });
    await setup();
    await expect(setup()).rejects.toThrow("TWIGGY_ALREADY_EXISTS");
    await pg.exec("set role twiggy_app");
    await checkRole({
      tx: (fn) =>
        pg.transaction((tx) =>
          fn(
            async <R>(s: string, args: any[] = []) =>
              (await tx.query<R>(s, args)).rows,
          ),
        ),
    });
    const data = await pg.query(
      "select count(*)::int as count from twiggy.dishes",
    );
    expect(data.rows[0]).toEqual({ count: 3000 });
    await expect(
      pg.query("delete from twiggy.dishes where false"),
    ).rejects.toThrow(/permission denied/);
    await expect(pg.exec("create table twiggy.bad(i int)")).rejects.toThrow(
      /permission denied/,
    );
    await pg.query("select * from twiggy.accounts limit 1");
    for (const role of ["anon", "authenticated"]) {
      await pg.exec("reset role; set role " + role);
      await expect(
        pg.query("select * from twiggy.accounts limit 1"),
      ).rejects.toThrow(/permission denied/);
    }
  } finally {
    await pg.close();
  }
}, 30000);
