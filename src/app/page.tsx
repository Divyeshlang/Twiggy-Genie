"use client";
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Clock3,
  Plus,
  Compass,
  ShoppingBag,
  SlidersHorizontal,
  MapPin,
  ChevronDown,
  ArrowUp,
  Minus,
  X,
  ArrowRight,
  Menu,
  Plug,
  MessageCircle,
  Utensils,
  ArrowLeft,
  Check,
  UserRound,
  ReceiptText,
  Leaf,
  Flame,
  IndianRupee,
  ChevronRight,
  History,
} from "lucide-react";
type D = Record<string, any>;
const defaults = { city: "Bengaluru", diet: "veg", budget: 500, allergens: [] };
const cuisines = [
  "South Indian",
  "North Indian",
  "Biryani",
  "Chinese",
  "Street Food",
  "Desserts",
  "Healthy",
  "Seafood",
];
const cities = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const diets: D = {
  veg: "Vegetarian",
  nonveg: "Non-vegetarian",
  jain: "Jain",
  eggetarian: "Eggetarian",
};
async function api(path: string, data?: D, method = data ? "POST" : "GET") {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.code || "SERVICE_UNAVAILABLE");
  return value;
}
const tool = (name: string, data: D = {}) => api("tools/" + name, data);
function photo(n: number) {
  return (
    <div
      className="photo"
      style={{
        backgroundPosition: (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%",
      }}
    />
  );
}
function Logo() {
  return (
    <span className="logo">
      <Utensils />
      <Sparkles />
    </span>
  );
}
export default function Home() {
  const [p, profile] = useState<D>(defaults),
    [cart, setCart] = useState<D>({ items: [], total: 0 }),
    [screen, show] = useState("Genie"),
    [drawer, open] = useState(""),
    [dialog, modal] = useState(""),
    [mode, login] = useState("login"),
    [busy, loading] = useState(true),
    [error, fail] = useState(""),
    [input, write] = useState(""),
    [trace, activity] = useState(""),
    [pending, wait] = useState(""),
    [messages, history] = useState<D[]>([]),
    [thread, setThread] = useState(""),
    [list, restaurants] = useState<D[]>([]),
    [menu, setMenu] = useState<D>(),
    [orders, setOrders] = useState<D[]>([]),
    [available, setAvailable] = useState<string[]>([]),
    [preview, review] = useState<D>(),
    [key, setKey] = useState(""),
    [filter, select] = useState("");
  const feed = useRef<HTMLDivElement>(null),
    start = useRef(false);
  const recent = messages.filter(
    (m, i) => messages.findIndex((x) => x.thread === m.thread) === i,
  );
  const conversation = messages.filter((m) => m.thread === thread);
  const favourite = orders.find(
    (o) => o.status === "DELIVERED" && available.includes(o.restaurant.cuisine),
  );
  const hour =
    (new Date().getUTCHours() +
      5 +
      (new Date().getUTCMinutes() >= 30 ? 1 : 0)) %
    24;
  const meal =
    hour < 6
      ? "Late-night"
      : hour < 11
        ? "Breakfast"
        : hour < 16
          ? "Lunch"
          : hour < 19
            ? "Snack"
            : "Dinner";
  const picks = [
    ...new Set(
      [
        favourite?.restaurant.cuisine,
        ...(meal === "Breakfast"
          ? ["South Indian", "Healthy"]
          : meal === "Snack"
            ? ["Street Food", "Desserts"]
            : meal === "Lunch"
              ? ["North Indian", "Healthy"]
              : meal === "Late-night"
                ? ["Chinese", "Street Food"]
                : ["South Indian", "North Indian"]),
        ...available,
      ].filter((c) => available.includes(c)),
    ),
  ];
  const count = cart.items.reduce((n: number, x: D) => n + x.quantity, 0);
  const active = orders.find(
    (o) => !["DELIVERED", "CANCELLED"].includes(o.status),
  );
  const refresh = async () => {
    const [cart, orders, results] = await Promise.all([
      tool("view_cart"),
      tool("list_orders"),
      tool("search_restaurants"),
    ]);
    setAvailable(
      cuisines.filter((c) =>
        results.restaurants.some((r: D) => r.cuisine === c),
      ),
    );
    setCart(cart);
    setOrders(orders.orders);
  };
  async function job(fn: () => Promise<void>) {
    loading(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(
        e instanceof Error
          ? e.message.replaceAll("_", " ")
          : "Please try again",
      );
    } finally {
      loading(false);
      wait("");
      activity("");
    }
  }
  async function init() {
    let u;
    try {
      u = await api("profile");
    } catch (e) {
      if (
        !["AUTH_REQUIRED", "WEB_SESSION_REQUIRED"].includes(
          (e as Error).message,
        )
      )
        throw e;
      await api("guest", defaults);
      u = await api("profile");
    }
    profile(u);
    setThread(crypto.randomUUID());
    history((await api("conversations")).reverse());
    await refresh();
  }
  useEffect(() => {
    if (!start.current) {
      start.current = true;
      void job(init);
    }
  }, []);
  useEffect(() => {
    if (!dialog && !preview) return;
    const panel = document.querySelector<HTMLElement>("[role=dialog]")!;
    const before = document.activeElement as HTMLElement;
    panel.querySelector("button")?.focus();
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const controls = Array.from(
          panel.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input,select,summary,textarea",
          ),
        ).filter((x) => x.offsetWidth);
        if (
          document.activeElement ===
          (e.shiftKey ? controls[0] : controls.at(-1))
        ) {
          e.preventDefault();
          (e.shiftKey ? controls.at(-1) : controls[0])?.focus();
        }
      }
    }
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("keydown", keys);
      before?.focus();
    };
  }, [dialog, preview]);
  useEffect(() => {
    if (!active) return;
    const events = new EventSource(
      "/api/orders/" + active.order_id + "/events",
    );
    events.onmessage = (e) => {
      const order = JSON.parse(e.data);
      setOrders((old) =>
        old.map((x) => (x.order_id === order.order_id ? order : x)),
      );
      if (["CANCELLED", "DELIVERED"].includes(order.status)) events.close();
    };
    return () => events.close();
  }, [active?.order_id]);
  useEffect(() => {
    if (feed.current)
      feed.current.scrollTop =
        screen === "Genie" ? feed.current.scrollHeight : 0;
  }, [messages, pending, thread, screen, menu]);
  function go(s: string) {
    open("");
    show(s);
    setMenu(undefined);
    fail("");
  }
  function discover(c = "") {
    go("Discover");
    select(c);
    void job(async () =>
      restaurants(
        (await tool("search_restaurants", c ? { cuisine: c } : {})).restaurants,
      ),
    );
  }
  function change(name: string, args: D) {
    void job(async () => {
      setCart(
        await tool(name, { ...args, expected_cart_version: cart.cart_version }),
      );
      review(undefined);
    });
  }
  async function ask(s: string) {
    if (!s.trim() || busy) return;
    go("Genie");
    write("");
    wait(s);
    review(undefined);
    await job(async () => {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thread, text: s }),
      });
      if (!res.ok || !res.body) throw Error("Chat unavailable");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += chunk.value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          const x = JSON.parse(line);
          if (x.error) throw Error(x.error);
          if (x.tool || x.activity) activity(x.tool || x.activity);
          if (x.message) {
            // Replace the pending bubble as soon as the reply arrives, even
            // while the cart and orders are still refreshing.
            wait("");
            history((old) => [...old, { thread, body: x.message }]);
            if (x.message.preview) review(x.message.preview);
          }
        }
      }
      await refresh();
    });
  }
  function edit() {
    open("");
    modal("Preferences");
  }
  function choice(d: D) {
    return (
      <article className="dish" key={d.id}>
        <div>
          <small>
            {d.restaurant || d.veg_type} · {d.eta_minutes} min · ★ {d.rating}
          </small>
          <strong>
            {d.name}
            {d.requested > 1 ? " × " + d.requested : ""}
          </strong>
          <div>
            ₹{d.price} · Spice {d.spice_level}/5
          </div>
          <small>Allergens · {d.allergens.join(", ") || "None listed"}</small>
        </div>
        <button
          className="outline"
          disabled={busy || !d.compatible}
          onClick={() =>
            change("add_to_cart", { dish_id: d.id, quantity: d.requested ?? 1 })
          }
        >
          {d.compatible ? (
            <>
              <Plus /> Add
            </>
          ) : (
            d.reason.replaceAll("_", " ")
          )}
        </button>
      </article>
    );
  }
  function close() {
    modal("");
    setKey("");
    review(undefined);
    fail("");
  }
  const suggestions = [
    ["Spicy under ₹300", Flame],
    ["Vegetarian lunch", Leaf],
    ["Dessert under ₹200", IndianRupee],
  ] as const;
  return (
    <main>
      {drawer && (
        <button
          className="scrim"
          aria-label="Close panel"
          onClick={() => open("")}
        />
      )}
      <aside className={drawer === "nav" ? "visible" : ""}>
        <div className="brand">
          <Logo />
          Twiggy <em>Genie</em>
          <button
            className="mobile"
            aria-label="Close navigation"
            onClick={() => open("")}
          >
            <X />
          </button>
        </div>
        <button
          className="new"
          onClick={() => {
            go("Genie");
            setThread(crypto.randomUUID());
            write("");
          }}
        >
          <Plus />
          New chat
        </button>
        <nav aria-label="Workspace">
          <button
            className={screen === "Genie" ? "selected" : ""}
            onClick={() => go("Genie")}
          >
            <MessageCircle />
            Chat with Genie
          </button>
          <button
            className={screen === "Discover" ? "selected" : ""}
            onClick={() => discover()}
          >
            <Compass />
            Discover
          </button>
          <button
            className={screen === "Orders" ? "selected" : ""}
            onClick={() => go("Orders")}
          >
            <ReceiptText />
            Orders
          </button>
        </nav>
        <section className="recent">
          <label>Recent chats</label>
          {recent.length ? (
            recent
              .slice(-8)
              .reverse()
              .map((x) => (
                <button
                  key={x.thread}
                  onClick={() => {
                    setThread(x.thread);
                    go("Genie");
                  }}
                >
                  <History />
                  <span>{x.body.text}</span>
                </button>
              ))
          ) : (
            <p>Your chats will appear here.</p>
          )}
        </section>
        <nav aria-label="Settings">
          <button onClick={() => modal("Connect MCP")}>
            <Plug />
            Connect MCP
          </button>
          <button onClick={edit}>
            <SlidersHorizontal />
            Preferences
          </button>
        </nav>
        <button className="user" onClick={() => modal("Account")}>
          <span className="avatar">
            <UserRound />
          </span>
          <span>
            {p.email || "Guest profile"}
            <small>
              {p.email ? "Manage account" : "Sign in or create account"}
            </small>
          </span>
          <ChevronRight />
        </button>
      </aside>
      <section className="middle">
        <header>
          <button
            className="mobile"
            aria-label="Open navigation"
            onClick={() => open("nav")}
          >
            <Menu />
          </button>
          <button onClick={edit}>
            <MapPin className="orange" />
            {p.city}
            <ChevronDown />
          </button>
          <button className="diet" onClick={edit}>
            <Leaf />
            {diets[p.diet]}
          </button>
          <button
            className="bag"
            aria-label="Open cart"
            onClick={() => open("cart")}
          >
            <ShoppingBag />
            {count}
          </button>
        </header>
        <div className="feed" ref={feed}>
          {screen === "Genie" && (
            <div
              className={
                "inside " + (!conversation.length && !pending ? "welcome" : "")
              }
            >
              {!conversation.length && !pending && (
                <>
                  <div className="eyebrow">
                    <Sparkles />{" "}
                    {p.ai ? "Your AI food concierge" : "Guided ordering"}
                  </div>
                  <h1>
                    What are you <em>craving?</em>
                  </h1>
                  <p>Tell me your mood, budget or dietary needs.</p>
                  <div className="picks">
                    <h2>
                      {available.length ? meal + " picks" : "Explore cuisines"}
                    </h2>
                    <button onClick={() => discover()}>
                      See all <ArrowRight />
                    </button>
                  </div>
                  <div className="tiles">
                    {picks.slice(0, 3).map((c) => (
                      <button key={c} onClick={() => discover(c)}>
                        {photo(cuisines.indexOf(c))}
                        <span>
                          {c}
                          <ChevronRight />
                        </span>
                      </button>
                    ))}
                  </div>
                  {busy && !available.length ? (
                    <p role="status">Checking menus…</p>
                  ) : !available.length ? (
                    <p>
                      No compatible restaurants found. Check your preferences or
                      reset meal filters.
                    </p>
                  ) : (
                    <small className="caption">Illustrative images</small>
                  )}
                  {favourite && (
                    <button
                      onClick={() => discover(favourite.restaurant.cuisine)}
                    >
                      Explore {favourite.restaurant.cuisine} again · Based on
                      your delivered order
                    </button>
                  )}
                  <div className="chips">
                    {suggestions.map(([s, Icon]) => (
                      <button disabled={busy} key={s} onClick={() => ask(s)}>
                        <Icon />
                        {s}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {conversation.map(({ body: m }, i) => (
                <div className="turn" key={i}>
                  <div className="bubble">{m.text}</div>
                  <Logo />
                  {m.mode === "model_error" &&
                  m.reply.includes("MODEL RATE LIMITED") ? (
                    <>
                      <p role="status">
                        Genie has reached its AI request limit. Your cart is
                        unchanged. You can still browse menus and check out.
                      </p>
                      <button
                        className="outline"
                        disabled={busy}
                        onClick={() => discover()}
                      >
                        Browse menus <ArrowRight />
                      </button>
                    </>
                  ) : (
                    <p>{m.reply}</p>
                  )}
                  {m.choices?.map(choice)}
                  {m.traces?.length > 0 && (
                    <details>
                      <summary>
                        {m.traces.length} tool calls · {m.mode}
                      </summary>
                      {m.traces.map((x: string, j: number) => (
                        <small key={j}>{x.replaceAll("_", " ")}</small>
                      ))}
                    </details>
                  )}
                </div>
              ))}
              {pending && (
                <>
                  <div className="bubble">{pending}</div>
                  <p role="status">
                    {trace.replaceAll("_", " ") || "Checking your request"}…
                  </p>
                </>
              )}
              {active && (
                <button className="tracking" onClick={() => go("Orders")}>
                  <Clock3 /> {active.restaurant.name} ·{" "}
                  {active.status.replaceAll("_", " ")} <ChevronRight />
                </button>
              )}
            </div>
          )}
          {screen === "Discover" && (
            <div className="inside section">
              {menu ? (
                <>
                  <button onClick={() => setMenu(undefined)}>
                    <ArrowLeft /> Restaurants
                  </button>
                  <h2>{menu.restaurant.name}</h2>
                  {menu.dishes.map(choice)}
                </>
              ) : (
                <>
                  <h1>Discover</h1>
                  <div className="chips">
                    {["", ...cuisines].map((c) => (
                      <button
                        key={c}
                        className={filter === c ? "selected" : ""}
                        disabled={busy}
                        onClick={() => discover(c)}
                      >
                        {c || "All"}
                      </button>
                    ))}
                  </div>
                  {busy ? (
                    <p>Finding restaurants…</p>
                  ) : !list.length ? (
                    <p>No matching restaurants for your current preferences.</p>
                  ) : (
                    list.map((r) => (
                      <button
                        className="place"
                        key={r.id}
                        onClick={() =>
                          job(async () =>
                            setMenu(
                              await tool("get_menu", { restaurant_id: r.id }),
                            ),
                          )
                        }
                      >
                        {photo(Math.max(0, cuisines.indexOf(r.cuisine)))}
                        <div>
                          <strong>{r.name}</strong>
                          <small>
                            {r.cuisine} · ★ {r.rating}
                          </small>
                          <small>
                            From ₹{r.min_price} · from {r.eta_minutes} min
                          </small>
                        </div>
                        <ChevronRight />
                      </button>
                    ))
                  )}
                </>
              )}
            </div>
          )}
          {screen === "Orders" && (
            <div className="inside section">
              <h1>Orders</h1>
              {!orders.length && (
                <p>Your orders will appear here after checkout.</p>
              )}
              {orders.map((o) => (
                <article key={o.order_id} className="order">
                  <strong>
                    {o.restaurant.name} · ₹{o.total}
                  </strong>
                  <p>
                    {o.items
                      .map((x: D) => x.quantity + " × " + x.name)
                      .join(", ")}
                  </p>
                  <small>
                    {new Date(o.placed_at).toLocaleString()} · {o.eta_minutes}{" "}
                    min ETA
                  </small>
                  <p aria-live="polite">{o.status.replaceAll("_", " ")}</p>
                  {o.status !== "CANCELLED" && (
                    <progress
                      aria-label="Order progress"
                      max={5}
                      value={
                        [
                          "PLACED",
                          "ACCEPTED",
                          "PREPARING",
                          "OUT_FOR_DELIVERY",
                          "DELIVERED",
                        ].indexOf(o.status) + 1
                      }
                    />
                  )}{" "}
                  {o.can_cancel && (
                    <button
                      onClick={() =>
                        job(async () => {
                          await tool("cancel_order", { order_id: o.order_id });
                          await refresh();
                        })
                      }
                    >
                      Cancel order
                    </button>
                  )}
                  {o.status === "DELIVERED" && (
                    <button onClick={() => discover(o.restaurant.cuisine)}>
                      Find similar food
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
        {screen === "Genie" && (
          <footer>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
            >
              <input
                aria-label="Message Genie"
                placeholder="Ask Genie what to eat…"
                value={input}
                onChange={(e) => write(e.target.value)}
              />
              <button
                disabled={!input.trim() || busy}
                aria-label="Send message"
              >
                <ArrowUp />
              </button>
            </form>
            <small>
              Simulated orders · Check listed allergens before ordering
            </small>
          </footer>
        )}
      </section>
      <section className={"cart " + (drawer === "cart" ? "visible" : "")}>
        <header>
          <ShoppingBag />
          Your cart <span>{count}</span>
          <button
            className="bag"
            aria-label="Close cart"
            onClick={() => open("")}
          >
            <X />
          </button>
        </header>
        {!count ? (
          <div className="empty">
            <div className="illustration">
              <ShoppingBag />
              <Sparkles />
            </div>
            <h2>Your cart is empty</h2>
            <p>
              Explore a menu or ask Genie
              <br /> to find your next meal.
            </p>
            <button onClick={() => discover()}>
              Browse restaurants <ArrowRight />
            </button>
          </div>
        ) : (
          <div className="lines">
            <h2>{cart.restaurant.name}</h2>
            <small>
              {cart.eta_minutes} min delivery · {p.address || p.city}
            </small>
            {cart.items.map((x: D) => (
              <article key={x.id}>
                <strong>{x.name}</strong>
                <small>{x.allergens.join(", ") || "No allergens listed"}</small>
                <div className="qty">
                  <button
                    aria-label={"Decrease " + x.name}
                    disabled={busy}
                    onClick={() =>
                      change(
                        x.quantity === 1
                          ? "remove_cart_item"
                          : "update_cart_item",
                        {
                          cart_item_id: x.id,
                          ...(x.quantity > 1 && { quantity: x.quantity - 1 }),
                        },
                      )
                    }
                  >
                    <Minus />
                  </button>
                  {x.quantity}
                  <button
                    disabled={busy}
                    aria-label={"Increase " + x.name}
                    onClick={() =>
                      change("update_cart_item", {
                        cart_item_id: x.id,
                        quantity: x.quantity + 1,
                      })
                    }
                  >
                    <Plus />
                  </button>
                  <b>₹{x.line_total}</b>
                </div>
              </article>
            ))}
            <button onClick={() => change("clear_cart", { approved: true })}>
              Clear cart
            </button>
          </div>
        )}
        <div className="totals">
          <div>
            <span>Budget</span>
            <b>
              ₹{cart.total} / ₹{cart.budget ?? p.budget}
            </b>
          </div>
          <progress
            aria-label="Budget used"
            value={cart.total}
            max={cart.budget ?? p.budget}
          />
          {!count && Object.keys(cart.constraints ?? {}).length > 0 && (
            <button onClick={() => change("clear_cart", { approved: true })}>
              Reset meal filters
            </button>
          )}
          {cart.error && <small>{cart.error.replaceAll("_", " ")}</small>}
          {!!count && (
            <>
              <div>
                <strong>Total</strong>
                <strong>₹{cart.total}</strong>
              </div>
              <button
                className="primary"
                disabled={busy || !!cart.error}
                onClick={() => ask("Preview order")}
              >
                Review order <ArrowRight />
              </button>
            </>
          )}
        </div>
      </section>
      {(preview || dialog) && (
        <div className="overlay" onClick={close}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label={dialog || "Review order"}
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              {dialog || "Review order"}
              <button aria-label="Close" onClick={close}>
                <X />
              </button>
            </header>
            {preview && (
              <>
                <h2>{preview.restaurant.name}</h2>
                <p>
                  {preview.delivery_address} · {preview.eta_minutes} min
                </p>
                {preview.items.map((x: D) => (
                  <p key={x.id}>
                    {x.quantity} × {x.name} · ₹{x.line_total}
                  </p>
                ))}
                <h2>Total ₹{preview.total}</h2>
                {preview.requires_additional_confirmation && (
                  <p>Orders above ₹2,000 require two approvals.</p>
                )}
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    ask(
                      preview.again ? "Confirm again" : "Yes, place the order",
                    )
                  }
                >
                  {preview.again ? "Confirm again" : "Yes, place the order"}
                  <Check />
                </button>
              </>
            )}
            {dialog === "Preferences" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void job(async () => {
                    if (f.get("address") && (!f.get("lat") || !f.get("lng")))
                      throw Error("Include both delivery coordinates");
                    const coords = f.get("address")
                      ? {
                          address: f.get("address"),
                          lat: Number(f.get("lat")),
                          lng: Number(f.get("lng")),
                        }
                      : {};
                    profile(
                      await api(
                        "profile",
                        {
                          city: f.get("city"),
                          budget: Number(f.get("budget")),
                          diet: f.get("diet"),
                          allergens: String(f.get("allergens"))
                            .split(",")
                            .map((x) => x.trim())
                            .filter(Boolean),
                          ...coords,
                        },
                        "PATCH",
                      ),
                    );
                    await refresh();
                    close();
                    go("Genie");
                  });
                }}
              >
                <label>
                  City
                  <select name="city" defaultValue={p.city}>
                    {cities.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Diet
                  <select name="diet" defaultValue={p.diet}>
                    {Object.entries(diets).map(([k, v]) => (
                      <option value={k} key={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Allergens, separated by commas
                  <input
                    name="allergens"
                    defaultValue={p.allergens.join(", ")}
                  />
                </label>
                <label>
                  Budget in ₹
                  <input
                    name="budget"
                    required
                    type="number"
                    min={1}
                    defaultValue={p.budget}
                  />
                </label>
                <details>
                  <summary>Delivery address · defaults to city centre</summary>
                  <label>
                    Address
                    <input name="address" defaultValue={p.address} />
                  </label>
                  {["lat", "lng"].map((x) => (
                    <label key={x}>
                      {x === "lat" ? "Latitude" : "Longitude"}
                      <input
                        name={x}
                        type="number"
                        step="any"
                        defaultValue={p[x]}
                      />
                    </label>
                  ))}
                </details>
                <small>
                  Clear the cart before changing preferences. Allergen lists do
                  not establish cross-contact safety.
                </small>
                <button className="primary" disabled={busy}>
                  Save preferences
                </button>
              </form>
            )}
            {dialog === "Account" &&
              (p.email ? (
                <button
                  onClick={() =>
                    job(async () => {
                      await api("logout", {});
                      location.reload();
                    })
                  }
                >
                  Sign out
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const credentials = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    void job(async () => {
                      await api(mode, { ...credentials, profile: defaults });
                      location.reload();
                    });
                  }}
                >
                  <p>
                    Signing in starts a separate cart from this guest session.
                  </p>
                  <label>
                    Email
                    <input type="email" name="email" required />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      name="password"
                      required
                      minLength={10}
                    />
                  </label>
                  <button className="primary">
                    {mode === "login" ? "Sign in" : "Create account"}
                  </button>
                  <button
                    type="button"
                    onClick={() => login(mode === "login" ? "signup" : "login")}
                  >
                    {mode === "login"
                      ? "Create an account"
                      : "Use existing account"}
                  </button>
                </form>
              ))}
            {dialog === "Connect MCP" && (
              <>
                <p>
                  Use Streamable HTTP with {location.origin}/mcp and a bearer
                  token. Keep your token private. It grants access to your cart
                  and orders for 24 hours.
                </p>
                {key && (
                  <textarea aria-label="Access token" value={key} readOnly />
                )}
                <button
                  className="primary"
                  onClick={() =>
                    job(async () => setKey((await api("mcp/tokens", {})).token))
                  }
                >
                  Generate access token
                </button>
                <button
                  onClick={() =>
                    job(async () => {
                      await api("mcp/tokens", undefined, "DELETE");
                      setKey("");
                    })
                  }
                >
                  Revoke other sessions
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {error && (
        <button className="error" role="alert" onClick={() => fail("")}>
          {error}
          <X />
        </button>
      )}
    </main>
  );
}
