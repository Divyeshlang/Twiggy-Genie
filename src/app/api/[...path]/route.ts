import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "../../../db";
import {
  account,
  profile,
  identity,
  login,
  hash,
  issue,
  check,
  settings,
} from "../../../auth";
import { client, safe } from "../../../mcp";
import { names, type Tool } from "../../../contracts";
import { chat } from "../../../chat";
import { selectedModel } from "../../../model";
const json = (o: unknown, status = 200) =>
  NextResponse.json(o, { status, headers: { "Cache-Control": "no-store" } });
const limits = new Map<string, number>();
async function api(req: NextRequest) {
  const path = req.nextUrl.pathname.slice(5),
    method = req.method,
    post = method === "POST";
  try {
    if (path === "health") return json({ ok: true });
    if (path === "ready") return json({ restaurants: (await db()).rs.length });
    if (
      method !== "GET" &&
      req.headers.get("origin") &&
      req.headers.get("origin") !==
        (process.env.APP_ORIGIN || req.nextUrl.origin)
    )
      return json({ code: "ORIGIN_DENIED" }, 403);
    const raw = method === "GET" ? "" : await req.text();
    if (raw.length > 20000) return json({ code: "INPUT_TOO_LARGE" }, 413);
    const body = raw ? JSON.parse(raw) : {};
    if (!body || typeof body !== "object" || Array.isArray(body))
      return json({ code: "INVALID_INPUT" }, 400);
    if (post && ["eval/token", "signup", "login", "guest"].includes(path)) {
      const key = String(Math.floor(Date.now() / 60000));
      if (!limits.has(key)) limits.clear();
      limits.set(key, (limits.get(key) || 0) + 1);
      if (limits.get(key)! > 180) return json({ code: "RATE_LIMITED" }, 429);
      if (path === "eval/token")
        return json({ token: await account(profile.parse(body)) });
      const token =
        path === "guest"
          ? await account(profile.parse(body), undefined, true)
          : await account(
              path === "signup" ? profile.parse(body.profile) : null,
              login.parse(body),
            );
      const res = json({ ok: true });
      res.cookies.set("twiggy", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: (process.env.APP_ORIGIN || req.url).startsWith("https:"),
        path: "/",
        maxAge: path === "guest" ? 86400 : 604800,
      });
      return res;
    }
    const token =
      req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1] ||
      req.cookies.get("twiggy")?.value;
    check(token, "AUTH_REQUIRED");
    if (
      !token.startsWith("web_") &&
      ["profile", "conversations", "mcp/tokens", "logout"].includes(path)
    )
      return json({ code: "WEB_SESSION_REQUIRED" }, 403);
    const d = await db(),
      owner = await d.tx((q) => identity(q, token));
    if (post && path === "logout") {
      await d.tx((q) =>
        q("delete from twiggy.tokens where digest=$1", [hash(token)]),
      );
      const r = json({ ok: true });
      r.cookies.delete("twiggy");
      return r;
    }
    if (path === "profile") {
      if (method === "PATCH") {
        const data = ("address" in body ? settings : profile).parse(body);
        await d.tx(async (q) => {
          const [row] = await q<{ cart: { items: object } }>(
            "select cart from twiggy.accounts where id=$1 for update",
            [owner],
          );
          check(!Object.keys(row.cart.items).length, "CLEAR_CART_FIRST");
          await q(
            "update twiggy.accounts set profile=$1::text::jsonb,preview=null,cart=jsonb_set(jsonb_set(cart,'{limits}','{}'),'{version}',to_jsonb((cart->>'version')::int+1)) where id=$2",
            [JSON.stringify(data), owner],
          );
        });
      }
      const [u] = await d.tx((q) =>
        q<{ profile: object; email: string }>(
          "select profile,email from twiggy.accounts where id=$1",
          [owner],
        ),
      );
      return json({
        ...u.profile,
        email: u.email,
        ai: !!selectedModel(),
      });
    }
    if (path === "mcp/tokens" && post)
      return json({ token: await d.tx((q) => issue(q, owner)) });
    if (path === "mcp/tokens" && method === "DELETE") {
      await d.tx((q) =>
        q("delete from twiggy.tokens where owner=$1 and digest<>$2", [
          owner,
          hash(token),
        ]),
      );
      return json({ ok: true });
    }
    if (path === "chat" && post) return await chat(token, owner, body);
    if (path === "conversations")
      return json(
        await d.tx((q) =>
          q(
            "select thread,body - 'preview' - 'pending' as body from twiggy.messages where owner=$1 order by seq desc limit 100",
            [owner],
          ),
        ),
      );
    const [root, id, action] = path.split("/");
    let args: Record<string, unknown> = { ...body };
    let tool: Tool | undefined;
    if (path.startsWith("tools/") && post && names.includes(id as Tool))
      tool = id as Tool;
    if (root === "restaurants" && method === "GET") {
      args = Object.fromEntries(
        [...req.nextUrl.searchParams].map(([k, v]) => [
          k,
          /^(min_|max_|limit|offset)/.test(k)
            ? Number(v)
            : v === "true"
              ? true
              : v === "false"
                ? false
                : v,
        ]),
      );
      tool = id ? "get_menu" : "search_restaurants";
      if (id) args.restaurant_id = id;
    }
    if (root === "cart") {
      if (path === "cart")
        tool =
          method === "GET"
            ? "view_cart"
            : method === "DELETE"
              ? "clear_cart"
              : undefined;
      if (id === "items" && post && !action) tool = "add_to_cart";
      if (id === "items" && action) {
        args.cart_item_id = action;
        tool =
          method === "DELETE"
            ? "remove_cart_item"
            : method === "PATCH"
              ? "update_cart_item"
              : undefined;
      }
      if (id === "replace" && post) tool = "replace_cart_item";
    }
    if (root === "orders") {
      if (!id)
        tool = post
          ? "place_order"
          : method === "GET"
            ? "list_orders"
            : undefined;
      else if (id === "preview" && post) tool = "preview_order";
      else {
        args.order_id = id;
        tool =
          post && action === "cancel"
            ? "cancel_order"
            : method === "GET"
              ? "track_order"
              : undefined;
      }
    }
    if (!tool) return json({ code: "NOT_FOUND" }, 404);
    const c = await client(token);
    if (root === "orders" && action === "events" && method === "GET") {
      return new Response(
        new ReadableStream({
          async start(ctrl) {
            try {
              let prev = "";
              while (!req.signal.aborted) {
                const data = await c.call("track_order", args);
                if (data.status !== prev) {
                  ctrl.enqueue(
                    new TextEncoder().encode(
                      "data: " + JSON.stringify(data) + "\n\n",
                    ),
                  );
                  prev = data.status;
                }
                if (["DELIVERED", "CANCELLED"].includes(prev)) break;
                await new Promise((r) => setTimeout(r, 5000));
              }
            } finally {
              await c.close();
              if (!req.signal.aborted) ctrl.close();
            }
          },
        }),
        {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-store",
          },
        },
      );
    }
    try {
      return json(await c.call(tool, args));
    } finally {
      await c.close();
    }
  } catch (e) {
    const code = e instanceof SyntaxError ? "INVALID_INPUT" : safe(e);
    return json(
      { code },
      code === "AUTH_REQUIRED"
        ? 401
        : code.includes("NOT_FOUND")
          ? 404
          : code === "SERVICE_UNAVAILABLE"
            ? 503
            : code === "INVALID_INPUT"
              ? 400
              : 422,
    );
  }
}
export { api as GET, api as POST, api as PATCH, api as DELETE };
