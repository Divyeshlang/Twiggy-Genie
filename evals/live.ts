import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { POST as api } from "../src/app/api/[...path]/route";
import { POST as mcp } from "../src/app/mcp/route";

// Bind the application's actual handlers to a temporary, isolated loopback listener.
async function main() {
  const check = process.argv.includes("--check");
  const guided = process.argv.includes("--guided");
  const gemini = process.argv.includes("--gemini");
  if (
    gemini &&
    (check ||
      guided ||
      !process.argv.includes("--live") ||
      !process.env.GEMINI_API_KEY?.trim())
  )
    throw Error("Gemini local evaluation requires a separate test key");
  if (gemini) process.env.TWIGGY_EVAL_PROVIDER = "gemini";
  else delete process.env.TWIGGY_EVAL_PROVIDER;
  if (check || guided) {
    delete process.env.GROQ_API_KEY;
    delete process.env.OPENAI_API_KEY;
  } else if (
    !process.argv.includes("--live") ||
    (!gemini && !process.env.GROQ_API_KEY?.trim())
  )
    throw Error(
      "Set GROQ_API_KEY in the ignored .env.local file before running live evaluation.",
    );
  process.env.TWIGGY_EVAL_LOCAL = "1";
  const server = createServer(async (req, res) => {
    try {
      if (
        req.method !== "POST" ||
        !["/api/eval/token", "/api/chat", "/mcp"].includes(req.url || "") ||
        req.headers.origin
      ) {
        res.writeHead(403).end();
        return;
      }
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers))
        if (typeof v === "string") headers.set(k, v);
      const request = new NextRequest(process.env.APP_ORIGIN + req.url!, {
        method: "POST",
        headers,
        body: Buffer.concat(chunks).toString(),
      });
      const response = await (req.url === "/mcp" ? mcp(request) : api(request));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      res.writeHead(500).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error("Local bind failed");
    process.env.APP_ORIGIN = "http://127.0.0.1:" + addr.port;
    if (check) {
      const post = (path: string, body: object, token = "") =>
        fetch(process.env.APP_ORIGIN + path, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify(body),
        });
      const { token } = await (
        await post("/api/eval/token", {
          diet: "veg",
          budget: 500,
          city: "Bengaluru",
          allergens: [],
        })
      ).json();
      const result = await (
        await post(
          "/api/chat",
          { thread: randomUUID(), text: "Find me a dosa" },
          token,
        )
      ).text();
      const msg = JSON.parse(result.trim().split("\n").at(-1)!).message;
      if (
        msg?.mode !== "guided" ||
        !msg.choices?.length ||
        !msg.traces.includes("get_menu")
      )
        throw Error("transport");
      console.log(
        "Local transport check passed: isolated profile, chat, MCP search and menu. No provider request.",
      );
      const { checkDialogue } = await import("../tests/dialogue");
      await checkDialogue(process.env.APP_ORIGIN);
      return;
    }
    const { runEvaluation } = await import("./run");
    await runEvaluation();
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
main().catch((e) => {
  if (process.argv.includes("--check")) console.error(e.stack);
  console.error(
    e.message.startsWith("Set GROQ_API_KEY")
      ? e.message
      : "Live evaluation failed before completion",
  );
  process.exitCode = 1;
});
