import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { preview } from "vite";

const site = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_BIN ? { executablePath: process.env.CHROMIUM_BIN } : {}),
    args: ["--no-sandbox"],
  });
  const url = `http://127.0.0.1:${site.httpServer.address().port}/playground#playground`;
  const shots = process.env.PLAYGROUND_SCREENSHOTS;
  if (shots) await mkdir(shots, { recursive: true });
  const wait = { timeout: 10000 };

  for (const [layout, width] of [["desktop", 1366], ["mobile", 320]]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      isMobile: layout === "mobile",
      hasTouch: layout === "mobile",
      reducedMotion: "reduce",
    });
    try {
      assert.equal((await page.goto(url, { waitUntil: "domcontentloaded" })).status(), 200);
      const pane = page.locator(".output-pane");
      const status = pane.getByRole("status");
      const editor = page.locator("textarea.editor-textarea");
      const run = page.getByRole("button", { name: "▶ Run", exact: true });
      const format = page.getByRole("button", { name: "Format", exact: true });
      const formatAlert = pane.getByRole("alert").filter({ hasText: "Format error" });
      const stream = (name) => pane.getByRole("region", { name }).locator("pre");

      let count = 1;
      await status.getByText("OUTPUT · Run #1", { exact: true }).waitFor(wait);
      async function execute(source, display, code, stages) {
        await editor.fill(source);
        await run.click(wait);
        await status.getByText(`OUTPUT · Run #${++count}`, { exact: true }).waitFor(wait);
        await status.getByText(display, { exact: true }).waitFor(wait);
        await status.getByText(`Exit status ${code}`, { exact: true }).waitFor(wait);
        await page.waitForFunction(() => !document.querySelector(".pipeline-steps .step-pill.active"), undefined, wait);
        assert.deepEqual(
          await page.locator(".pipeline-steps .step-pill").evaluateAll((els) =>
            els.map((el) => [...el.classList].filter((c) => c !== "step-pill")[0] ?? "")),
          stages,
        );
      }

      await execute('println("hola")\neprintln("informational stderr")\n', "✓ OK", 0, ["done", "done", "done"]);
      assert.equal(await stream("Standard output").textContent(), "hola\n");
      assert.equal(await stream("Standard error").textContent(), "informational stderr\n");
      assert.equal(await stream("Run diagnostic").count(), 0);

      await execute('fn main() -> Int!Str {\n    println("work started")\n    eprintln("context on stderr")\n    return Err("example failed")\n}', "✗ ERROR", 1, ["done", "done", "fail"]);
      assert.equal(await stream("Standard output").textContent(), "work started\n");
      assert.equal(await stream("Standard error").textContent(), "context on stderr\n");
      assert.equal(await stream("Run diagnostic").textContent(), "Error: example failed");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      if (shots) {
        const path = join(shots, `playground-${layout}.png`);
        if (layout === "mobile") {
          await pane.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
          const clip = await pane.boundingBox();
          await page.screenshot({ path, clip, animations: "disabled" });
        } else {
          await pane.screenshot({ path, animations: "disabled" });
        }
      }

      await execute('eprintln("stopping")\nexit(7)\nprintln("never")', "Exited", 7, ["done", "done", "terminated"]);
      assert.equal(await stream("Standard output").count(), 0);
      assert.equal(await stream("Standard error").textContent(), "stopping\n");
      assert.equal(await stream("Run diagnostic").count(), 0);
      await execute("exit(0)", "Exited", 0, ["done", "done", "done"]);
      await pane.getByText("(no output)", { exact: true }).waitFor(wait);

      await execute("println(", "✗ ERROR", 1, ["fail", "", ""]);
      assert.match(await stream("Run diagnostic").textContent(), /expected `RParen`/);
      await execute('let total: Int = "wrong"\nprintln(total)', "✗ ERROR", 1, ["done", "fail", ""]);
      assert.match(await stream("Run diagnostic").textContent(), /type mismatch/);

      await execute("println(Some(1)??(Some(2)??0))", "✓ OK", 0, ["done", "done", "done"]);
      const priorStatus = await status.textContent();
      await format.click(wait);
      assert.match(await editor.inputValue(), /\?\? \(Some\(2\) \?\? 0\)/);
      assert.equal(await status.textContent(), priorStatus);
      assert.equal(await stream("Standard output").textContent(), "1\n");
      await editor.fill("println(");
      await format.click(wait);
      await formatAlert.waitFor(wait);
      assert.equal(await editor.inputValue(), "println(");
      assert.equal(await status.textContent(), priorStatus);
      assert.equal(await stream("Standard output").textContent(), "1\n");
      await execute('println("recovered")', "✓ OK", 0, ["done", "done", "done"]);
      await formatAlert.waitFor({ state: "hidden", ...wait });
      assert.equal(await stream("Standard output").textContent(), "recovered\n");

      await editor.fill("while true {}");
      await run.click(wait);
      await page.getByRole("button", { name: "Stop", exact: true }).click(wait);
      await pane.getByText(/Stopped/).waitFor(wait);
      await execute('println("after stop")', "✓ OK", 0, ["done", "done", "done"]);
      assert.equal(await stream("Standard output").textContent(), "after stop\n");

      await page.getByRole("button", { name: "List copies" }).click(wait);
      await page.getByRole("button", { name: "First script" }).click(wait);
      assert.equal(await editor.inputValue(), 'println("after stop")');
      await page.getByRole("button", { name: "Reset", exact: true }).click(wait);
      assert.match(await editor.inputValue(), /let bottle_price = 12/);

      console.log(`PASS: ${layout} (${width}px) preserves stdout, stderr, diagnostics, exit status, phases and Format history`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => site.httpServer.close(resolve));
}
