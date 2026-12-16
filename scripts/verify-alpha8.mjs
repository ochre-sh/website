import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({ mode: "alpha8", server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_BIN ? { executablePath: process.env.CHROMIUM_BIN } : {}),
    args: ["--no-sandbox"],
  });
  for (const width of [1366, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    await page.goto(server.resolvedUrls.local[0] + "playground#playground", { waitUntil: "domcontentloaded" });
    await page.getByText("alpha.8 · Local preview").waitFor();
    const stdout = page.getByRole("region", { name: "Standard output" }).locator("pre");
    const editor = page.locator("textarea.editor-textarea");
    assert.equal(await stdout.textContent(), "1. Ama · Lead\n2. Kofi · Member\n3. Elorm · Member\n");
    const original = await editor.inputValue();
    await editor.fill(original.replace('"Member"', '"Designer"'));
    await page.getByRole("button", { name: "Format", exact: true }).click();
    assert.match(await editor.inputValue(), /role: String = "Designer"/);
    await page.getByRole("button", { name: "▶ Run", exact: true }).click();
    await stdout.filter({ hasText: "3. Elorm · Designer" }).waitFor();
    assert.equal(await stdout.textContent(), "1. Ama · Lead\n2. Kofi · Designer\n3. Elorm · Designer\n");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    await page.close();
    console.log(`PASS: alpha.8 roster, formatter and worker at ${width}px`);
  }
} finally {
  await browser?.close();
  await server.close();
}
