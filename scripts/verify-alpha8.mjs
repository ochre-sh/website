import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { initSync, run_ochre } from "../.alpha8/wasm/ochre_wasm.js";
import { extractBlocks, parseMetadata, verifyExample } from "./verify-docs-examples.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const guide = readFileSync(new URL("../src/content/docs/learn/alpha-8.md", import.meta.url), "utf8");
const blocks = extractBlocks(guide);
assert.equal(blocks.length, 11);
initSync({ module: readFileSync(new URL("../.alpha8/wasm/ochre_wasm_bg.wasm", import.meta.url)) });
const wasm = {
  check(code, expected) {
    const result = JSON.parse(run_ochre(code));
    assert.ok(result.ok, result.error);
    assert.equal(result.output, expected);
  },
};
for (const block of blocks) {
  const { mode, meta } = parseMetadata(block.info);
  await verifyExample(resolve(process.env.OCHRE_BIN || "../ochre/target/release/ochre"),
    block.code, mode, meta, process.env, wasm);
}
assert.match(JSON.parse(run_ochre('say(read_file("roster-demo.txt"))')).output, /^Err/);
console.log("PASS: preview guide CLI, WASM, local imports and file isolation");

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
    await page.getByText("alpha.8 · Recommended").waitFor();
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
    await page.getByRole("button", { name: "Roster file" }).click();
    await stdout.filter({ hasText: "[Ama, Kofi]" }).waitFor();
    await page.getByRole("button", { name: "Fix a typo" }).click();
    await page.getByRole("region", { name: "Run diagnostic" }).filter({ hasText: "did you mean `count`?" }).waitFor();
    await editor.fill((await editor.inputValue()).replace("conut", "count"));
    await page.getByRole("button", { name: "▶ Run", exact: true }).click();
    await stdout.filter({ hasText: /^3\s*$/ }).waitFor();
    await page.goto(server.resolvedUrls.local[0] + "docs/learn/alpha-8", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Writing Ochre in alpha.8", level: 1 }).waitFor();
    await page.getByText("Recommended · alpha.8", { exact: true }).first().waitFor({ state: "attached" });
    for (const [index, block] of blocks.entries()) {
      const { mode, meta } = parseMetadata(block.info);
      if (mode !== "runnable") continue;
      const card = page.locator(".doc-code-card").nth(index);
      await card.getByRole("button", { name: "▶ Run", exact: true }).click();
      assert.equal(await card.locator("pre.doc-output-pre").textContent(), meta.stdout);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    console.log(`PASS: interactive alpha.8 documentation at ${width}px`);
    await page.close();
    console.log(`PASS: alpha.8 roster, formatter and worker at ${width}px`);
  }
} finally {
  await browser?.close();
  await server.close();
}
