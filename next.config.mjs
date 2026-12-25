const bootstrap = [
  "./db/001.sql",
  "./data/twiggy_genie_v1/restaurants.json",
  "./data/twiggy_genie_v1/dishes.json",
];
export default {
  serverExternalPackages: [
    "@electric-sql/pglite",
    "postgres",
    "@modelcontextprotocol/sdk",
  ],
  outputFileTracingIncludes: { "/api/**": bootstrap, "/mcp": bootstrap },
  experimental: { cpus: 2 },
  devIndicators: false,
};
