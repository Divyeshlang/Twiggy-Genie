import { readFileSync } from "node:fs";

// Session mode uses IPv4 and preserves the database role between transactions.
export function supabaseTarget(raw: string, setup = false) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw Error("INVALID_DATABASE_URL");
  }
  const host = url.hostname.toLowerCase();
  if (
    !setup &&
    !host.endsWith(".supabase.com") &&
    !host.endsWith(".supabase.co")
  )
    return null;
  if (
    !/^postgres(ql)?:$/.test(url.protocol) ||
    !/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(host) ||
    url.port !== "5432" ||
    url.pathname !== "/postgres" ||
    url.hash ||
    url.search ||
    !url.password ||
    !(setup ? /^postgres\.[a-z0-9]{20}$/ : /^twiggy_app\.[a-z0-9]{20}$/).test(
      url.username,
    )
  )
    throw Error("EXPECTED_SUPABASE_SESSION_POOLER");
  return url;
}

export function secureOptions(target: URL) {
  const cert = process.env.SUPABASE_CA_FILE;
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
