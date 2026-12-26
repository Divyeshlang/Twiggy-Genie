import { readFileSync } from "node:fs";

// Strip terminal paste wrappers and dashboard formatting only on setup input.
// Never normalize the actual database password or runtime connection string.
export function parseSetupUri(input: string): URL {
  const raw = input
    .replace(/\x1b\[(?:200|201)~/g, "")
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, "")
    .trim()
    .replace(/^DATABASE_URL\s*=\s*/i, "")
    .replace(/^(["'`])([\s\S]*)\1$/, "$2")
    .trim();
  if (!raw || raw === "\x16") throw Error("EMPTY_PASTE");
  if (!/^postgres(ql)?:\/\//i.test(raw)) throw Error("INVALID_DATABASE_URL");
  // Only replace a whole userinfo placeholder. Do this before URL parsing so
  // neither bracket syntax nor URL encoding can affect authority parsing.
  const credentials = raw.match(
    /^(postgres(?:ql)?:\/\/)([^:@/?#\s]+):\s*(?:\[YOUR-(?:DATABASE-)?PASSWORD\]|%5BYOUR-(?:DATABASE-)?PASSWORD%5D)\s*@/i,
  );
  if (!credentials) throw Error("MISSING_PLACEHOLDER");
  const tail = raw.slice(credentials[0].length);
  if (tail.includes("#")) throw Error("UNSUPPORTED_FRAGMENT");
  const parts = tail.match(/^([^@/?#\s]+)\s*(\/[^?]*)?(\?.*)?$/);
  if (!parts) throw Error("INVALID_DATABASE_URL");
  let path: string;
  try {
    path = decodeURIComponent(parts[2] ?? "").trim();
  } catch {
    throw Error("INVALID_DATABASE_PATH");
  }
  // Accept only the postgres database, even when pasted with a final slash.
  // Validate before URL can silently resolve dot segments to a different path.
  if (!/^\/\s*postgres\s*\/?$/.test(path)) throw Error("INVALID_DATABASE_PATH");
  const normalized =
    credentials[1] +
    credentials[2] +
    ":placeholder@" +
    parts[1] +
    "/postgres" +
    (parts[3] ?? "");
  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    throw Error("INVALID_DATABASE_URL");
  }
  if (!/^[a-z0-9-]+\.pooler\.supabase\.com$/i.test(url.hostname))
    throw Error("INVALID_POOLER_HOST");
  if (url.port !== "5432") throw Error("INVALID_POOLER_PORT");
  if (!/^postgres\.[a-z0-9]{20}$/.test(url.username))
    throw Error("INVALID_POOLER_USER");
  if (url.pathname !== "/postgres" || url.hash)
    throw Error("INVALID_DATABASE_PATH");
  if (url.search && !/^\?sslmode=(require|verify-full)$/.test(url.search))
    throw Error("UNSUPPORTED_OPTIONS");
  url.search = "";
  url.password = "[YOUR-DATABASE-PASSWORD]";
  return url;
}

// Session mode uses IPv4 and preserves the database role between transactions.
export function supabaseTarget(raw: string, setup = false) {
  if (setup) return parseSetupUri(raw);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw Error("INVALID_DATABASE_URL");
  }
  const host = url.hostname.toLowerCase();
  if (!host.endsWith(".supabase.com") && !host.endsWith(".supabase.co"))
    return null;
  if (
    !/^postgres(ql)?:$/.test(url.protocol) ||
    !/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(host) ||
    url.port !== "5432" ||
    url.pathname !== "/postgres" ||
    url.hash ||
    url.search ||
    !url.password ||
    !/^twiggy_app\.[a-z0-9]{20}$/.test(url.username)
  )
    throw Error("EXPECTED_SUPABASE_SESSION_POOLER");
  return url;
}

export function secureOptions(target: URL) {
  const cert =
    process.env.TWIGGY_HOSTED === "1"
      ? "certs/supabase.crt"
      : process.env.SUPABASE_CA_FILE;
  return {
    prepare: false,
    max: 3,
    connect_timeout: 12,
    idle_timeout: 20,
    onnotice: () => {},
    ssl: {
      servername: target.hostname,
      rejectUnauthorized: true,
      ...(cert ? { ca: readFileSync(cert, "utf8") } : {}),
    },
  };
}
