import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const site = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
const base = `http://127.0.0.1:${site.httpServer.address().port}`;
const wait = { timeout: 10000 };
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_BIN ? { executablePath: process.env.CHROMIUM_BIN } : {}),
    args: ["--no-sandbox"],
  });
  for (const width of [320, 390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 }, reducedMotion: "reduce",
    });
    try {
      const wasmRequests = [];
      context.on("request", request => {
        if (/\.wasm(?:\?|$)/.test(request.url())) wasmRequests.push(request.url());
      });
      const page = await context.newPage();
      await page.goto(base, { waitUntil: "networkidle" });
      const compact = page.locator(".playground-compact");
      await compact.waitFor(wait);
      assert.equal(await compact.count(), 1);
      for (const label of ["Copy code", "Download .och", "Share link", "Format", "Reset", "Clear"]) {
        assert.equal(await compact.getByRole("button", { name: label, exact: true }).count(), 0);
      }
      assert.equal(await compact.locator(".pipeline-steps").count(), 0);
      assert.equal(wasmRequests.length, 0, "no WASM fetch on initial homepage");
      await compact.getByRole("combobox", { name: "Example", exact: true }).selectOption("hello");
      await page.waitForTimeout(300);
      assert.equal(wasmRequests.length, 0, "example selection does not initialize WASM");
      const editor = compact.locator("textarea.editor-textarea");
      await editor.fill("while true {}");
      await compact.getByRole("button", { name: "▶ Run", exact: true }).click(wait);
      await compact.getByRole("button", { name: "Stop", exact: true }).click(wait);
      await compact.getByText(/Stopped/).waitFor(wait);
      await editor.fill('say("compact draft")');
      await compact.getByRole("button", { name: "▶ Run", exact: true }).click(wait);
      await compact.getByRole("region", { name: "Standard output" }).getByText("compact draft", { exact: true }).waitFor(wait);
      assert.equal(await compact.locator(".output-header").getByText("OUTPUT · Run #1", { exact: true }).count(), 1);
      const editorBounds = await editor.boundingBox();
      assert.ok(editorBounds.width <= width);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      const toolbar = compact.locator(".compact-pg-toolbar");
      assert.equal(await toolbar.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
      await compact.getByRole("button", { name: "Open playground ↗", exact: true }).click(wait);
      const full = page.locator(".playground-full");
      await full.waitFor(wait);
      assert.equal(await compact.count(), 0);
      assert.equal(await full.locator("textarea.editor-textarea").inputValue(), 'say("compact draft")');
      await full.locator(".output-header").getByText("OUTPUT · Run #1", { exact: true }).waitFor(wait);
      for (const label of ["Copy code", "Download .och", "Share link", "Format", "Reset", "Clear"]) {
        assert.equal(await full.getByRole("button", { name: label, exact: true }).count(), 1);
      }
      assert.equal(await full.locator(".pipeline-steps .step-pill").count(), 3);
      console.log(`PASS ${width}px: compact controls, lazy WASM, stop/recovery, editable program, actual output, no overflow, preserved draft/run and full toolbar on expansion`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => site.httpServer.close(resolve));
}
