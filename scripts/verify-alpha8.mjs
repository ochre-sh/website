import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { extractBlocks, parseMetadata } from "./verify-docs-examples.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const guide = readFileSync(new URL("../src/content/alpha8.md", import.meta.url), "utf8");
const blocks = extractBlocks(guide);
assert.equal(blocks.length, 7);
const dir = mkdtempSync(join(tmpdir(), "ochre-guide-"));
try {
  for (const block of blocks) {
    const { mode, meta } = parseMetadata(block.info);
    const file = join(dir, meta.filename ?? "example.och");
    writeFileSync(file, block.code);
    const output = execFileSync(process.env.OCHRE_BIN || "../ochre/target/release/ochre",
      mode === "test" ? ["test", file] : [file], { encoding: "utf8" });
    if (mode === "test") assert.ok(output.includes(meta.diagnostic));
    else assert.equal(output, meta.stdout);
  }
  console.log("PASS: preview guide examples and named test on the CLI");
} finally {
  rmSync(dir, { recursive: true, force: true });
}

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
    await page.goto(server.resolvedUrls.local[0] + "docs/learn/alpha-8", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Writing Ochre in alpha.8", level: 1 }).waitFor();
    await page.getByText("Experimental · alpha.8 preview", { exact: true }).first().waitFor({ state: "attached" });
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
