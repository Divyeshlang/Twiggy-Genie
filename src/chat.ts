import { z } from "zod";
import { intent, infer, selectedModel } from "./model";
import { db } from "./db";
import { check, hash } from "./auth";
import { client, safe } from "./mcp";
import { type Tool } from "./contracts";
type Intent = z.infer<typeof intent>;
const approval =
  /^(yes|yes,? place (the |my )?order|confirm|haan|confirm again)[.!]?$/i;
function parse(s: string): Intent {
  const action = /^(something nice|kuch acha|food|hi|hello)[.!]?$/i.test(s)
    ? "clarify"
    : /where|track|status/.test(s)
      ? "track"
      : /swap|less spicy/.test(s)
        ? "swap"
        : /remove/.test(s)
          ? "remove"
          : /\b(?:make (?:it|that|them) (?:\d+|one|two|three|four|five)|quantity|change (?:it|that) to)\b/.test(
                s,
              )
            ? "quantity"
            : /final cart|preview|checkout|order it|place (my |the )?order/.test(
                  s,
                )
              ? "preview"
              : /cart/.test(s)
                ? "cart"
                : /^(add|choose|select)\b/.test(s)
                  ? "add"
                  : "search";
  const query =
    s.match(/\bfrom\s+([^,!?]+)/)?.[1]?.trim() ??
    (s.match(
      /paneer biryani|chicken biryani|prawn curry|egg fried rice|south indian|north indian|chinese|desserts?|healthy|street food|seafood|biryani|dosa|paneer|samosa|idli|salad|noodles|pizza|burger|chicken/,
    )?.[0] as string | undefined);
  const qty = s.match(
    /(?:make (?:it|that|them) |change (?:it|that) to |for |quantity (?:to )?|add |order )(\d+|two|three|one|four|five)\b/,
  )?.[1];
  const limit = s.match(
    /(under|below|within|budget|up to)\s*₹?\s*(\d+(?:\.\d{1,2})?)\b(?!\s*min)/,
  );
  return {
    action,
    query: query ?? null,
    quantity: qty
      ? ((
          { two: 2, three: 3, one: 1, four: 4, five: 5 } as Record<
            string,
            number
          >
        )[qty] ?? Number(qty))
      : null,
    position: /second|2nd/.test(s)
      ? 2
      : /first|1st/.test(s)
        ? 1
        : /third|3rd/.test(s)
          ? 3
          : null,
    diet: /jain/.test(s)
      ? "jain"
      : /eggetarian/.test(s)
        ? "eggetarian"
        : /non[ -]?veg/.test(s)
          ? null
          : /\bveg(etarian)?\b/.test(s)
            ? "veg"
            : null,
    allergens: [
      "peanut",
      "dairy",
      "gluten",
      "tree nut",
      "soy",
      "shellfish",
      "milk",
      "groundnut",
      "cashew",
      "almond",
      "wheat",
      "egg",
    ]
      .filter(
        (x) =>
          s.includes(x) &&
          /allerg|without|free|no |avoid|nahi/.test(s) &&
          (x !== "egg" ||
            /\b(?:without|no|avoid|allergic to)\s+eggs?\b|\beggs?[ -](?:free|allergy)\b/.test(
              s,
            )),
      )
      .concat(
        /\b(?:no|without|avoid|allergic to)\s+(?:any\s+)?nuts?\b|\bnuts?[ -](?:free|allergy)\b/.test(
          s.replace(/\btree[ -]nuts?\b/g, "tree_nut"),
        )
          ? ["nuts"]
          : [],
        /\btree[-_]nuts?\b/.test(s) &&
          /allerg|without|free|no |avoid|nahi/.test(s)
          ? ["tree_nut"]
          : [],
      ),
    budget: limit
      ? Number(limit[2]) - (/under|below/.test(limit[1]) ? 0.01 : 0)
      : Number(s.match(/₹?\s*(\d+)\s*(?:rupaye\s*)?ke andar/)?.[1]) || null,
    minutes: Number(s.match(/(\d+)\s*min/)?.[1]) || null,
    spicy: /\bspicy|teekha/.test(s) && !s.includes("less"),
  };
}
type Pending = {
  action: "add" | "quantity" | "remove" | "swap";
  quantity: number | null;
  version: number;
  target?: string;
  options?: Record<string, any>[];
  names?: string[];
};
export function resolveIntent(s: string, model?: Intent) {
  const explicit = parse(s);
  // A bare reference supplies no new preferences. Re-extracting a historical
  // "under" amount as an inclusive amount could accidentally relax the cap.
  if (
    /^(?:(?:please )?(?:add|select|choose) (?:the )?(?:first|second|third|1st|2nd|3rd)(?: suggestion| dish| one| item)?|(?:make (?:it|that|them)|change (?:it|that) to) (?:\d+|one|two|three|four|five))[.!]?$/i.test(
      s,
    )
  )
    return explicit;
  const i: Intent = model
    ? {
        ...model,
        allergens: [...new Set([...model.allergens, ...explicit.allergens])],
        budget: explicit.budget ?? model.budget,
        diet: explicit.diet ?? model.diet,
        minutes: explicit.minutes ?? model.minutes,
        spicy: explicit.spicy || model.spicy,
        position: explicit.position ?? model.position,
        quantity: explicit.quantity ?? model.quantity,
      }
    : explicit;
  const actionable = !!(
    i.diet ||
    i.allergens.length ||
    i.budget != null ||
    i.minutes ||
    i.spicy
  );
  if (
    explicit.action === "search" &&
    explicit.query &&
    /\border\s+from\s+/.test(s)
  ) {
    // A restaurant is enough to search, even when the dish is unspecified.
    // A number in its name is neither an item selection nor a portion count.
    i.action = "search";
    i.query = explicit.query;
    i.position = null;
    i.quantity = explicit.quantity;
  } else if (explicit.action === "quantity" && explicit.quantity != null) {
    i.action = "quantity";
    i.query = explicit.query;
    i.position = explicit.position;
  } else if (
    explicit.action === "remove" ||
    explicit.action === "swap" ||
    explicit.action === "preview" ||
    explicit.action === "cart" ||
    explicit.action === "track"
  ) {
    i.action = explicit.action;
  } else if (explicit.action === "add" && explicit.position) {
    i.action = "add";
    i.query = null;
    i.quantity = explicit.quantity;
  } else if (explicit.action === "clarify" && !actionable) i.action = "clarify";
  else if (
    i.action === "clarify" &&
    (actionable || (explicit.action === "search" && !!explicit.query)) &&
    !/\b(add|remove|swap|change|quantity|replace|cancel)\b/.test(s)
  )
    i.action = "search";
  // An add without an existing suggestion also enters discovery. Preserve
  // explicitly named dishes in both paths, even if a model returns a cuisine.
  if (i.action === "search" || i.action === "add") {
    if (
      explicit.query &&
      (!i.query ||
        s.includes("from ") ||
        (explicit.query.includes(" ") &&
          !i.query.toLowerCase().includes(explicit.query)))
    )
      i.query = explicit.query;
    if (
      actionable &&
      i.query &&
      i.query
        .split(/[ ,.-]+/)
        .every((word) =>
          /^(?:veg(?:etarian)?|jain|eggetarian|nonveg|food|dinner|breakfast|lunch|meal|spicy|light|gluten|dairy|free|friendly)$/i.test(
            word,
          ),
        )
    )
      i.query = null;
  }
  return i;
}
function unique(
  items: Record<string, any>[],
  query: string | null,
  position: number | null,
) {
  if (position) {
    const candidate = items[position - 1];
    return candidate &&
      (!query || candidate.name.toLowerCase().includes(query.toLowerCase()))
      ? candidate
      : undefined;
  }
  const matching = query
    ? items.filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
    : items;
  return matching.length === 1 ? matching[0] : undefined;
}
type Message = {
  text: string;
  reply: string;
  preview?: Record<string, any>;
  choices?: Record<string, any>[];
  traces: string[];
  mode: string;
  usage?: object;
  provider?: string;
  model?: string;
  pending?: Pending;
  group?: { portions: number; remaining: number; spicy: boolean };
  alternatives?: { names: string[]; portions: number; spicy: boolean };
  cartVersion?: number;
  focus?: string;
};
export async function chat(token: string, body: unknown) {
  const { thread, text } = z
    .object({ thread: z.uuid(), text: z.string().trim().min(1).max(1500) })
    .parse(body);
  const d = await db();
  // A valid session with no history still returns its owner. Never use
  // the thread identifier alone to retrieve messages.
  const history = await d.query<{ owner: string; body: Message | null }>(
    `select t.owner,m.body from twiggy.tokens t
     left join twiggy.messages m on m.owner=t.owner and m.thread=$2
     where t.digest=$1 and t.expires>now() order by m.seq desc limit 6`,
    [hash(token), thread],
  );
  check(history.length, "AUTH_REQUIRED");
  const owner = history[0].owner;
  const recent = history.flatMap(({ body }) => (body ? [body] : []));
  return new Response(
    new ReadableStream({
      async start(controller) {
        const send = (data: object) =>
          controller.enqueue(
            new TextEncoder().encode(JSON.stringify(data) + "\n"),
          );
        const msg: Message = { text, reply: "", traces: [], mode: "guided" };
        // Overlap the authenticated HTTP handshake with intent extraction.
        // Every turn owns its connection, including early clarifications.
        const connection = client(token).catch(() => null);
        try {
          const call = async (
            name: Tool,
            args: Record<string, unknown> = {},
          ) => {
            const c = await connection;
            check(c, "SERVICE_UNAVAILABLE");
            msg.traces.push(name);
            send({ tool: name });
            return c.call(name, args);
          };
          const last = recent[0];
          const s = text.toLowerCase();
          async function respond(): Promise<string> {
            if (approval.test(s)) {
              if (!last?.preview)
                return "Review your cart first so you can confirm the exact order.";
              const order = await call("place_order", {
                confirmation_id: last.preview.confirmation_id,
                additional_confirmation: !!last.preview.again,
              });
              if (order.requires_additional_confirmation) {
                msg.preview = { ...last.preview, again: true };
                return "This order exceeds ₹2,000. Confirm this total once more to place it.";
              }
              return (
                "Order placed for ₹" + order.total + ". Track it in Orders."
              );
            }
            let i = resolveIntent(s);
            const group = last?.group;
            const perPerson =
              group && /^(?:per (?:person|head|portion)|each)[.!]?$/.test(s);
            const total =
              group && /^(?:total|in total|overall|for everyone)[.!]?$/.test(s);
            const alternatives = last?.alternatives;
            const pick = alternatives?.names.find(
              (name, index) =>
                s === name.toLowerCase() ||
                [
                  String(index + 1),
                  ["first", "second", "third"][index],
                ].includes(s.replace(/^the |[.!]$/g, "")),
            );
            if (group && (perPerson || total)) {
              const cart = await call("view_cart");
              if (
                cart.cart_version !== last.cartVersion ||
                cart.remaining_budget !== group.remaining
              )
                return "Your budget or cart changed. Please repeat the group request.";
              if (perPerson)
                return (
                  "At ₹" +
                  group.remaining +
                  " each, " +
                  group.portions +
                  " portions would allow ₹" +
                  (group.remaining * group.portions).toFixed(2) +
                  " in total. Your cart limit is still ₹" +
                  cart.budget +
                  ". Review your budget in your profile before searching again."
                );
              // A total budget is not consent to reduce the requested quantity.
              i = {
                ...parse(""),
                quantity: group.portions,
                spicy: group.spicy,
              };
            } else if (pick && alternatives) {
              i = {
                ...parse(""),
                query: pick,
                quantity: alternatives.portions,
                spicy: alternatives.spicy,
              };
            } else if (selectedModel() && s !== "preview order") {
              send({ activity: "Understanding your request" });
              msg.mode = "model_error";
              const out = await infer(
                text,
                recent.map((x) => x.text).reverse(),
              );
              msg.mode = "model";
              msg.provider = out.provider;
              msg.model = out.model;
              msg.usage = out.usage;
              i = resolveIntent(s, out.object);
            }
            const pending = last?.pending;
            const ordinal =
              /^(?:the )?(first|second|third|1st|2nd|3rd)(?: one| item| suggestion)?[.!]?$/.test(
                s,
              );
            const numberReply = /^(?:\d+|one|two|three|four|five)[.!]?$/.test(
              s,
            );
            const namedReply =
              pending &&
              !pending.target &&
              /^[a-z ]+$/i.test(s) &&
              !/\b(add|order|cancel|show|remove|change|swap|make|no|without|avoid|stop|instead)\b/.test(
                s,
              ) &&
              pending.names?.some((name) => name.toLowerCase() === s);
            const resume =
              pending &&
              (ordinal || namedReply || (pending.target && numberReply));
            if (resume) {
              if (ordinal || numberReply) i = parse(s);
              i.action = pending.action;
              i.quantity = numberReply
                ? parse("make it " + s).quantity
                : pending.quantity;
              i.query = namedReply ? s : null;
              i.position = ordinal ? parse(s).position : null;
            } else if (ordinal && last?.choices?.length) {
              i = parse(s);
              i.action = "add";
              i.position = parse(s).position;
              i.quantity = null;
            }
            const limits = {
              ...(i.diet && { diet: i.diet }),
              ...(i.allergens.length && { allergens: i.allergens }),
              ...(i.budget != null && { budget: i.budget }),
              ...(i.minutes && { max_eta_minutes: i.minutes }),
            };
            const updated = Object.keys(limits).length > 0;
            if (!updated && i.action === "clarify")
              return "What cuisine or flavour are you in the mood for?";
            const cart = updated
              ? await call("set_cart_constraints", limits)
              : await call("view_cart");
            const items = cart.items as Record<string, any>[];
            const priorVersion = cart.cart_version - Number(updated);
            msg.cartVersion = cart.cart_version;
            if (pick && last.cartVersion !== cart.cart_version)
              return "Your cart changed. Please request fresh restaurant suggestions.";
            if (resume && pending.version !== priorVersion)
              return "Your cart changed. Which item should I use now?";
            if (i.action === "clarify")
              return "What cuisine or flavour are you in the mood for?";
            if (i.action === "track") {
              const { orders } = await call("list_orders");
              if (!orders.length) return "You have no orders yet.";
              const o = await call("track_order", {
                order_id: orders[0].order_id,
              });
              return (
                "Your latest order is " +
                o.status.replaceAll("_", " ").toLowerCase() +
                "."
              );
            }
            if (i.action === "cart" || i.action === "preview") {
              if (!items.length)
                return "Your cart is empty. What would you like to try?";
              if (i.action === "cart")
                return (
                  items.map((x) => x.quantity + " × " + x.name).join(", ") +
                  " · ₹" +
                  cart.total
                );
              msg.preview = await call("preview_order", {
                expected_cart_version: cart.cart_version,
              });
              return "Review this order. Say yes to place it or tell me what to change.";
            }
            if (["remove", "swap", "quantity"].includes(i.action)) {
              const focus = resume
                ? pending.target
                : !i.query &&
                    !i.position &&
                    last?.cartVersion === priorVersion &&
                    /\b(it|that)\b/.test(s)
                  ? last.focus
                  : undefined;
              const target = focus
                ? items.find((x) => x.id === focus)
                : unique(items, i.query, i.position);
              if (!target) {
                if (!items.length) {
                  if (
                    i.action === "quantity" &&
                    last?.choices?.length &&
                    last.cartVersion === priorVersion
                  ) {
                    msg.pending = {
                      action: "add",
                      quantity: i.quantity,
                      version: cart.cart_version,
                      options: last.choices,
                      names: last.choices.map((x) => x.name),
                    };
                    return "Which suggested dish should I add to your cart?";
                  }
                  return "Your cart is empty. Which dish do you mean?";
                }
                msg.pending = {
                  action: i.action as Pending["action"],
                  names: items.map((x) => x.name),
                  quantity: i.quantity,
                  version: cart.cart_version,
                };
                return (
                  "Which cart item do you mean? " +
                  items.map((x, n) => String(n + 1) + ". " + x.name).join(" · ")
                );
              }
              const ref = {
                cart_item_id: target.id,
                expected_cart_version: cart.cart_version,
              };
              if (i.action === "remove") await call("remove_cart_item", ref);
              else if (i.action === "quantity") {
                if (!i.quantity) {
                  msg.pending = {
                    action: "quantity",
                    target: target.id,
                    quantity: null,
                    version: cart.cart_version,
                  };
                  return (
                    "How many portions of " + target.name + " would you like?"
                  );
                }
                const changed = await call("update_cart_item", {
                  ...ref,
                  quantity: i.quantity,
                });
                msg.focus = target.id;
                msg.cartVersion = changed.cart_version;
                return (
                  "Updated " +
                  target.name +
                  " to " +
                  i.quantity +
                  ". Cart total ₹" +
                  changed.total +
                  "."
                );
              } else {
                if (!target.spice_level)
                  return "That dish already has the lowest spice level.";
                const m = await call("get_menu", {
                  restaurant_id: target.restaurant_id,
                  compatible_only: true,
                  max_spice_level: target.spice_level - 1,
                  max_price:
                    Math.floor(
                      ((cart.remaining_budget + target.line_total) * 100) /
                        target.quantity,
                    ) / 100,
                });
                if (!m.dishes.length)
                  return "There is no milder match within your budget.";
                const changed = await call("replace_cart_item", {
                  ...ref,
                  dish_id: m.dishes[0].id,
                });
                msg.focus = m.dishes[0].id;
                msg.cartVersion = changed.cart_version;
                return (
                  "Swapped " + target.name + " for " + m.dishes[0].name + "."
                );
              }
              return "Updated your cart. Review it before ordering.";
            }
            const options = resume ? pending.options : last?.choices;
            if (i.action === "add" && options?.length) {
              if (!resume && last?.cartVersion !== priorVersion)
                return "Your cart changed. Please request fresh suggestions.";
              const item = unique(options, i.query, i.position);
              if (!item) {
                msg.pending = {
                  action: "add",
                  quantity: i.quantity,
                  version: cart.cart_version,
                  options,
                  names: options.map((x) => x.name),
                };
                return "Which suggestion should I add?";
              }
              const changed = await call("add_to_cart", {
                dish_id: item.id,
                quantity: i.quantity ?? item.requested ?? 1,
                expected_cart_version: cart.cart_version,
              });
              msg.focus = item.id;
              msg.cartVersion = changed.cart_version;
              return "Added " + item.name + ".";
            }
            const filters = {
              ...(i.query && { query: i.query }),
              ...(i.spicy && { min_spice_level: 4 }),
              max_price: Math.max(
                0.01,
                Math.floor((cart.remaining_budget * 100) / (i.quantity ?? 1)) /
                  100,
              ),
            };
            const named = !!pick || /\border\s+from\s+/.test(s);
            const choices: Record<string, any>[] = [];
            msg.choices = choices;
            async function collect(query: string | null, related = false) {
              const search = { ...filters, ...(query && { query }) };
              const result = await call("search_restaurants", {
                ...search,
                limit: 20,
              });
              const seen = new Set<string>();
              for (const r of result.restaurants) {
                if (named && r.name.toLowerCase() !== query?.toLowerCase())
                  continue;
                if (cart.restaurant && cart.restaurant.id !== r.id) continue;
                const menu = await call("get_menu", {
                  restaurant_id: r.id,
                  ...search,
                  compatible_only: true,
                });
                for (const dish of menu.dishes) {
                  const name = dish.name.toLowerCase();
                  if (
                    related &&
                    query &&
                    !name.split(/[^a-z]+/).includes(query)
                  )
                    continue;
                  const key = related
                    ? name.replace(/\s*\([^)]*\)$/, "")
                    : name;
                  if (seen.has(key)) continue;
                  seen.add(key);
                  choices.push({
                    ...dish,
                    restaurant: r.name,
                    requested: i.quantity ?? 1,
                  });
                  if (choices.length === 3) return;
                }
                if (related && choices.length) return;
              }
            }
            await collect(i.query);
            // Use a shared ingredient only when it is explicit in the request.
            // Keep the same MCP constraints and never silently substitute a dish.
            const ingredient = i.query
              ?.toLowerCase()
              .match(
                /\b(chicken|paneer|mutton|prawn|egg|mushroom|fish|tofu)\b/,
              )?.[1];
            if (
              !choices.length &&
              !named &&
              ingredient &&
              i.query &&
              i.query.includes(" ") &&
              s.includes(ingredient) &&
              !/\b(only|exact|exactly|no substitutes?|no alternatives?|without|avoid|allergic|no)\b/.test(
                s,
              )
            ) {
              await collect(ingredient, true);
              if (choices.length) {
                const portions = i.quantity ?? 1;
                return (
                  "I couldn't find " +
                  i.query +
                  " within your filters. These are alternative " +
                  ingredient +
                  " dishes for " +
                  portions +
                  (portions === 1 ? " portion" : " portions") +
                  ", up to ₹" +
                  filters.max_price +
                  " each. Nothing has been added. Which alternative would you like?"
                );
              }
            }
            if (!choices.length) {
              const scope = cart.restaurant
                ? "at " + cart.restaurant.name
                : "in your city";
              const portions = i.quantity ?? 1;
              if (
                portions > 1 &&
                cart.remaining_budget > 0 &&
                !total &&
                filters.max_price > 0 &&
                !cart.total &&
                !/\b(total|each|per person)\b/.test(s)
              ) {
                msg.group = {
                  portions,
                  remaining: cart.remaining_budget,
                  spicy: i.spicy,
                };
                return (
                  "I couldn't find a match for " +
                  portions +
                  " portions at ₹" +
                  filters.max_price +
                  " each. Is ₹" +
                  cart.remaining_budget +
                  " the total or per person? Reply “total” or “per person”."
                );
              }
              if (total || (portions > 1 && /\btotal\b/.test(s))) {
                if (cart.remaining_budget <= 0)
                  return "There’s no budget left for more portions.";
                const cheaper = await call("search_restaurants", {
                  max_price: cart.remaining_budget,
                  limit: 120,
                  ...(i.spicy && { min_spice_level: 4 }),
                });
                const best = cheaper.restaurants
                  .filter(
                    (r: { id: string }) =>
                      !cart.restaurant || r.id === cart.restaurant.id,
                  )
                  .sort(
                    (a: { min_price: number }, b: { min_price: number }) =>
                      a.min_price - b.min_price,
                  )[0];
                if (!best)
                  return "No compatible alternatives fit the remaining budget. Would you like to review the budget?";
                const count = Math.min(
                  portions,
                  Math.floor(cart.remaining_budget / best.min_price),
                );
                msg.alternatives = {
                  names: [best.name],
                  portions: count,
                  spicy: i.spicy,
                };
                return (
                  "I couldn't find the requested match. " +
                  best.name +
                  " has a compatible option at ₹" +
                  best.min_price +
                  " each. Reply “first” to see options for " +
                  count +
                  (count === 1 ? " portion." : " portions.") +
                  " Your cart is unchanged."
                );
              }
              const reason =
                "No matching dishes " +
                scope +
                " fit your restrictions and remaining budget of ₹" +
                cart.remaining_budget +
                " for " +
                portions +
                (portions === 1
                  ? " portion."
                  : " portions (up to ₹" + filters.max_price + " each).");
              if (!named && /\bdesserts?\b/.test(s)) {
                return (
                  reason +
                  " Would you like to try a different category at the same price or review your budget? Your dietary and allergy filters still apply."
                );
              }
              const other = await call("search_restaurants", {
                max_price: filters.max_price,
                ...(i.spicy && { min_spice_level: 4 }),
              });
              if (named) {
                const names: string[] = other.restaurants
                  .filter(
                    (r: { id: string; name: string }) =>
                      (!cart.restaurant || r.id === cart.restaurant.id) &&
                      r.name.toLowerCase() !== i.query?.toLowerCase(),
                  )
                  .slice(0, 3)
                  .map((r: { name: string }) => r.name);
                const missing =
                  "I couldn't find an available match for " +
                  i.query +
                  " " +
                  scope +
                  " with your current restrictions.";
                if (!names.length)
                  return (
                    missing + " Would you like to check the restaurant name?"
                  );
                msg.alternatives = { names, portions, spicy: i.spicy };
                return (
                  missing +
                  " These alternatives match your filters based on listed allergens. " +
                  names
                    .map((name, n) => String(n + 1) + ". " + name)
                    .join(" · ") +
                  ". Choose a restaurant by name or number to see its menu. No items added."
                );
              }
              const cuisines = [
                ...new Set(
                  other.restaurants
                    .filter(
                      (r: Record<string, any>) =>
                        !cart.restaurant || r.id === cart.restaurant.id,
                    )
                    .map((r: Record<string, any>) => r.cuisine),
                ),
              ].slice(0, 3);
              return (
                reason +
                (cuisines.length
                  ? " Would you like to explore " +
                    cuisines.join(" or ") +
                    " instead?"
                  : " Would you like to review your filters?")
              );
            }
            return "Here are matching dishes. Prices and delivery estimates come from the menu.";
          }
          try {
            msg.reply = await respond();
          } catch (e) {
            msg.reply =
              "I couldn’t complete that request. " +
              safe(e).replaceAll("_", " ") +
              ". Check your cart before trying again.";
            delete msg.preview;
          }
          // Invalidate previous previews and persist this turn atomically.
          // The update and insert share a snapshot so a new preview survives.
          await d.query(
            `with invalidate as (
                update twiggy.messages set body=body - 'preview'
                where owner=$1 and thread=$2 and body ? 'preview'
              )
              insert into twiggy.messages(owner,thread,body) values ($1,$2,$3::text::jsonb)`,
            [owner, thread, JSON.stringify(msg)],
          );
          // The browser approves via chat. Only MCP preview_order needs the ID.
          if (msg.preview) delete msg.preview.confirmation_id;
          send({ message: msg });
        } catch (e) {
          send({ error: safe(e) });
        } finally {
          await (await connection)?.close();
          controller.close();
        }
      },
    }),
    {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-store",
      },
    },
  );
}
