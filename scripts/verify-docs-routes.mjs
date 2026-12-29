import fs from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDoc, parseMarkdownBlocks } from "../src/docs/markdown.ts";
import { docRedirects } from "../src/docs/routes.ts";
import { SPECIFICATION_PATH, SPECIFICATION_VERSION } from "../src/docs/specification.ts";
import { currentSiteLink, mobileSiteLinks } from "../src/site-links.ts";

// Focused parser regressions: literal pipes must not shift columns, and
// collapsible chapter snippets share the document's anchor namespace.
const table = parseMarkdownBlocks([
  "| Expression | Note |",
  "| --- | --- |",
  "| `left || right` | bool |",
  String.raw`| escaped \| separator | still one cell |`,
].join("\n"))[0];
assert.deepEqual(table.rows, [["`left || right`", "bool"], ["escaped | separator", "still one cell"]]);
const anchored = parseMarkdownBlocks("## Try it\n<details>\n<summary>Open</summary>\n## Try it\n</details>");
assert.equal(anchored[0].id, "try-it");
assert.equal(anchored[1].blocks[0].id, "try-it-1");
assert.equal(parseMarkdownBlocks("## SPEC-TYPE-001 — Renamable heading")[0].id, "spec-type-001");

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist");
const release = JSON.parse(fs.readFileSync(path.join(root, "src/docs/release.json"), "utf8"));
const site = new URL("https://ochrelang.org");
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
const docs = walk(path.join(root, "src/content/docs")).filter((file) => file.endsWith(".md"))
  .map((file) => parseDoc(fs.readFileSync(file, "utf8")));
const pages = ["/", "/docs", "/about", "/benchmarks", "/features", "/playground", "/packages", "/changelog", ...docs.map((doc) => doc.path)];
const assets = ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt"];
const errors = [];
const check = (ok, error) => { if (!ok) errors.push(error); };
const htmlPath = (route) => path.join(dist, ...route.split("/").filter(Boolean), "index.html");
const relativePath = (route) => path.join(dist, ...route.split("/").filter(Boolean));
const read = (file) => {
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return fs.readFileSync(file, "utf8");
  errors.push(`Missing ${path.relative(root, file)}`);
  return "";
};
const unescape = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) =>
  ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[name]);
const attr = (html, name) => [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, "g"))].map((m) => unescape(m[1]));

// The install commands and sample --version output must describe the pinned compiler.
for (const chapter of ["learn/installation-and-first-program", "guides/compile-to-native"]) {
  const source = read(path.join(root, "src/content/docs", chapter + ".md"));
  const versions = source.match(/\b(?:v?\d+\.\d+\.\d+-)?alpha\.\d+\b/g) ?? [];
  for (const version of versions) {
    check([release.version, "v" + release.version, release.version.split("-")[1]].includes(version),
      chapter + " refers to " + version + " but the website targets " + release.version);
  }
}

const aliases = new Map();
for (const line of read(path.join(dist, "_redirects")).trim().split("\n").filter(Boolean)) {
  const [from, to, status] = line.split(/\s+/);
  check(!aliases.has(from), `Duplicate redirect ${from}`);
  check(status === "301", `Not a permanent redirect: ${line}`);
  check(pages.includes(to), `Redirect points to missing route ${to}`);
  aliases.set(from, to);
}
for (const [slug, target] of Object.entries(docRedirects(docs))) {
  for (const suffix of ["", "/"]) {
    const legacy = `/docs/${slug}${suffix}`;
    check(aliases.get(legacy) === target, `${legacy} should redirect to ${target}`);
  }
}

const htmlByPath = new Map(pages.map((route) => [route, read(htmlPath(route))]));
for (const [route, html] of htmlByPath) {
  const nav = html.match(/<nav\b[^>]*aria-label="Primary"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
  const hrefs = attr(nav, "href");
  check(JSON.stringify(hrefs) === JSON.stringify(["/", ...mobileSiteLinks.map(({ href }) => href)]),
    `${route}: missing or unordered pre-rendered primary links`);
  for (const href of hrefs) {
    const current = currentSiteLink(href, route);
    if (current) {
      check((nav.match(/<a\b[^>]*>/g) ?? [])
        .some(tag => tag.includes(`href="${href}"`) && tag.includes(`aria-current="${current}"`)),
        `${route}: wrong static active state for ${href}`);
    }
  }
}
for (const doc of docs) {
  const html = htmlByPath.get(doc.path);
  const ids = attr(html, "id");
  const h1s = [...html.matchAll(/<h1\b[^>]*>([^<]+)<\/h1>/g)].map((m) => unescape(m[1]));
  check(h1s.length === 1 && h1s[0] === doc.meta.title, `${doc.path}: missing or incorrect static h1`);
  check(html.includes('class="docs-prose"') && html.includes("<article"), `${doc.path}: missing static article`);
  check(html.includes(`rel="canonical" href="${site.origin}${doc.path}"`), `${doc.path}: unexpected canonical URL`);
  const docVersion = doc.meta.section === "specification" ? SPECIFICATION_VERSION : release.version;
  check(html.includes(`Release v${docVersion}`) && html.includes(`"version":"${docVersion}"`), `${doc.path}: wrong release metadata`);
  check(JSON.stringify(ids) === JSON.stringify([...new Set(ids)]), `${doc.path}: duplicate anchor IDs`);
  for (const heading of doc.headings) check(ids.includes(heading.id), `${doc.path}: missing #${heading.id}`);
}
check(/<h1>Ochre Documentation<\/h1>/.test(htmlByPath.get("/docs")), "/docs: missing static index");
const specification = docs.filter((doc) => doc.meta.section === "specification");
check(specification.length === 15, "Expected 15 Specification chapters");
check(specification.some((doc) => doc.path === SPECIFICATION_PATH), "Missing canonical Specification landing page");
check(!aliases.has(SPECIFICATION_PATH), "Specification landing page must not be an alias");
const specAnchors = specification.flatMap((doc) => doc.headings.filter((heading) => heading.id.startsWith("spec-")).map((heading) => heading.id));
check(specAnchors.every((id) => /^spec-[a-z]+-[0-9]{3}$/.test(id)), "Specification anchors must be stable rule IDs");
check(new Set(specAnchors).size === specAnchors.length && specAnchors.length >= 20, "Specification rule IDs must be distinct");
for (const doc of specification) {
  const html = htmlByPath.get(doc.path);
  check(html.includes("Working Draft") && html.includes('aria-label="Breadcrumb"'), `${doc.path}: missing draft status or breadcrumbs`);
}
const index = htmlByPath.get("/docs");
check(index.indexOf("<h2>Reference</h2>") < index.indexOf("<h2>Specification</h2>")
  && index.indexOf("<h2>Specification</h2>") < index.indexOf("<h2>Internals</h2>"), "Incorrect Specification order in docs index");

const about = htmlByPath.get("/about");
check(about.includes('rel="canonical" href="https://ochrelang.org/about"'), "/about: wrong canonical URL");
check(about.includes('"@type":"AboutPage"') && about.includes(`Release v${release.version}`), "/about: missing page or release metadata");
check(about.includes("<h1 class=\"subpage-title\">A language that forges fast.</h1>"), "/about: missing static hero");
for (const section of ["why", "philosophy", "how", "today", "roadmap", "open", "try"]) {
  check(about.includes(`id="${section}"`), `/about: missing static section #${section}`);
}
for (const href of ["/docs/learn/five-minute-tour", "/docs", "/playground", "/docs/internals/architecture",
  "/docs/reference/known-issues", "/docs/reference/compatibility-matrix",
  "https://github.com/ochre-sh/ochre", "https://github.com/ochre-sh/ochre/issues"]) {
  check(attr(about, "href").includes(href), `/about: missing static link to ${href}`);
}

let internalCount = 0;
for (const [route, html] of htmlByPath) {
  const url = new URL(route, site);
  for (const href of attr(html, "href")) {
    if (!href || href.startsWith("mailto:") || href.startsWith("javascript:")) continue;
    let target;
    try { target = new URL(href, url); }
    catch { errors.push(`${route}: invalid URL ${href}`); continue; }
    if (target.origin !== site.origin) continue;
    internalCount++;
    const pathname = aliases.get(target.pathname) ?? (target.pathname.replace(/\/+$/, "") || "/");
    const targetHtml = htmlByPath.get(pathname);
    if (targetHtml !== undefined) {
      if (target.hash) {
        let fragment;
        try { fragment = decodeURIComponent(target.hash.slice(1)); }
        catch { errors.push(`${route}: malformed hash in ${href}`); continue; }
        check(attr(targetHtml, "id").includes(fragment), `${route}: unresolved anchor ${href}`);
      }
    } else {
      const file = relativePath(pathname);
      check(fs.existsSync(file) && fs.statSync(file).isFile(), `${route}: unresolved internal link ${href}`);
    }
  }
}

const sitemap = read(path.join(dist, "sitemap.xml"));
const robots = read(path.join(dist, "robots.txt"));
const llms = read(path.join(dist, "llms.txt"));
check(read(path.join(dist, "llm.txt")) === llms, "llm.txt must match the llms.txt index");
const llmsFull = read(path.join(dist, "llms-full.txt"));
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(new Set(sitemapUrls).size === sitemapUrls.length, "Sitemap contains duplicate URLs");
check(sitemapUrls.length === pages.length, "Sitemap does not match known routes");
for (const route of pages) check(sitemapUrls.includes(`${site.origin}${route}`), `Sitemap missing ${route}`);
check(robots.includes(`Sitemap: ${site.origin}/sitemap.xml`), "Robots sitemap URL missing");
check(llms.includes(`(v${release.version})`) && llmsFull.includes(`Release: v${release.version}`), "Crawler docs release metadata missing");
check(llms.includes(`[About Ochre](${site.origin}/about)`), "llms.txt missing About page");
for (const doc of docs) {
  check(llms.includes(`(${site.origin}${doc.path})`), `llms.txt missing ${doc.path}`);
  check(llmsFull.includes(`URL: ${site.origin}${doc.path}`), `llms-full.txt missing ${doc.path}`);
}
for (const [file, heading] of [["404.html", "Page not found"], ["docs/404.html", "Documentation page not found"]]) {
  const html = read(path.join(dist, file));
  check(html.includes(`<h1>${heading}</h1>`) && html.includes('content="noindex"') && !html.includes("<script"),
    `${file}: missing noindex or static not-found heading`);
}
const worker = JSON.parse(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8"));
check(worker.assets.not_found_handling === "404-page" && worker.assets.html_handling === "drop-trailing-slash",
  "Workers assets must serve custom 404s and canonical slashless HTML");

const extra = process.argv.slice(2);
if (extra.length) {
  if (extra.length !== 2 || extra[0] !== "--origin") throw new Error("Use --origin https://your-preview.example");
  const origin = new URL(extra[1]);
  const responses = [
    ...pages.map((url) => ({ url, status: 200, content: url === "/about" ? /Where Ochre stands today/ : url.startsWith("/docs") ? /<main\b/ : null })),
    ...assets.map((url) => ({ url, status: 200 })),
    ...[...aliases].map(([url, location]) => ({ url, status: 301, location })),
    { url: "/docs/definitely-not-a-chapter-docs-qa", status: 404, content: /Documentation page not found/ },
    { url: "/definitely-not-a-page-docs-qa", status: 404, content: /Page not found/ },
  ];
  for (const item of responses) {
    try {
      const response = await fetch(new URL(item.url, origin), { redirect: "manual", signal: AbortSignal.timeout(10000) });
      check(response.status === item.status, `HTTP ${item.url}: ${response.status}, expected ${item.status}`);
      if (item.location) {
        const location = response.headers.get("location");
        check(location && new URL(location, origin).pathname === item.location, `HTTP ${item.url}: wrong redirect to ${location}`);
      }
      if (item.content) check(item.content.test(await response.text()), `HTTP ${item.url}: missing expected HTML`);
      else await response.body?.cancel();
    } catch (error) { errors.push(`HTTP ${item.url}: ${error.message}`); }
  }
  console.log(`Probed ${responses.length} HTTP responses on ${origin.origin}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Verified ${docs.length} chapters, ${pages.length} generated HTML routes, ${aliases.size} redirects, ${internalCount} internal links/anchors, 4 crawler files, and 2 static 404 pages.`);
}
