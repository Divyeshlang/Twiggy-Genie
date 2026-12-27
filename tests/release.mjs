// Read-only local release check. Never log matching content.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import assert from "node:assert/strict";

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const forbidden =
  /(?:^|\/)(?:\.env(?!\.example$)(?:\..*)?|\.local\/|data\/twiggy_genie_v1\/|[^/]+\.(?:pem|pfx|key|dpapi)$)/;
const patterns =
  /(?:AIza[A-Za-z0-9_-]{35}|AQ\.[A-Za-z0-9_.-]{40,}|gsk_[A-Za-z0-9]{24,}|sk-(?:proj-)?[A-Za-z0-9_-]{32,}|(?:web|mcp)_[A-Za-z0-9_-]{43}\b|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{35,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|postgres(?:ql)?:\/\/[^\s:/]+:[^@\s]+@)/;
let inspected = 0;
function check(data) {
  inspected++;
  if (
    patterns.test(data) ||
    [
      process.env.GROQ_API_KEY,
      process.env.OPENAI_API_KEY,
      process.env.GEMINI_API_KEY,
      process.env.DATABASE_URL,
    ].some((value) => value?.length >= 12 && data.includes(value))
  )
    throw Error(
      "Potential credential detected. Review privately before release.",
    );
}
const files = git("ls-files", "-z").split("\0").filter(Boolean);
for (const file of files) {
  assert.ok(!forbidden.test(file), "Private file tracked");
  check(readFileSync(file, "latin1"));
}
const history = git("rev-list", "--objects", "--all").trim().split("\n");
for (const entry of history)
  assert.ok(
    !forbidden.test(entry.slice(entry.indexOf(" ") + 1)),
    "Private path in history",
  );
const batch = execFileSync("git", ["cat-file", "--batch"], {
  input: history.map((line) => line.split(" ")[0]).join("\n") + "\n",
  maxBuffer: 128 * 1024 * 1024,
});
check(batch.toString("latin1"));
for (const file of readdirSync(".next/static", {
  recursive: true,
  withFileTypes: true,
})) {
  if (file.isFile())
    check(readFileSync(resolve(file.parentPath, file.name), "latin1"));
}
for (const route of ["mcp", "api/[...path]"]) {
  const trace = ".next/server/app/" + route + "/route.js.nft.json";
  const paths = JSON.parse(readFileSync(trace, "utf8")).files.map((f) =>
    resolve(dirname(trace), f),
  );
  for (const required of [
    "db/001.sql",
    "data/twiggy_genie_v1/restaurants.json",
    "data/twiggy_genie_v1/dishes.json",
  ]) {
    assert.ok(
      existsSync(required) && paths.includes(resolve(required)),
      route + " missing " + required,
    );
  }
}
console.log(
  JSON.stringify({
    trackedFiles: files.length,
    reachableObjects: history.length,
    scannedInputs: inspected,
    credentialMatches: 0,
    bootstrapFilesPerRoute: 3,
    routes: 2,
    shallow: git("rev-parse", "--is-shallow-repository").trim() === "true",
  }),
);
