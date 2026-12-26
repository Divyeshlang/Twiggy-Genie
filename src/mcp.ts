import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";
import { dish as menuDish, restaurant } from "./db";
import { diet } from "./auth";
import { authorizeRequest } from "./commerce";
import { specs, names, type Tool } from "./contracts";
const summary = restaurant.omit({ description: true }).strict();
// Nonempty codes keep the null branch explicit in the SDK's draft-07 schema.
const conflictCode = z.union([z.string().min(1), z.null()]);
const dish = menuDish.strict().extend({
  compatible: z.boolean(),
  eta_minutes: z.number(),
  reason: conflictCode,
});
const cart = z.strictObject({
  items: z.array(
    dish.extend({
      quantity: z.number(),
      cart_item_id: z.string(),
      line_total: z.number(),
    }),
  ),
  restaurant: summary.nullable(),
  cart_version: z.number(),
  total: z.number(),
  subtotal: z.number(),
  budget: z.number(),
  remaining_budget: z.number(),
  eta_minutes: z.number(),
  constraints: z.strictObject({
    diet: diet.optional(),
    budget: z.number().optional(),
    allergens: z.array(z.string()).optional(),
    max_eta_minutes: z.number().optional(),
  }),
  error: conflictCode,
  checkout_eligible: z.boolean(),
});
const placed = cart.extend({
  order_id: z.string(),
  placed_at: z.string(),
  status: z.string(),
});
const order = placed.extend({
  delivery_address: z.string(),
  can_cancel: z.boolean(),
});
const outputs: Partial<Record<Tool, z.ZodObject<any>>> = {
  search_restaurants: z.object({
    restaurants: z.array(
      summary.extend({
        distance_km: z.number(),
        matching_count: z.number(),
        min_price: z.number(),
        eta_minutes: z.number(),
      }),
    ),
    count: z.number(),
  }),
  get_menu: z.object({
    restaurant: summary,
    dishes: z.array(dish),
  }),
  preview_order: cart.extend({
    delivery_address: z.string(),
    confirmation_id: z.string(),
    expires_at: z.string(),
    requires_additional_confirmation: z.boolean(),
  }),
  // A high-value first approval returns only the challenge and total.
  place_order: placed.partial().extend({
    total: z.number(),
    code: z.literal("ADDITIONAL_CONFIRMATION_REQUIRED").optional(),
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
  let invoke: Awaited<ReturnType<typeof authorizeRequest>>;
  try {
    invoke = await authorizeRequest(token);
  } catch {
    return new Response(null, { status: 401 });
  }
  const server = new McpServer(info);
  const guide =
    "Use search_restaurants and get_menu to find compatible dishes. Respect dietary limits and budget. Show the full preview_order result before requesting explicit approval. Only then call place_order. Ask again if additional confirmation is required. Orders are simulated.";
  server.registerResource(
    "ordering-guide",
    "twiggy://guide/ordering",
    {
      mimeType: "text/plain",
      description: "How to review and approve a simulated order.",
    },
    (uri) => ({
      contents: [{ uri: uri.href, mimeType: "text/plain", text: guide }],
    }),
  );
  server.registerPrompt(
    "review-cart",
    { description: "Review the current cart without placing an order." },
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: "Use view_cart to summarize my items, total and remaining budget. Flag any conflicts. Do not change my cart or place an order.",
          },
        },
      ],
    }),
  );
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
          const result = await invoke(name, args);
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
  origin = process.env.APP_ORIGIN ||
    (process.env.TWIGGY_HOSTED === "1"
      ? "https://twiggy.internal.invalid"
      : "http://localhost:3000"),
) {
  const c = new Client(info);
  await c.connect(
    new StreamableHTTPClientTransport(new URL("/mcp", origin), {
      requestInit: { headers: { Authorization: "Bearer " + token } },
      // A private preview's outer sign-in session belongs to the browser.
      // Dispatch internal HTTP requests directly to the same MCP handler.
      // No Vercel cookies or privileged headers need to be forwarded.
      ...(process.env.TWIGGY_HOSTED === "1" && {
        fetch: async (url: string | URL, init?: RequestInit) => {
          const request = new Request(url, init);
          if (
            new URL(request.url).pathname !== "/mcp" ||
            request.method !== "POST"
          )
            return new Response(null, { status: 405 });
          return serve(request);
        },
      }),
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
