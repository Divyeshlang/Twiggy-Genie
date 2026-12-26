import { randomUUID } from "node:crypto";
import { db, type Dish, type Query, type Restaurant, cities } from "./db";
import { hash, check, allergies, type Profile } from "./auth";
import { specs, type Tool } from "./contracts";

const centers = [
  [12.9716, 77.5946],
  [19.076, 72.8777],
  [28.6139, 77.209],
  [17.385, 78.4867],
  [13.0827, 80.2707],
  [18.5204, 73.8567],
];
export function distance(p: Profile, r: Restaurant) {
  const [lat, lng] =
    p.lat != null && p.lng != null
      ? [p.lat, p.lng]
      : centers[cities.indexOf(p.city)];
  const rad = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((r.lat - lat) * rad) / 2) ** 2 +
            Math.cos(lat * rad) *
              Math.cos(r.lat * rad) *
              Math.sin(((r.lng - lng) * rad) / 2) ** 2,
        ),
      ),
    )
  );
}
type Limits = Partial<Pick<Profile, "budget" | "diet" | "allergens">> & {
  max_eta_minutes?: number;
};
type Cart = { items: Record<string, number>; limits: Limits; version: number };
type Preview = {
  digest: string;
  expires: number;
  fingerprint: string;
  again: boolean;
};
type State = { profile: Profile; cart: Cart; preview: Preview | null };
const permitted = {
  veg: ["veg"],
  jain: ["veg"],
  eggetarian: ["egg", "veg"],
  nonveg: ["nonveg", "veg", "egg"],
};
export function conflict(d: Dish, p: Profile, ...extra: Limits[]) {
  for (const rule of [p, ...extra]) {
    if (
      rule.diet &&
      (!permitted[rule.diet].includes(d.veg_type) ||
        (rule.diet === "jain" && !d.jain_friendly))
    )
      return "DIET_CONFLICT";
    for (const a of rule.allergens ?? []) {
      if (
        ![
          "peanut",
          "tree_nut",
          "dairy",
          "soy",
          "egg",
          "shellfish",
          "gluten",
        ].includes(a)
      )
        return "ALLERGEN_INFORMATION_INSUFFICIENT";
      if (d.allergens.includes(a) || (a === "egg" && d.veg_type === "egg"))
        return "ALLERGEN_CONFLICT";
    }
  }
}
function summary(r: Restaurant) {
  const { description, ...safe } = r;
  return safe;
}
function match(s: string, q?: string) {
  return !q || s.toLowerCase().includes(q.trim().toLowerCase());
}
export function stage(
  placed: number,
  now: number,
  eta: number,
  cancelled: boolean,
) {
  const t = (now - placed) / (eta * 60000);
  return cancelled
    ? "CANCELLED"
    : t >= 1
      ? "DELIVERED"
      : t >= 0.7
        ? "OUT_FOR_DELIVERY"
        : t >= 0.2
          ? "PREPARING"
          : t >= 0.05
            ? "ACCEPTED"
            : "PLACED";
}
async function accountState(q: Query, token: string, lock: boolean) {
  const [state] = await q<State & { id: string }>(
    "select a.id,a.profile,a.cart," +
      (lock ? "a.preview" : "null as preview") +
      " from twiggy.accounts a join twiggy.tokens t on t.owner=a.id where t.digest=$1 and t.expires>now()" +
      (lock ? " for update of a" : ""),
    [hash(token)],
  );
  check(state, "AUTH_REQUIRED");
  return state;
}

// Each stateless MCP POST gets its own authorization snapshot. Consume it
// once for a read. Mutations always reauthenticate under the account lock.
export async function authorizeRequest(token: string) {
  const initial = await accountState((await db()).query, token, false);
  let used = false;
  return (name: Tool, args: unknown) => {
    const snapshot = used ? undefined : initial;
    used = true;
    return executeTool(token, name, args, Date.now, snapshot);
  };
}

export function run(
  token: string,
  name: Tool,
  args: unknown = {},
  clock = Date.now,
) {
  return executeTool(token, name, args, clock);
}

async function executeTool(
  token: string,
  name: Tool,
  args: unknown,
  clock: () => number,
  initial?: State & { id: string },
) {
  check(Object.hasOwn(specs, name), "UNKNOWN_TOOL");
  const a = specs[name].parse(args) as Record<string, any>;
  const { rs, ds, tx, query } = await db();
  const snapshot =
    name === "view_cart" ||
    name === "search_restaurants" ||
    name === "get_menu";
  const execute: typeof tx = snapshot ? (fn) => fn(query) : tx;
  return execute(async (q) => {
    const state =
      snapshot && initial ? initial : await accountState(q, token, !snapshot);
    const { id: user, profile: p, cart: c, preview } = state,
      now = clock();
    const save = (next: Preview | null = null) =>
      q(
        "update twiggy.accounts set cart=$1::text::jsonb,preview=$2::text::jsonb where id=$3",
        [JSON.stringify(c), next ? JSON.stringify(next) : null, user],
      );
    const dish = (id: string) => {
      const d = ds.find((x) => x.id === id);
      check(d, "DISH_NOT_FOUND");
      return d;
    };
    const restaurant = (id: string) => {
      const r = rs.find((x) => x.id === id);
      check(r && r.city === p.city, "RESTAURANT_NOT_FOUND");
      return r;
    };
    const travel = (r: Restaurant) => Math.ceil((distance(p, r) * 60) / 25);
    const budget = () => Math.min(p.budget, c.limits.budget ?? Infinity);
    const present = (d: Dish, r: Restaurant, extra: Limits = {}) => {
      const eta_minutes = d.prep_minutes + travel(r);
      const reason =
        conflict(d, p, c.limits, extra) ||
        (!r.is_open
          ? "RESTAURANT_CLOSED"
          : d.price > budget()
            ? "BUDGET_EXCEEDED"
            : eta_minutes > (c.limits.max_eta_minutes ?? Infinity)
              ? "ETA_EXCEEDED"
              : null);
      return { ...d, eta_minutes, compatible: !reason, reason };
    };
    function view() {
      const items = Object.entries(c.items).map(([id, quantity]) => {
        const d = dish(id),
          r = restaurant(d.restaurant_id);
        return {
          ...present(d, r),
          quantity,
          cart_item_id: id,
          line_total: quantity * d.price,
        };
      });
      const r = items.length ? restaurant(items[0].restaurant_id) : null;
      const total = items.reduce((n, i) => n + i.line_total, 0);
      const error = items.some((i) => i.restaurant_id !== r?.id)
        ? "RESTAURANT_SWITCH_REQUIRED"
        : items.find((i) => i.reason)?.reason ||
          (total > budget() ? "BUDGET_EXCEEDED" : null);
      return {
        items,
        restaurant: r ? summary(r) : null,
        cart_version: c.version,
        total,
        subtotal: total,
        budget: budget(),
        remaining_budget: Math.round((budget() - total) * 100) / 100,
        eta_minutes: Math.max(0, ...items.map((i) => i.eta_minutes)),
        constraints: c.limits,
        error,
        checkout_eligible: !!items.length && !error,
      };
    }
    check(
      a.expected_cart_version == null || a.expected_cart_version === c.version,
      "STALE_CART",
    );
    if (name === "view_cart") return view();
    if (name === "get_menu" || name === "search_restaurants") {
      const extra = {
        diet: a.diet,
        allergens: allergies.parse(a.allergens ?? []),
      };
      function menu(r: Restaurant) {
        return ds
          .filter(
            (d) =>
              d.restaurant_id === r.id &&
              (match(d.name, a.query) ||
                match(r.name + " " + r.cuisine, a.query)) &&
              d.price <= (a.max_price ?? Infinity) &&
              d.spice_level >= (a.min_spice_level ?? 0) &&
              d.spice_level <= (a.max_spice_level ?? 5),
          )
          .map((d) => present(d, r, extra))
          .filter((d) => d.eta_minutes <= (a.max_eta_minutes ?? Infinity));
      }
      if (name === "get_menu") {
        const r = restaurant(a.restaurant_id);
        return {
          restaurant: summary(r),
          dishes: menu(r).filter((d) => !a.compatible_only || d.compatible),
        };
      }
      const list = rs
        .filter(
          (r) =>
            r.city === p.city &&
            (!a.city || r.city.toLowerCase() === a.city.toLowerCase()) &&
            (r.is_open || a.open_only === false) &&
            match(r.cuisine, a.cuisine) &&
            r.rating >= (a.min_rating ?? 0),
        )
        .flatMap((r) => {
          const choices = menu(r).filter(
            (d) =>
              d.compatible ||
              (!r.is_open &&
                d.reason === "RESTAURANT_CLOSED" &&
                d.price <= budget()),
          );
          if (!choices.length) return [];
          return [
            {
              ...summary(r),
              distance_km: Number(distance(p, r).toFixed(2)),
              eta_minutes: Math.min(...choices.map((i) => i.eta_minutes)),
              min_price: Math.min(...choices.map((i) => i.price)),
              matching_count: choices.length,
            },
          ];
        })
        .sort((x, y) => y.rating - x.rating);
      return {
        restaurants: list.slice(
          a.offset ?? 0,
          (a.offset ?? 0) + (a.limit ?? 20),
        ),
        count: list.length,
      };
    }
    if (["track_order", "cancel_order", "list_orders"].includes(name)) {
      const rows = await q<{
        id: string;
        placed: string;
        snapshot: ReturnType<typeof view>;
        cancelled: boolean;
      }>(
        "select * from twiggy.orders where owner=$1 and ($2::text is null or id::text=$2) order by placed desc limit 50",
        [user, a.order_id ?? null],
      );
      const orders = rows.map((o) => {
        const status = stage(
          Number(o.placed),
          now,
          o.snapshot.eta_minutes,
          o.cancelled,
        );
        return {
          ...o.snapshot,
          order_id: o.id,
          placed_at: new Date(Number(o.placed)).toISOString(),
          status,
          can_cancel: ["PLACED", "ACCEPTED"].includes(status),
        };
      });
      if (name === "list_orders") return { orders };
      const order = orders[0];
      check(order, "RESOURCE_NOT_FOUND");
      if (name === "cancel_order") {
        check(order.can_cancel, "INVALID_ORDER_TRANSITION");
        await q(
          "update twiggy.orders set cancelled=true where id=$1 and owner=$2",
          [order.order_id, user],
        );
        return { ...order, status: "CANCELLED", can_cancel: false };
      }
      return order;
    }
    if (name === "preview_order" || name === "place_order") {
      const cart = view();
      if (name === "place_order")
        check(
          preview && preview.digest === hash(a.confirmation_id),
          "CONFIRMATION_INVALIDATED",
        );
      check(cart.items.length, "EMPTY_CART");
      check(!cart.error, cart.error || "INVALID_CART");
      const fingerprint = hash(JSON.stringify([cart, p]));
      if (name === "preview_order") {
        const confirmation_id = randomUUID(),
          expires = now + 300000;
        await save({
          digest: hash(confirmation_id),
          fingerprint,
          expires,
          again: false,
        });
        return {
          ...cart,
          confirmation_id,
          expires_at: new Date(expires).toISOString(),
          delivery_address: p.address || p.city,
          requires_additional_confirmation: cart.total > 2000,
        };
      }
      check(
        preview && preview.fingerprint === fingerprint,
        "CONFIRMATION_INVALIDATED",
      );
      check(preview.expires > now, "CONFIRMATION_EXPIRED");
      if (cart.total > 2000 && (!preview.again || !a.additional_confirmation)) {
        await save({ ...preview, again: true });
        return {
          requires_additional_confirmation: true,
          total: cart.total,
          code: "ADDITIONAL_CONFIRMATION_REQUIRED",
        };
      }
      const order_id = randomUUID();
      await q(
        "insert into twiggy.orders(id,owner,confirmation,snapshot,placed) values($1,$2,$3,$4::text::jsonb,$5)",
        [
          order_id,
          user,
          preview.digest,
          JSON.stringify({ ...cart, delivery_address: p.address || p.city }),
          now,
        ],
      );
      c.items = {};
      c.limits = {};
      c.version++;
      await save();
      return {
        ...cart,
        order_id,
        status: "PLACED",
        placed_at: new Date(now).toISOString(),
      };
    }
    if (name === "clear_cart") {
      c.items = {};
      c.limits = {};
    } else if (name === "set_cart_constraints") {
      const { budget: b, diet, allergens: al, max_eta_minutes: eta } = a;
      if (b !== undefined) {
        check(b <= budget(), "BUDGET_EXCEEDED");
        c.limits.budget = b;
      }
      if (diet) {
        check(!c.limits.diet || diet === c.limits.diet, "DIET_CONFLICT");
        c.limits.diet = diet;
      }
      if (al)
        c.limits.allergens = allergies.parse([
          ...(c.limits.allergens || []),
          ...al,
        ]);
      if (eta)
        c.limits.max_eta_minutes = Math.min(
          eta,
          c.limits.max_eta_minutes ?? Infinity,
        );
    } else if (name === "add_to_cart") {
      const d = dish(a.dish_id);
      check(
        !a.restaurant_id || a.restaurant_id === d.restaurant_id,
        "RESTAURANT_MISMATCH",
      );
      c.items[d.id] = (c.items[d.id] ?? 0) + (a.quantity ?? 1);
    } else {
      const id = a.cart_item_id;
      check(Object.hasOwn(c.items, id), "ITEM_NOT_FOUND");
      const n = c.items[id];
      if (name === "update_cart_item") c.items[id] = a.quantity;
      else {
        delete c.items[id];
        if (name === "replace_cart_item") {
          const d = dish(a.dish_id);
          check(
            d.restaurant_id === dish(id).restaurant_id,
            "RESTAURANT_SWITCH_REQUIRED",
          );
          c.items[d.id] = (c.items[d.id] ?? 0) + n;
        }
      }
    }
    check(
      Object.values(c.items).every((n) => n <= 100),
      "INVALID_QUANTITY",
    );
    c.version++;
    const result = view();
    if (!["remove_cart_item", "set_cart_constraints"].includes(name))
      check(!result.error, result.error || "INVALID_CART");
    await save();
    return result;
  });
}
