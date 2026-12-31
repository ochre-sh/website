// Browser integration tests for the generated website. No public server or external UI is used.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { mobileSiteLinks } from "../src/site-links.ts";
import { SPECIFICATION_PATH, SPECIFICATION_VERSION } from "../src/docs/specification.ts";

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
  for (const width of [320, 390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    const heading = page.getByRole("heading", { level: 1, name: "A language that forges fast.", exact: true });
    await heading.waitFor(wait);
    const fits = await heading.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      return bounds.left >= -1 && bounds.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
    });
    assert.ok(fits, `Homepage headline overflows at ${width}px`);
    await page.close();
  }
  console.log("PASS: canonical homepage headline fits at 320px, 390px and desktop");
  await desktop.goto(base + "/docs", { waitUntil: "domcontentloaded" });
  await desktop.getByRole("heading", { level: 1, name: "Ochre Documentation" }).waitFor(wait);
  for (const label of ["Learn", "Guides", "Reference", "Specification", "Internals"]) {
    await desktop.getByRole("main").getByRole("heading", { level: 2, name: label, exact: true }).waitFor(wait);
  }
  await desktop.getByRole("link", { name: "Five-minute interactive tour" }).click(wait);
  await desktop.waitForURL(new RegExp(tour + "$"), wait);
  console.log("PASS: hydrated index retains all five documentation sections");

  const h1 = desktop.getByRole("heading", { level: 1, name: "Five-minute interactive tour" });
  await h1.waitFor(wait);
  const larger = desktop.getByRole("button", { name: "Larger text" });
  await larger.click(wait);
  await desktop.reload({ waitUntil: "domcontentloaded" });
  await desktop.locator(".docs-prose.large-text").waitFor(wait);
  await larger.click(wait);
  await desktop.getByLabel("Jump to section").selectOption({ index: 2 });
  assert.ok(new URL(desktop.url()).hash);
  await desktop.goto(base + tour, { waitUntil: "domcontentloaded" });
  const first = desktop.locator(".doc-code-card").first();
  const run = first.getByRole("button", { name: "▶ Run", exact: true });
  await run.click(wait);
  await first.getByText("Team size: 12", { exact: true }).waitFor(wait);
  await first.getByRole("button", { name: "Edit", exact: true }).click(wait);
  const editor = first.getByRole("textbox");
  const code = await editor.inputValue();
  await editor.fill(code.replace("12", "14"));
  await first.getByRole("button", { name: "Done", exact: true }).click(wait);
  await run.click(wait);
  await first.getByText("Team size: 14", { exact: true }).waitFor(wait);
  await first.getByRole("button", { name: "Reset", exact: true }).click(wait);
  await run.click(wait);
  await first.getByText("Team size: 12", { exact: true }).waitFor(wait);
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
  // Keep the pointer off results so hover cannot override keyboard selection.
  await desktop.mouse.move(0, 0);
  await search.fill("Known issues");
  await dialog.locator(".is-selected .docs-search-title").filter({ hasText: /known issues/i }).waitFor(wait);
  await search.press("Enter");
  await desktop.waitForURL(/\/docs\/reference\/known-issues(?:#.*)?$/, wait);
  await desktop.getByRole("heading", { level: 1, name: /known issues/i }).waitFor(wait);
  console.log("PASS: keyboard search opens, retains focus, restores focus, and navigates");

  await desktop.goto(base + tour, { waitUntil: "domcontentloaded" });
  const section = desktop.getByRole("complementary", { name: "On this page" }).getByRole("link", { name: /Show the team size/ });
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
  assert.deepEqual(await ctaLinks.allTextContents(), ["Five-minute tour", "Documentation", "Playground", "Packages", "GitHub repository", "Issue tracker"]);
  await ctaLinks.first().focus();
  for (const name of await ctaLinks.allTextContents()) {
    assert.equal(await desktop.locator(":focus").textContent(), name);
    assert.equal(await desktop.locator(":focus").evaluate(el => getComputedStyle(el).outlineStyle), "solid");
    await desktop.keyboard.press("Tab");
  }
  await cta.getByRole("link", { name: "Playground" }).focus();
  await desktop.keyboard.press("Enter");
  await desktop.waitForURL(base + "/playground", wait);
  await desktop.getByRole("heading", { level: 1, name: "Run Ochre in your browser" }).waitFor(wait);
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

  const release = JSON.parse(await readFile(new URL("../src/docs/release.json", import.meta.url), "utf8"));
  const destinations = mobileSiteLinks.map(({ label }) => label);
  const primary = page => page.getByRole("navigation", { name: "Primary", exact: true });
  const toggle = page => primary(page).getByRole("button", { name: "Site menu" });
  const panel = page => page.locator("#mobile-site-navigation");
  const isExpanded = async (page, expanded) => {
    await page.waitForFunction(expected => document.querySelector(".mobile-nav-toggle")?.getAttribute("aria-expanded")
      === String(expected), expanded);
    assert.equal(await panel(page).evaluate(el => el.inert), !expanded);
  };

  for (const width of [320, 375, 390, 430, 768, 820]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, isMobile: width < 500, hasTouch: true });
    await page.goto(base + "/about", { waitUntil: "domcontentloaded" });
    await toggle(page).waitFor(wait);
    assert.equal(await primary(page).getByRole("link", { name: "ochre" }).getAttribute("href"), "/");
    await primary(page).getByRole("button", { name: "Install" }).waitFor(wait);
    assert.equal(await primary(page).getByRole("link", { name: "GitHub" }).count(), 0);
    assert.equal(await toggle(page).getAttribute("aria-controls"), "mobile-site-navigation");
    await isExpanded(page, false);
    assert.equal(await panel(page).getByRole("link").count(), 0, "closed links must be hidden from the accessibility tree");
    await toggle(page).tap(wait);
    await isExpanded(page, true);
    const items = panel(page).getByRole("link");
    await items.first().waitFor(wait);
    assert.deepEqual(await items.allTextContents(), destinations);
    assert.equal(await panel(page).getByRole("link", {name:"About"}).getAttribute("aria-current"), "page");
    assert.equal(await items.last().getAttribute("href"), "https://github.com/ochre-sh/ochre");
    await panel(page).getByText(`Ochre v${release.version}`, { exact: true }).waitFor(wait);
    // Wait for the full animation before measuring the available space.
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#mobile-site-navigation")).opacity === "1");
    const fits = await panel(page).evaluate(el => {
      const row = document.querySelector(".site-navigation .nav").getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const rects = [...el.querySelectorAll("a"), ...document.querySelectorAll(".nav-install,.mobile-nav-toggle")]
        .map(node => node.getBoundingClientRect());
      return document.documentElement.scrollWidth <= innerWidth + 1
        && Math.abs(box.top - row.bottom) <= 1 && Math.abs(box.width - row.width) <= 1
        && rects.every(rect => rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth);
    });
    assert.equal(fits, true, `mobile menu fits header and touch targets at ${width}px`);
    await items.first().tap(wait);
    await page.waitForURL(base + "/docs", wait);
    await isExpanded(page, false);
    await page.waitForFunction(() => document.activeElement?.textContent === "Ochre Documentation");
    await page.close();
  }
  console.log("PASS: site menu, 44px targets, active route, pinned release and touch navigation at 320, 375, 390, 430, 768 and 820px");

  const navPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await navPage.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  await navPage.goto(base + home, { waitUntil: "domcontentloaded" });
  await primary(navPage).getByRole("button", { name: "Install" }).click(wait);
  await primary(navPage).getByRole("button", { name: "✓ Copied" }).waitFor(wait);
  assert.equal(await navPage.evaluate(() => navigator.clipboard.readText()),
    `curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/v${release.version}/install.sh | OCHRE_VERSION=v${release.version} sh`);
  const chapterToggle = navPage.locator("button[aria-controls='docs-chapters']");
  await toggle(navPage).focus();
  await navPage.keyboard.press("Space");
  await isExpanded(navPage, true);
  assert.equal(await panel(navPage).evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  const docLink = panel(navPage).getByRole("link", { name: "Documentation" });
  assert.equal(await docLink.getAttribute("aria-current"), "location");
  assert.equal(await toggle(navPage).evaluate(el => el === document.activeElement), true);
  await navPage.keyboard.press("Tab");
  assert.equal(await docLink.evaluate(el => el === document.activeElement), true);
  assert.equal(await docLink.evaluate(el => getComputedStyle(el).outlineStyle), "solid");
  await navPage.keyboard.press("Tab");
  const playground = panel(navPage).getByRole("link", { name: "Playground" });
  assert.equal(await playground.evaluate(el => el === document.activeElement), true);
  await navPage.keyboard.press("Escape");
  await isExpanded(navPage, false);
  assert.equal(await toggle(navPage).evaluate(el => el === document.activeElement), true);

  await toggle(navPage).click(wait);
  await chapterToggle.click(wait);
  await isExpanded(navPage, false);
  assert.equal(await chapterToggle.getAttribute("aria-expanded"), "true");
  await navPage.locator("#docs-chapters").getByRole("link", { name: "Five-minute interactive tour" }).click(wait);
  await navPage.waitForURL(new RegExp(tour + "$"), wait);
  assert.equal(await chapterToggle.getAttribute("aria-expanded"), "false");

  await toggle(navPage).click(wait);
  await playground.focus();
  await navPage.keyboard.press("Enter");
  await navPage.waitForURL(base + "/playground#playground", wait);
  await isExpanded(navPage, false);
  await navPage.waitForFunction(() => document.activeElement?.textContent === "Run Ochre in your browser");
  await toggle(navPage).click(wait);
  assert.equal(await playground.getAttribute("aria-current"), "page");
  await navPage.goBack({ waitUntil: "domcontentloaded" });
  await navPage.waitForURL(new RegExp(tour + "$"), wait);
  await isExpanded(navPage, false);
  await toggle(navPage).click(wait);
  await navPage.setViewportSize({ width: 821, height: 844 });
  await isExpanded(navPage, false);
  await toggle(navPage).waitFor({ state: "hidden", ...wait });
  await navPage.setViewportSize({ width: 390, height: 844 });
  await isExpanded(navPage, false);
  for (const [label, path] of [["Features", "/features"], ["Benchmarks", "/benchmarks"], ["About", "/about"]]) {
    await toggle(navPage).click(wait);
    const destination = panel(navPage).getByRole("link", { name: label });
    await destination.click(wait);
    await navPage.waitForURL(base + path, wait);
    await isExpanded(navPage, false);
    await toggle(navPage).click(wait);
    assert.equal(await destination.getAttribute("aria-current"), "page");
    await toggle(navPage).click(wait);
  }
  console.log("PASS: clipboard Install, keyboard disclosure, Escape and destination focus, reduced motion, chapters, history and resize");

  for (const width of [821, 1024, 1366]) {
    await desktop.setViewportSize({ width, height: 850 });
    await desktop.goto(base + "/about", { waitUntil: "domcontentloaded" });
    const desktopNav = primary(desktop);
    await desktopNav.getByRole("button", { name: "Install" }).waitFor(wait);
    assert.deepEqual(await desktopNav.getByRole("link").allTextContents(), ["ochre", "Docs", "Playground", "Packages", "Benchmarks", "About", "GitHub"]);
    assert.equal(await desktopNav.getByRole("link", { name: "About" }).getAttribute("aria-current"), "page");
    assert.equal(await toggle(desktop).count(), 0);
  }
  console.log("PASS: desktop header exposes refreshed ecosystem links and actions at 821, 1024 and 1366px");


  const specDesktop = await browser.newPage({ viewport: { width: 1366, height: 960 } });
  const specLink = `${SPECIFICATION_PATH}/types#spec-type-001`;
  await specDesktop.goto(base + SPECIFICATION_PATH, { waitUntil: "domcontentloaded" });
  const specHeading = specDesktop.getByRole("heading", { level: 1, name: "Language Specification" });
  await specHeading.waitFor(wait);
  await specDesktop.getByText(`Working Draft · v${SPECIFICATION_VERSION}`, { exact: true }).waitFor(wait);
  const groups = specDesktop.locator(".docs-nav-group-title");
  assert.deepEqual(await groups.allTextContents(), ["Learn", "Guides", "Reference", "Specification", "Internals"]);
  const specShots = process.env.SPECIFICATION_SCREENSHOTS;
  if (specShots) {
    await mkdir(specShots, { recursive: true });
    await specDesktop.screenshot({ path: resolve(specShots, "specification-desktop.png") });
  }
  await specDesktop.getByRole("button", { name: /Search docs/ }).filter({ visible: true }).focus();
  await specDesktop.keyboard.press("Control+k");
  const specSearch = specDesktop.getByRole("searchbox");
  await specSearch.fill("SPEC-TYPE-001");
  await specSearch.press("Enter");
  await specDesktop.waitForURL(base + specLink, wait);
  await specDesktop.waitForFunction(() => document.activeElement?.id === "spec-type-001");
  await specDesktop.locator(".docs-breadcrumb").getByRole("link", { name: "Specification" }).click(wait);
  await specDesktop.waitForURL(base + SPECIFICATION_PATH, wait);
  await specDesktop.locator('.docs-prev-next a[rel="next"]').click(wait);
  await specDesktop.waitForURL(base + SPECIFICATION_PATH + "/lexical-structure", wait);
  await specDesktop.locator('.docs-prev-next a[rel="prev"]').click(wait);
  await specDesktop.waitForURL(base + SPECIFICATION_PATH, wait);
  await specDesktop.close();

  for (const width of [320, 390, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, isMobile: true, hasTouch: true });
    await page.goto(base + SPECIFICATION_PATH, { waitUntil: "domcontentloaded" });
    const chapters = page.locator('button[aria-controls="docs-chapters"]');
    await chapters.waitFor(wait);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    if (specShots && width === 390) await page.screenshot({ path: resolve(specShots, "specification-mobile.png") });
    await chapters.click(wait);
    await page.locator("#docs-chapters").getByRole("link", { name: "Concurrency and task ownership" }).click(wait);
    await page.waitForURL(base + SPECIFICATION_PATH + "/concurrency", wait);
    assert.equal(await chapters.getAttribute("aria-expanded"), "false");
    await page.getByRole("heading", { name: /SPEC-CONC-003/ }).waitFor(wait);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    await page.close();
  }
  await noJs.goto(base + specLink, { waitUntil: "domcontentloaded" });
  await noJs.getByRole("heading", { name: /SPEC-TYPE-001/ }).waitFor(wait);
  await noJs.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Specification" }).click(wait);
  await noJs.waitForURL(base + SPECIFICATION_PATH, wait);
  console.log("PASS: Specification keyboard search, stable anchors, breadcrumbs, chapter pagination, mobile navigation and JS-free HTML");

  await noJs.goto(base + "/", { waitUntil: "domcontentloaded" });
  assert.deepEqual(await primary(noJs).getByRole("link").allTextContents(), ["ochre", ...destinations]);
  await primary(noJs).getByRole("link", { name: "Playground" }).click(wait);
  await noJs.waitForURL(base + "/playground#playground", wait);
  await noJs.locator("main#playground").waitFor(wait);
  console.log("PASS: pre-rendered primary links are crawlable and navigable without JavaScript");
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
