import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { fresh, issue, identity } from "../src/auth";
import type { Query } from "../src/db";
export async function checkRole(d: {
  tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
}) {
  const id = randomUUID(),
    rollback = new Error("ROLLBACK_TEST");
  const [policy] = await d.tx((q) =>
    q<{ ok: boolean }>(
      [
        "select current_user='twiggy_app'",
        "and not has_schema_privilege(current_user,'twiggy','CREATE')",
        "and not has_schema_privilege('anon','twiggy','USAGE')",
        "and not has_schema_privilege('authenticated','twiggy','USAGE')",
        "and not has_table_privilege(current_user,'twiggy.dishes','UPDATE')",
        "and not has_table_privilege(current_user,'twiggy.restaurants','INSERT') as ok",
      ].join(" "),
    ),
  );
  assert.equal(policy.ok, true);
  await assert.rejects(
    d.tx(async (q) => {
      const profile = {
        city: "Bengaluru",
        diet: "veg",
        allergens: [],
        budget: 500,
      };
      await q(
        "insert into twiggy.accounts(id,profile,cart) values ($1,$2::text::jsonb,$3::text::jsonb)",
        [id, JSON.stringify(profile), JSON.stringify(fresh())],
      );
      const token = await issue(q, id);
      assert.equal(await identity(q, token), id);
      await q("update twiggy.accounts set cart=$2::text::jsonb where id=$1", [
        id,
        JSON.stringify({ ...fresh(), version: 1 }),
      ]);
      await q(
        "insert into twiggy.messages(owner,thread,body) values ($1,$2,$3::text::jsonb)",
        [id, randomUUID(), "{}"],
      );
      await q(
        "insert into twiggy.orders(id,owner,confirmation,snapshot,placed) values ($1,$2,$3,$4::text::jsonb,$5)",
        [randomUUID(), id, randomUUID(), "{}", Date.now()],
      );
      await q("delete from twiggy.tokens where owner=$1", [id]);
      throw rollback;
    }),
    (e) => e === rollback,
  );
  assert.equal(
    (await d.tx((q) => q("select id from twiggy.accounts where id=$1", [id])))
      .length,
    0,
  );
}
