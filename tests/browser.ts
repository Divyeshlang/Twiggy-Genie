import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
async function run() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await (await browser.newContext()).newPage();
    page.on("pageerror", (e) => console.log(e.message.slice(0, 120)));
    page.setDefaultTimeout(15000);
    const url = process.env.APP_ORIGIN || "http://127.0.0.1:3100";
    await page.goto(url, { timeout: 60000 });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true }).first();
    await page.waitForFunction(() =>
      document.querySelector(".chips button:not(:disabled)"),
    );
    for (const [width, height] of [
      [390, 844],
      [430, 932],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(220);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      await page.screenshot({ path: ".local/" + width + ".png" });
    }
    const a = await new AxeBuilder({ page }).analyze();
    console.log(
      "Axe initial screen",
      a.violations.map((v) => [v.id, v.nodes.length]),
    );
    await button("Vegetarian lunch").click();
    await button("Add").click();
    await button("Review order").click();
    await button("Yes, place the order").click();
    await page.getByText(/Order placed for/).waitFor();
    await button("Orders").click();
    await button("Cancel order").click();
    await page.getByText("CANCELLED", { exact: true }).waitFor();
    console.log(
      "Six viewport overflow checks and checkout through cancellation passed",
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 650));
  process.exitCode = 1;
});
