import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";
import { db } from "./db";
import { identity } from "./auth";
import { run } from "./commerce";
import { specs, names, type Tool } from "./contracts";
const dish = z.looseObject({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  allergens: z.array(z.string()),
  compatible: z.boolean(),
  eta_minutes: z.number(),
});
const cart = z.looseObject({
  items: z.array(dish.extend({ quantity: z.number() })),
  cart_version: z.number(),
  total: z.number(),
  budget: z.number(),
});
const order = z.looseObject({
  order_id: z.string(),
  status: z.string(),
  total: z.number(),
});
const outputs: Partial<Record<Tool, z.ZodObject<any>>> = {
  search_restaurants: z.object({
    restaurants: z.array(
      z.looseObject({
        id: z.string(),
        name: z.string(),
        eta_minutes: z.number(),
        rating: z.number(),
      }),
    ),
    count: z.number(),
  }),
  get_menu: z.object({
    restaurant: z.looseObject({ id: z.string() }),
    dishes: z.array(dish),
  }),
  preview_order: cart.extend({
    confirmation_id: z.string(),
    expires_at: z.string(),
    requires_additional_confirmation: z.boolean(),
  }),
  place_order: z.looseObject({
    total: z.number(),
    order_id: z.string().optional(),
    status: z.string().optional(),
    requires_additional_confirmation: z.boolean().optional(),
  }),
  list_orders: z.object({ orders: z.array(order) }),
  track_order: order,
  cancel_order: order,
};
export function safe(e: unknown) {
  return e instanceof z.ZodError
    ? "INVALID_INPUT"
    : e instanceof Error && /^[A-Z_]{3,60}$/.test(e.message)
      ? e.message
      : "SERVICE_UNAVAILABLE";
}
export const info = { name: "twiggy-genie", version: "0.1.0" };
export async function serve(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && origin !== (process.env.APP_ORIGIN || new URL(req.url).origin))
    return new Response(null, { status: 403 });
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token)
    return new Response(null, {
      status: 401,
      headers: { "WWW-Authenticate": "Bearer" },
    });
  try {
    await (await db()).tx((q) => identity(q, token));
  } catch {
    return new Response(null, { status: 401 });
  }
  const server = new McpServer(info);
  for (const name of names) {
    const description =
      (
        {
          place_order:
            "Only after explicit human yes to the current preview. If additional approval requested, ask again before retrying with additional_confirmation.",
          preview_order:
            "Validate cart, return final details and expiring confirmation_id. Show the full preview to the user.",
          set_cart_constraints:
            "Tighten per-cart restrictions before selecting food. Amounts are INR.",
          add_to_cart: "Add a real menu dish_id. Respect user intent.",
          get_menu: "Read actual menu. Only recommend compatible items.",
        } as Partial<Record<Tool, string>>
      )[name] || name.replaceAll("_", " ");
    server.registerTool(
      name,
      {
        description,
        inputSchema: specs[name] as z.ZodObject<any>,
        outputSchema: outputs[name] ?? cart,
      },
      async (args) => {
        try {
          const result = await run(token, name, args);
          return {
            structuredContent: result,
            content: [{ type: "text" as const, text: JSON.stringify(result) }],
          };
        } catch (e) {
          return {
            isError: true,
            content: [{ type: "text" as const, text: safe(e) }],
          };
        }
      },
    );
  }
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(req);
}
export async function client(
  token: string,
  origin = process.env.APP_ORIGIN || "http://localhost:3000",
) {
  const c = new Client(info);
  await c.connect(
    new StreamableHTTPClientTransport(new URL("/mcp", origin), {
      requestInit: { headers: { Authorization: "Bearer " + token } },
    }),
  );
  return {
    list: () => c.listTools(),
    close: () => c.close(),
    call: async (name: Tool, args: Record<string, unknown> = {}) => {
      const result = await c.callTool({ name, arguments: args });
      if (result.isError || !result.structuredContent)
        throw Error(String((result.content as any)?.[0]?.text || "TOOL_ERROR"));
      return result.structuredContent as Record<string, any>;
    },
  };
}
