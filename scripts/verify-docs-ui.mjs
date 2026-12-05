// Browser integration tests for the generated website. No public server or external UI is used.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const dist = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const contentTypes = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
const optional = (file) => readFile(file).catch((error) => {
  if (error.code === "ENOENT" || error.code === "EISDIR") return undefined;
  throw error;
});
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const candidate = resolve(dist, "." + pathname);
    if (candidate !== dist && !candidate.startsWith(dist + sep)) {
      res.writeHead(400).end();
      return;
    }
    const attempts = [candidate, resolve(candidate, "index.html"), candidate + ".html"];
    for (const name of attempts) {
      const body = await optional(name);
      if (body) { res.writeHead(200, { "Content-Type": contentTypes[extname(name)] ?? "application/octet-stream" }).end(body); return; }
    }
    const body = await optional(resolve(dist, "docs/404.html")) ?? await optional(resolve(dist, "404.html"));
    res.writeHead(404, { "Content-Type": contentTypes[".html"] }).end(body);
  } catch { res.writeHead(500).end("Local test server error"); }
});
await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const base = `http://127.0.0.1:${server.address().port}`;
const tour = "/docs/learn/five-minute-tour";
const home = "/docs/learn/what-is-ochre";
const browser = await chromium.launch({ ...(process.env.CHROMIUM_BIN ? { executablePath: process.env.CHROMIUM_BIN } : {}), args: ["--no-sandbox"] }).catch((error) => {
  server.close();
  throw error;
});
try {
  const desktop = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  const wait = { timeout: 10000 };
  await desktop.goto(base + "/docs", { waitUntil: "domcontentloaded" });
  await desktop.getByRole("heading", { level: 1, name: "Ochre Documentation" }).waitFor(wait);
  for (const label of ["Learn", "Guides", "Reference", "Internals"]) {
    await desktop.getByRole("heading", { level: 2, name: label, exact: true }).waitFor(wait);
  }
  await desktop.getByRole("link", { name: "Five-minute interactive tour" }).click(wait);
  await desktop.waitForURL(new RegExp(tour + "$"), wait);
  console.log("PASS: hydrated index retains all four documentation sections");

  const h1 = desktop.getByRole("heading", { level: 1, name: "Five-minute interactive tour" });
  await h1.waitFor(wait);
  const first = desktop.locator(".doc-code-card").first();
  const run = first.getByRole("button", { name: "▶ Run", exact: true });
  await run.click(wait);
  await first.getByText("One bottle: GHS 12", { exact: true }).waitFor(wait);
  await first.getByRole("button", { name: "Edit", exact: true }).click(wait);
  const editor = first.getByRole("textbox");
  const code = await editor.inputValue();
  await editor.fill(code.replace("12", "14"));
  await first.getByRole("button", { name: "Done", exact: true }).click(wait);
  await run.click(wait);
  await first.getByText("One bottle: GHS 14", { exact: true }).waitFor(wait);
  await first.getByRole("button", { name: "Reset", exact: true }).click(wait);
  await run.click(wait);
  await first.getByText("One bottle: GHS 12", { exact: true }).waitFor(wait);
  console.log("PASS: browser tour runs WASM; Edit / Done / Run / Reset use the visible code");

  const trigger = desktop.getByRole("button", { name: /Search docs/ }).filter({ visible: true });
  await trigger.focus();
  await desktop.keyboard.press("Control+k");
  const dialog = desktop.getByRole("dialog", { name: /Search Ochre/ });
  const search = dialog.getByRole("searchbox");
  await search.waitFor(wait);
  assert.equal(await search.evaluate(el => el === document.activeElement), true);
  await desktop.keyboard.press("Shift+Tab");
  assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true);
  await desktop.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden", ...wait });
  await desktop.waitForFunction(() => document.activeElement?.classList.contains("docs-search-trigger")
    || document.activeElement?.textContent?.includes("Search docs"));
  await desktop.keyboard.press("Control+k");
  await search.fill("Known issues");
  await search.press("Enter");
  await desktop.waitForURL(/\/docs\/reference\/known-issues(?:#.*)?$/, wait);
  await desktop.getByRole("heading", { level: 1, name: /known issues/i }).waitFor(wait);
  console.log("PASS: keyboard search opens, retains focus, restores focus, and navigates");

  await desktop.goto(base + tour, { waitUntil: "domcontentloaded" });
  const section = desktop.getByRole("complementary", { name: "On this page" }).getByRole("link", { name: /Print a price/ });
  await section.click(wait);
  const anchor = new URL(desktop.url()).hash;
  assert.ok(anchor, "heading navigation must update the fragment");
  await desktop.waitForFunction(hash => document.activeElement?.id === decodeURIComponent(hash.slice(1)), anchor);
  await desktop.getByRole("navigation", { name: "Chapter pagination" }).getByRole("link", { name: /Next/ }).click(wait);
  await desktop.waitForURL(/\/docs\/learn\/installation-and-first-program$/, wait);
  await desktop.getByRole("navigation", { name: "Chapter pagination" }).getByRole("link", { name: /Previous/ }).click(wait);
  await desktop.waitForURL(new RegExp(tour + "$"), wait);
  console.log("PASS: heading anchors move focus; chapter Next and Previous preserve order");

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobile.goto(base + home, { waitUntil: "domcontentloaded" });
  const menu = mobile.locator("button[aria-controls='docs-chapters']");
  await menu.click(wait);
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  await mobile.locator("#docs-chapters").getByRole("link", { name: "Five-minute interactive tour" }).click(wait);
  await mobile.waitForURL(new RegExp(tour + "$"), wait);
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, "mobile document must not overflow horizontally");
  console.log("PASS: 390px mobile chapter menu opens, navigates and closes without page overflow");

  const noJs = await browser.newPage({ javaScriptEnabled: false });
  assert.equal((await noJs.goto(base + tour, { waitUntil: "domcontentloaded" })).status(), 200);
  await noJs.getByRole("heading", { level: 1, name: "Five-minute interactive tour" }).waitFor(wait);
  assert.equal((await noJs.goto(base + "/docs/not-a-real-chapter", { waitUntil: "domcontentloaded" })).status(), 404);
  await noJs.getByRole("heading", { level: 1, name: /not found/i }).waitFor(wait);
  console.log("PASS: generated tutorial and 404 are meaningful with JavaScript disabled");

  const aboutHeadings = [
    "Why Ochre exists", "Design philosophy", "How Ochre works", "Where Ochre stands today",
    "Roadmap", "Building in the open", "Try Ochre",
  ];
  const executionPaths = ["Bytecode VM", "Native AOT · experimental", "Browser WASM runtime"];
  async function checkAbout(page) {
    const article = page.locator("article.about-page");
    await article.getByRole("heading", { level: 1, name: "A language that forges fast." }).waitFor(wait);
    assert.deepEqual(await article.getByRole("heading", { level: 2 }).allTextContents(), aboutHeadings);
    const frontend = article.getByRole("list", { name: "Source and shared frontend" });
    assert.deepEqual(await frontend.locator("strong").allTextContents(), ["Ochre source", "Parser", "Type checker"]);
    const paths = article.getByRole("list", { name: "Execution paths" });
    assert.deepEqual(await paths.locator("strong").allTextContents(), executionPaths);
    return article;
  }

  assert.equal((await noJs.goto(base + "/about", { waitUntil: "domcontentloaded" })).status(), 200);
  const staticAbout = await checkAbout(noJs);
  const staticArticle = await staticAbout.textContent();
  assert.equal(await noJs.locator('link[rel="canonical"]').getAttribute("href"), "https://ochrelang.org/about");
  await staticAbout.getByRole("link", { name: "Five-minute tour" }).click(wait);
  await noJs.waitForURL(new RegExp(tour + "$"), wait);
  await noJs.getByRole("heading", { name: "Five-minute interactive tour", level: 1 }).waitFor(wait);
  console.log("PASS: full About story and architecture are pre-rendered; the tour link works without JavaScript");

  await desktop.goto(base + "/about", { waitUntil: "domcontentloaded" });
  await desktop.locator("footer").waitFor(wait); // client has replaced the static shell
  const desktopAbout = await checkAbout(desktop);
  assert.equal(await desktopAbout.textContent(), staticArticle, "client and static About copy must match");
  const desktopTargets = await desktopAbout.locator(".about-flow-targets > li").evaluateAll(nodes =>
    nodes.map(node => node.getBoundingClientRect().top));
  assert.equal(new Set(desktopTargets).size, 1, "desktop diagram should show three paths side by side");
  const cta = desktopAbout.getByRole("region", { name: "Try Ochre" });
  const ctaLinks = cta.getByRole("link");
  assert.deepEqual(await ctaLinks.allTextContents(), ["Five-minute tour", "Documentation", "Playground", "GitHub repository", "Issue tracker"]);
  await ctaLinks.first().focus();
  for (const name of await ctaLinks.allTextContents()) {
    assert.equal(await desktop.locator(":focus").textContent(), name);
    assert.equal(await desktop.locator(":focus").evaluate(el => getComputedStyle(el).outlineStyle), "solid");
    await desktop.keyboard.press("Tab");
  }
  await cta.getByRole("link", { name: "Playground" }).focus();
  await desktop.keyboard.press("Enter");
  await desktop.waitForURL(base + "/playground", wait);
  await desktop.getByRole("heading", { level: 2, name: "Run Ochre in your browser" }).waitFor(wait);
  console.log("PASS: desktop About diagram, matching static/client content, and keyboard-accessible links");

  for (const width of [320, 390]) {
    await mobile.setViewportSize({ width, height: 844 });
    await mobile.goto(base + "/about", { waitUntil: "domcontentloaded" });
    await mobile.locator("footer").waitFor(wait);
    const mobileAbout = await checkAbout(mobile);
    const layout = await mobileAbout.evaluate((article) => {
      const targets = Array.from(article.querySelectorAll(".about-flow-targets > li"), node => node.getBoundingClientRect());
      const links = Array.from(article.querySelectorAll(".about-cta a"), node => node.getBoundingClientRect());
      return {
        stacked: targets.every((rect, i) => i === 0 || rect.top >= targets[i - 1].bottom),
        wideEnough: [...targets, ...links].every(rect => rect.left >= 0 && rect.right <= innerWidth + 1),
        tappable: links.every(rect => rect.height >= 44),
        noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
      };
    });
    assert.deepEqual(layout, { stacked: true, wideEnough: true, tappable: true, noOverflow: true });
  }
  console.log("PASS: 320px and 390px About layouts stack the diagram and keep touch targets within the viewport");
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
