import { X509Certificate } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Build a clean upload directory. Never copy the workspace or .local tree.
const files = [
  "package.json",
  "pnpm-lock.yaml",
  "tsconfig.json",
  "next.config.mjs",
  "vercel.json",
  ".vercelignore",
  "public/food.png",
  "src/app/api/[...path]/route.ts",
  "src/app/mcp/route.ts",
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/app/style.css",
  "src/auth.ts",
  "src/chat.ts",
  "src/commerce.ts",
  "src/contracts.ts",
  "src/db.ts",
  "src/mcp.ts",
  "src/model.ts",
  "src/supabase.ts",
];
const cert = new X509Certificate(readFileSync(".local/supabase-root-2021.crt"));
if (
  !cert.ca ||
  cert.fingerprint256 !==
    "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA"
)
  throw Error("Check the Supabase root certificate before staging");
const dir = mkdtempSync(".local/twiggy-build-");
for (const file of files) {
  const dest = join(dir, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, readFileSync(file));
}
mkdirSync(join(dir, "certs"));
writeFileSync(join(dir, "certs/supabase.crt"), cert.toString());
console.log(dir);
