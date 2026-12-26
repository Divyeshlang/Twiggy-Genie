import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { previewOrigin, previewSession, recoveryOrigin } from "./preview";
import { writeFileSync } from "node:fs";
const preview = process.argv.includes("--preview");
const production = process.argv.includes("--production");
if (production && preview) throw Error("Choose one deployment");
const browse = process.argv.includes("--browse");
const recovery = preview && process.argv.includes("--recovery");
let stage = "launch";
async function run() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const context = await browser.newContext();
    const url = production
      ? "https://twiggy-genie-eight-iota.vercel.app"
      : recovery
        ? recoveryOrigin
        : preview
          ? previewOrigin
          : process.env.APP_ORIGIN || "http://127.0.0.1:3100";
    if (preview) {
      stage = "protected session";
      await context.addCookies([
        {
          name: "_vercel_jwt",
          value: await previewSession(recovery),
          url,
          secure: true,
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
    }
    const page = await context.newPage();
    let pageErrors = 0;
    page.on("pageerror", () => pageErrors++);
    page.setDefaultTimeout(15000);
    stage = "guest startup";
    if (preview)
      page.on("response", (r) => {
        const u = new URL(r.url());
        if (u.origin === url && r.status() >= 400)
          console.log(
            "HTTP",
            r.status(),
            u.pathname.split("/").slice(0, 3).join("/"),
          );
      });
    const home = await page.goto(url, { timeout: 60000 });
    assert.ok(home?.ok() && new URL(page.url()).origin === url);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true }).first();
    await page.waitForFunction(() =>
      document.querySelector(".chips button:not(:disabled)"),
    );
    stage = "food images";
    await page.evaluate(async () => {
      const image = new Image();
      image.src = "/food.png";
      await image.decode();
      await document.fonts.ready;
    });
    const widths: number[] = [];
    for (const [width, height] of [
      [390, 844],
      [430, 932],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
      [1440, 900],
    ]) {
      stage = "viewport " + width;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(220);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      widths.push(width);
      await page.screenshot({
        path:
          ".local/" +
          (production
            ? "production-"
            : recovery
              ? "recovery-"
              : preview
                ? "preview-"
                : "") +
          width +
          ".png",
      });
    }
    stage = "axe";
    const a = await new AxeBuilder({ page }).analyze();
    console.log(
      "Axe initial screen",
      a.violations.map((v) => [v.id, v.nodes.length]),
    );
    assert.equal(
      a.violations.length,
      0,
      "Initial screen accessibility violations",
    );
    let provider: string | undefined, model: string | undefined;
    let inference:
      | {
          inputTokens: number;
          outputTokens: number;
          recommendations: number;
          rendered: boolean;
        }
      | undefined;
    if (recovery) {
      stage = "mobile quota recovery";
      await page.setViewportSize({ width: 390, height: 844 });
      // Replay only the provider failure. All subsequent requests use the
      // actual protected service, including the checkout and order stream.
      await page.route(
        url + "/api/chat",
        async (route) => {
          assert.equal(route.request().postDataJSON().text, "Vegetarian lunch");
          await route.fulfill({
            status: 200,
            contentType: "application/x-ndjson",
            body:
              JSON.stringify({
                message: {
                  mode: "model_error",
                  text: "Vegetarian lunch",
                  traces: [],
                  reply:
                    "I couldn’t complete that request. MODEL RATE LIMITED. Check your cart before trying again.",
                },
              }) + "\n",
          });
        },
        { times: 1 },
      );
      await button("Vegetarian lunch").click();
      await page.getByText(/Your cart is unchanged/).waitFor();
      assert.equal(await page.locator(".bubble").count(), 1);
      await button("Browse menus").click({ trial: true });
      await page.screenshot({ path: ".local/recovery-message.png" });
      await button("Browse menus").click();
      await page.locator(".place").first().click();
    } else if (browse) {
      stage = "menu discovery";
      await page.locator(".tiles button").first().click();
      await page.locator(".place").first().click();
    } else {
      stage = "live recommendations";
      const chat = page.waitForResponse(
        (r) => r.url() === url + "/api/chat" && r.status() === 200,
      );
      await button("Vegetarian lunch").click();
      const reply = JSON.parse(
        (await (await chat).text()).trim().split("\n").at(-1)!,
      ).message;
      if (preview || production) {
        if (reply?.reply?.includes("MODEL RATE LIMITED"))
          stage = "Groq rate limit";
        assert.ok(
          reply.provider === "groq" &&
            reply.model === "openai/gpt-oss-120b" &&
            reply.mode === "model" &&
            reply.usage.inputTokens > 0 &&
            reply.usage.outputTokens > 0 &&
            reply.choices.length,
        );
        stage = "rendering live recommendation";
        await page
          .getByText(reply.choices[0].name, { exact: true })
          .first()
          .waitFor();
        inference = {
          inputTokens: reply.usage.inputTokens,
          outputTokens: reply.usage.outputTokens,
          recommendations: reply.choices.length,
          rendered: true,
        };
        console.log("Verified live recommendation", reply.model, inference);
      }
      provider = reply.provider;
      model = reply.model;
    }
    stage = "add and review";
    await button("Add").click();
    if (recovery) await button("Open cart").click();
    await button("Review order").click();
    stage = "approve and track";
    const stream = page.waitForResponse(
      (r) => r.url().endsWith("/events") && r.status() === 200,
    );
    await button("Yes, place the order").click();
    await page.getByText(/Order placed for/).waitFor();
    assert.match(
      (await stream).headers()["content-type"],
      /text\/event-stream/,
    );
    stage = "cancel";
    if (recovery) await button("Open navigation").click();
    await button("Orders").click();
    await button("Cancel order").click();
    await page.getByText("CANCELLED", { exact: true }).waitFor();
    console.log(
      "Order SSE endpoint returned HTTP 200 with event-stream content",
    );
    const ranked = new Set<string>();
    for (const [hour, label] of [
      ["08", "Breakfast"],
      ["13", "Lunch"],
      ["17", "Snack"],
      ["20", "Dinner"],
      ["02", "Late-night"],
    ]) {
      stage = label;
      await page.clock.setFixedTime(
        new Date("2026-12-25T" + hour + ":00:00+05:30"),
      );
      await page.goto(url);
      await page.getByText(label + " picks", { exact: true }).waitFor();
      const tiles = page.locator(".tiles button");
      const picks = await tiles.allTextContents();
      ranked.add(picks.join());
      console.log(label, picks);
      await tiles.first().click();
      await page.locator(".place").first().waitFor();
      assert.equal(
        await page.locator(".chips .selected").innerText(),
        picks[0],
      );
    }
    assert.ok(ranked.size > 1);
    assert.equal(pageErrors, 0);
    if (preview || production)
      writeFileSync(
        production
          ? browse
            ? ".local/production-menu.json"
            : ".local/production-chat.json"
          : recovery
            ? ".local/recovery-browser.json"
            : ".local/preview-browser.json",
        JSON.stringify(
          {
            completed: new Date().toISOString(),
            ...(production
              ? { productionOrigin: url }
              : { previewOrigin: url }),
            browser: browser.version(),
            widths,
            pageErrors,
            initialAxeFindings: a.violations.length,
            source: recovery
              ? "replayed rate limit then live menu"
              : browse
                ? "menu"
                : "chat",
            provider,
            model,
            inference,
            checkout: true,
            orderStreamOpened: true,
            cancelled: true,
            distinctTimeRankings: ranked.size,
          },
          null,
          2,
        ) + "\n",
      );
    console.log(
      "Six viewport overflow checks and checkout through cancellation passed",
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(
    preview || production
      ? "Browser check failed at " + stage + " (" + e.name + ")"
      : e.message.slice(0, 650),
  );
  process.exitCode = 1;
});
