import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { db, cities, type Query } from "./db";
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function check(value: unknown, msg: string): asserts value {
  if (!value) throw Error(msg);
}
export const diet = z.enum(["veg", "jain", "eggetarian", "nonveg"]);
const aliases: Record<string, string> = {
  peanuts: "peanut",
  groundnut: "peanut",
  groundnuts: "peanut",
  milk: "dairy",
  eggs: "egg",
  tree_nuts: "tree_nut",
  soya: "soy",
  wheat: "gluten",
  prawn: "shellfish",
  prawns: "shellfish",
  cashew: "tree_nut",
  almond: "tree_nut",
};
export const allergies = z
  .array(z.string().trim().min(1).max(50))
  .max(30)
  .transform((a) => [
    ...new Set(
      a.flatMap((x) => {
        const k = x.toLowerCase().replace(/[ -]/g, "_");
        return ["nut", "nuts"].includes(k)
          ? ["peanut", "tree_nut"]
          : [Object.hasOwn(aliases, k) ? aliases[k] : k];
      }),
    ),
  ]);
export const money = z
  .number()
  .positive()
  .max(1e7)
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6);
export const profile = z
  .object({ diet, allergens: allergies, city: z.enum(cities), budget: money })
  .strict();
export const settings = profile.extend({
  address: z.string().trim().min(1).max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Profile = z.infer<typeof profile> &
  Partial<Pick<z.infer<typeof settings>, "lat" | "lng" | "address">>;
export const login = z.object({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(10).max(128),
});
const derive = async (password: string, salt: string) =>
  (await promisify(scrypt)(password, salt, 64)) as Buffer;
export const fresh = () => ({ version: 0, items: {}, limits: {} });
const newToken = (web: boolean) =>
  (web ? "web_" : "mcp_") + randomBytes(32).toString("base64url");
export async function issue(q: Query, id: string, days = 1, web = false) {
  const token = newToken(web);
  await q(
    "insert into twiggy.tokens values ($1,$2,now()+$3::int*interval '1 day')",
    [hash(token), id, days],
  );
  return token;
}
export async function account(
  p: Profile | null,
  credentials?: z.infer<typeof login>,
  web = false,
) {
  const id = randomUUID(),
    d = await db();
  if (credentials && !p) {
    const [user] = await d.query<{ id: string; password: string }>(
      "select id,password from twiggy.accounts where email=$1",
      [credentials.email],
    );
    const key = await derive(credentials.password, user?.id || id);
    check(
      user && timingSafeEqual(key, Buffer.from(user.password, "hex")),
      "AUTH_REQUIRED",
    );
    return issue(d.query, user.id, 7, true);
  }
  check(p, "PROFILE_REQUIRED");
  const key = credentials
    ? (await derive(credentials.password, id)).toString("hex")
    : null;
  // The token insert consumes only a newly inserted account. Either both
  // writes succeed or PostgreSQL rolls back the entire statement.
  const token = newToken(web || !!credentials);
  const result = await d.query(
    `with created as (
        insert into twiggy.accounts(id,email,password,profile,cart)
        values($1,$2,$3,$4::text::jsonb,$5::text::jsonb)
        on conflict do nothing returning id
      )
      insert into twiggy.tokens(digest,owner,expires)
      select $6,id,now()+$7::int*interval '1 day' from created returning owner`,
    [
      id,
      credentials?.email ?? null,
      key,
      JSON.stringify(p),
      JSON.stringify(fresh()),
      hash(token),
      credentials ? 7 : 1,
    ],
  );
  check(result.length, "ACCOUNT_UNAVAILABLE");
  return token;
}
export async function identity(q: Query, token: string) {
  const [row] = await q<{ owner: string }>(
    "select owner from twiggy.tokens where digest=$1 and expires>now()",
    [hash(token)],
  );
  check(row, "AUTH_REQUIRED");
  return row.owner;
}
