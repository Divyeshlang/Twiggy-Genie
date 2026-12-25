import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { randomBytes } from "node:crypto";
import { PassThrough } from "node:stream";
import { hiddenLine } from "../db/hidden";
import { bootstrap, type Query } from "../src/db";
import { provision } from "../db/provision";
import { checkRole } from "../db/check-role";
import { secureOptions, supabaseTarget } from "../src/supabase";
const uri = new URL(
  "postgresql://aws-0-example.pooler.supabase.com:5432/postgres",
);
uri.username = "postgres.abcdefghijklmnopqrst";
uri.password = "[YOUR-PASSWORD]";
const template = uri.href.replace(
  "%5BYOUR-PASSWORD%5D",
  "[YOUR-DATABASE-PASSWORD]",
);
it("accepts literal and escaped Supabase placeholders without changing runtime validation", () => {
  expect(template).toContain("[YOUR-DATABASE-PASSWORD]");
  for (const raw of [
    template,
    template.replace("[", "%5B").replace("]", "%5D"),
    'DATABASE_URL="' + template + '"',
    "\x1b[200~" + template + "\x1b[201~",
    template + "?sslmode=require",
    " \t" + template + "/ \r\n",
    template + "%20%0D%0A",
    template + "\u2060\u200e",
    template.replace(
      ":5432/postgres",
      ":5432 / postgres / ?sslmode=verify-full",
    ),
    template.replace(
      "[YOUR-DATABASE-PASSWORD]",
      " %5BYOUR-DATABASE-PASSWORD%5D ",
    ),
  ]) {
    const parsed = supabaseTarget(raw, true)!;
    expect(decodeURIComponent(parsed.password)).toBe(
      "[YOUR-DATABASE-PASSWORD]",
    );
    expect(parsed.hostname).toBe(uri.hostname);
    expect(parsed.pathname).toBe("/postgres");
    expect(parsed.search).toBe("");
    expect(() => supabaseTarget(raw)).toThrow();
  }
  expect(() => supabaseTarget("", true)).toThrow("EMPTY_PASTE");
  expect(() =>
    supabaseTarget(
      template.replace("[YOUR-DATABASE-PASSWORD]", "example"),
      true,
    ),
  ).toThrow("MISSING_PLACEHOLDER");
});
it("rejects other databases, normalized traversal, fragments and malformed escapes", () => {
  for (const path of [
    "/other",
    "/postgres/child",
    "/other/../postgres",
    "/postgres%2Fother",
    "/postgres%zz",
    "/postgres#note",
    "/postgres@other",
    "",
  ]) {
    expect(() =>
      supabaseTarget(template.replace(/\/postgres$/, path), true),
    ).toThrow();
  }
});
it("reads a hidden paste across chunks and accepts a second line without echoing either", async () => {
  const input = new PassThrough(),
    output = new PassThrough();
  let printed = "";
  output.on("data", (chunk) => {
    printed += chunk;
  });
  const first = hiddenLine(input, output, "URI");
  input.write("\x1b[200~" + template.slice(0, 42));
  input.write(template.slice(42) + "/ \x1b[201~\r\n");
  const pasted = await first;
  expect(pasted).toBe(template + "/ ");
  expect(supabaseTarget(pasted, true)?.pathname).toBe("/postgres");
  const second = hiddenLine(input, output, "Next");
  input.write("  test$#[]!  \r");
  expect(await second).toBe("  test$#[]!  ");
  expect(printed).toBe(
    "URI (hidden, press Enter): \nNext (hidden, press Enter): \n",
  );
});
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
