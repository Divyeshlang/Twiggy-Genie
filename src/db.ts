import { readFileSync, mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { supabaseTarget, secureOptions } from "./supabase";
import { z } from "zod";
export const cities = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Chennai",
  "Pune",
] as const;
const rating = z.number().min(0).max(5);
export const restaurant = z.object({
  id: z.string().regex(/^R\d{3}$/),
  name: z.string(),
  city: z.enum(cities),
  cuisine: z.string(),
  description: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating,
  open_hours: z.string(),
  is_open: z.boolean(),
  price_band: z.int().min(1).max(4),
});
export const dish = z.object({
  id: z.string().regex(/^D\d{4}$/),
  restaurant_id: z.string(),
  name: z.string(),
  veg_type: z.enum(["veg", "egg", "nonveg"]),
  jain_friendly: z.boolean(),
  spice_level: z.int().min(0).max(5),
  allergens: z.array(z.string()),
  price: z.int().positive(),
  prep_minutes: z.int().positive(),
  rating,
});
export type Dish = z.infer<typeof dish>;
export type Restaurant = z.infer<typeof restaurant>;
export type Query = <T = Record<string, unknown>>(
  s: string,
  p?: any[],
) => Promise<T[]>;
export function catalogue() {
  const load = (name: string) =>
    JSON.parse(readFileSync("data/twiggy_genie_v1/" + name + ".json", "utf8"));
  const rs = restaurant.array().length(120).parse(load("restaurants")),
    ds = dish.array().length(3000).parse(load("dishes"));
  for (const [i, r] of rs.entries())
    if (
      r.id !== "R" + String(i + 1).padStart(3, "0") ||
      ds.filter((d) => d.restaurant_id === r.id).length !== 25
    )
      throw Error("Restaurant integrity");
  for (const [i, d] of ds.entries())
    if (d.id !== "D" + String(i + 1).padStart(4, "0"))
      throw Error("Dish integrity");
  return { rs, ds };
}
export async function bootstrap(q: Query) {
  // Query parameters are already JSON strings. Bind as text so postgres.js
  // does not JSON-encode the serialized payload a second time.
  for (const sql of readFileSync("db/001.sql", "utf8").split(";"))
    if (sql.trim()) await q(sql);
  if (!(await q("select id from twiggy.restaurants limit 1")).length) {
    const { rs, ds } = catalogue();
    await q(
      "insert into twiggy.restaurants select v->>'id',v from jsonb_array_elements($1::text::jsonb) v",
      [JSON.stringify(rs)],
    );
    await q(
      "insert into twiggy.dishes select v->>'id',v->>'restaurant_id',v from jsonb_array_elements($1::text::jsonb) v",
      [JSON.stringify(ds)],
    );
  }
}
async function connect() {
  const isolated = process.env.TWIGGY_EVAL_LOCAL === "1";
  const url =
    process.env.VITEST || isolated ? undefined : process.env.DATABASE_URL;
  const hosted = url && supabaseTarget(url);
  if (process.env.TWIGGY_HOSTED === "1" && !hosted)
    throw Error("HOSTED_SUPABASE_REQUIRED");
  if (!url) mkdirSync(".local", { recursive: true });
  const pg = url
    ? postgres(url, hosted ? secureOptions(hosted) : { prepare: false, max: 4 })
    : null;
  const lite = pg
    ? null
    : new PGlite(
        process.env.VITEST || isolated ? undefined : ".local/postgres",
      );
  async function tx<T>(fn: (q: Query) => Promise<T>): Promise<T> {
    if (pg)
      return (await pg.begin(async (t) =>
        fn(((s: string, p: any[] = []) => t.unsafe(s, p)) as Query),
      )) as T;
    return lite!.transaction(async (t) =>
      fn(async <R>(s: string, p: any[] = []) => (await t.query<R>(s, p)).rows),
    );
  }
  const close = () => (pg ? pg.end() : lite!.close());
  const data = await tx(async (q) => {
    // Serialize schema creation and seeding across simultaneous PostgreSQL cold starts.
    if (!hosted) {
      if (pg)
        await q("select pg_advisory_xact_lock(hashtext('twiggy.bootstrap'))");
      await bootstrap(q);
    } else {
      const [role] = await q<{ ok: boolean }>(
        "select current_user = 'twiggy_app' as ok",
      );
      if (!role.ok) throw Error("APP_ROLE_REQUIRED");
    }
    const loaded = {
      rs: (
        await q<{ info: Restaurant }>(
          "select info from twiggy.restaurants order by id",
        )
      ).map((r) => r.info),
      ds: (
        await q<{ info: Dish }>("select info from twiggy.dishes order by id")
      ).map((d) => d.info),
    };
    if (loaded.rs.length !== 120 || loaded.ds.length !== 3000)
      throw Error("Incomplete Twiggy catalogue");
    return loaded;
  }).catch(async (error) => {
    await close();
    throw error;
  });
  // A single statement already gets a consistent PostgreSQL snapshot. Keep
  // multi-statement writes in tx so their row locks span validation and save.
  const query: Query = pg
    ? (((sql: string, params: any[] = []) => pg.unsafe(sql, params)) as Query)
    : async <T>(sql: string, params: any[] = []) =>
        (await lite!.query<T>(sql, params)).rows;
  return { ...data, tx, query, close };
}
const g = globalThis as typeof globalThis & {
  twiggy?: ReturnType<typeof connect>;
};
export const db = () =>
  (g.twiggy ??= connect().catch((error) => {
    delete g.twiggy;
    throw error;
  }));
