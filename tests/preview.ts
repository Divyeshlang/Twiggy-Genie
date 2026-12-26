import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

// Pin test credentials to a specific immutable Preview deployment.
export const previewOrigin =
  "https://twiggy-genie-g32pp7260-divyesh-workspace.vercel.app";

export const recoveryOrigin =
  "https://twiggy-genie-f8ap28gp2-divyesh-workspace.vercel.app";
export async function previewSession(recovery = false) {
  const url = recovery ? recoveryOrigin : previewOrigin;
  const anonymous = await fetch(url + "/api/health", {
    redirect: "manual",
  });
  const location = new URL(anonymous.headers.get("location") ?? "/", url);
  if (
    anonymous.status !== 302 ||
    location.origin !== "https://vercel.com" ||
    location.pathname !== "/sso-api"
  )
    throw Error("Expected protected Vercel Preview");
  const env = { ...process.env, VERCEL_TELEMETRY_DISABLED: "1" };
  for (const key of ["DATABASE_URL", "GROQ_API_KEY", "OPENAI_API_KEY"])
    Reflect.deleteProperty(env, key);
  const res = spawnSync(
    process.execPath,
    [
      resolve(".local/vercel-cli/node_modules/vercel/dist/vc.js"),
      "curl",
      "/api/health",
      "--deployment",
      url,
      "--scope",
      "divyesh-workspace",
      "--",
      "--silent",
      "--header",
      "x-vercel-set-bypass-cookie: true",
      "--dump-header",
      "-",
      "--output",
      process.platform === "win32" ? "NUL" : "/dev/null",
    ],
    { encoding: "utf8", windowsHide: true, env, timeout: 45000 },
  );
  const value = res.stdout?.match(
    /^set-cookie:\s*_vercel_jwt=([^;\s]+)/im,
  )?.[1];
  if (res.status !== 0 || !value) throw Error("Preview sign-in failed");
  const check = await fetch(url + "/api/health", {
    headers: { Cookie: "_vercel_jwt=" + value },
    redirect: "error",
  });
  if (!check.ok || !(await check.json()).ok)
    throw Error("Preview session rejected");
  return value;
}
