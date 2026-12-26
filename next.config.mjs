import { existsSync } from "node:fs";
const hosted = existsSync(new URL("./certs/supabase.crt", import.meta.url));
const bootstrap = hosted
  ? ["./certs/supabase.crt"]
  : [
      "./db/001.sql",
      "./data/twiggy_genie_v1/restaurants.json",
      "./data/twiggy_genie_v1/dishes.json",
    ];
export default {
  // Only this non-secret build flag may be inlined by Next.
  ...(hosted && { env: { TWIGGY_HOSTED: "1" } }),
  serverExternalPackages: [
    "@electric-sql/pglite",
    "postgres",
    "@modelcontextprotocol/sdk",
  ],
  outputFileTracingIncludes: { "/api/**": bootstrap, "/mcp": bootstrap },
  experimental: { cpus: 2 },
  devIndicators: false,
};
