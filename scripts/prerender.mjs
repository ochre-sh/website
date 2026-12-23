import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { compareDocs, DOC_SECTIONS_META, parseDoc } from "../src/docs/markdown.ts";
import { SPECIFICATION_PATH, SPECIFICATION_VERSION } from "../src/docs/specification.ts";
import { docRedirects } from "../src/docs/routes.ts";
import { currentSiteLink, mobileSiteLinks } from "../src/site-links.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, "src/docs/release.json"), "utf8"));
const DOCS_DIR = path.join(ROOT, "src/content/docs");
const DIST_DIR = path.join(ROOT, "dist");
const SITE_URL = "https://ochrelang.org";
const TODAY = new Date().toISOString().slice(0, 10);

function walk(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walk(full));
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderInlineHtml(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

function renderBlocksHtml(blocks) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return `<h${b.level} id="${escapeHtml(b.id)}">${renderInlineHtml(b.text)}</h${b.level}>`;
        case "paragraph":
          return `<p>${renderInlineHtml(b.text)}</p>`;
        case "code":
          return `<pre><code class="language-${escapeHtml(b.lang)}">${escapeHtml(b.code)}</code></pre>`;
        case "list": {
          const tag = b.ordered ? "ol" : "ul";
          return `<${tag}>${b.items.map((it) => `<li>${renderInlineHtml(it)}</li>`).join("")}</${tag}>`;
        }
        case "table": {
          const th = b.headers.map((h) => `<th scope="col">${renderInlineHtml(h)}</th>`).join("");
          const tr = b.rows
            .map(
              (r) =>
                `<tr>${r.map((c) => `<td>${renderInlineHtml(c)}</td>`).join("")}</tr>`
            )
            .join("");
          return `<div class="doc-table-wrap" role="region" aria-label="${escapeHtml(b.headers.join(", "))}" tabindex="0"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
        }
        case "callout":
          return `<aside><strong>${escapeHtml(b.title)}:</strong> ${renderInlineHtml(b.body)}</aside>`;
        case "details":
          return `<details><summary>${escapeHtml(b.summary)}</summary>${renderBlocksHtml(b.blocks)}</details>`;
        case "hr":
          return "<hr />";
        default:
          return "";
      }
    })
    .join("\n");
}

function renderSiteNavigation(pathname) {
  const link = ({ href, label, brand = false }) => {
    const current = currentSiteLink(href, pathname);
    return `<a href="${escapeHtml(href)}"${brand ? ' class="brand"' : ""}${current ? ` aria-current="${current}"` : ""}>${brand ? '<img class="brand-symbol" src="/brand/ochre-mark.png" alt="" width="24" height="24" decoding="async"/><span class="brand-wordmark" aria-hidden="true"></span><span class="sr-only">ochre</span>' : escapeHtml(label)}</a>`;
  };
  return `<nav class="container static-site-navigation" aria-label="Primary">${[
    { href: "/", label: "ochre", brand: true }, ...mobileSiteLinks,
  ].map(link).join("")}</nav>`;
}

function injectBody(template, body) {
  return template.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

function injectMeta(template, { title, description, url, bodyHtml, jsonLd, noIndex = false }) {
  let html = template;
  // Route-level CSS is code split for interactive navigation. Static/no-JS
  // documentation receives the same scoped stylesheet without loading it on home.
  if (new URL(url).pathname.startsWith("/docs")) {
    const docsCss = fs.readdirSync(path.join(DIST_DIR, "assets")).filter(name => /^docs-redesign-.*\.css$/.test(name));
    if (docsCss.length === 1) html = html.replace("</head>", `<link rel="stylesheet" href="/assets/${docsCss[0]}">\n</head>`);
  }
  const escTitle = escapeHtml(title);
  const escDesc = escapeHtml(description);
  const escUrl = escapeHtml(url);

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${escUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${escUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${escTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"[\s\S]*?\/>/,
    `<meta name="twitter:url" content="${escUrl}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${escTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escDesc}" />`
  );

  if (jsonLd) {
    html = html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, "");
    html = html.replace(
      "</head>",
      () => `  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>\n  </head>`
    );
  }

  if (bodyHtml) {
    html = injectBody(html, renderSiteNavigation(noIndex ? "/404" : new URL(url).pathname) + bodyHtml);
  }

  if (noIndex) {
    // No application boot: an unknown route must remain a not-found page.
    html = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<link\s+rel="canonical"[^>]*>/i, "")
      .replace("</head>", '<meta name="robots" content="noindex" /></head>');
  }
  return html;
}

function writeRouteHtml(routePath, html) {
  const clean = routePath.replace(/^\/+|\/+$/g, "");
  const outDir = clean ? path.join(DIST_DIR, clean) : DIST_DIR;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
}

const template = fs.readFileSync(path.join(DIST_DIR, "index.html"), "utf8");


const docs = walk(DOCS_DIR).map((file) => parseDoc(fs.readFileSync(file, "utf8"))).sort(compareDocs);
const versionFor = (doc) => doc.meta.section === "specification" ? SPECIFICATION_VERSION : version;
const sectionNames = Object.fromEntries(DOC_SECTIONS_META.map(({ id, label }) => [id, label]));
const docIndexHtml = Object.entries(sectionNames).map(([id, label]) =>
  `<section><h2>${label}</h2><ul>${docs.filter((d) => d.meta.section === id).map((d) =>
    `<li><a href="${escapeHtml(d.path)}">${escapeHtml(d.meta.title)}</a></li>`
  ).join("")}</ul></section>`
).join("");

function renderDoc(doc, index) {
  const prev = docs[index - 1];
  const next = docs[index + 1];
  const pageLink = (item, rel, prefix) => item
    ? `<a href="${escapeHtml(item.path)}" rel="${rel}">${prefix} ${escapeHtml(item.meta.title)}</a>` : "";
  const tocHtml = doc.headings.length
    ? `<nav aria-label="On this page"><ul>${doc.headings.map((h) =>
      `<li><a href="#${escapeHtml(h.id)}">${renderInlineHtml(h.text)}</a></li>`
    ).join("")}</ul></nav>` : "";
  const draft = doc.meta.section === "specification";
  const breadcrumbs = draft ? `<nav aria-label="Breadcrumb"><a href="/docs">Docs</a> / ${doc.path === SPECIFICATION_PATH
    ? '<span aria-current="page">Specification</span>'
    : `<a href="${SPECIFICATION_PATH}">Specification</a> / <span aria-current="page">${escapeHtml(doc.meta.title)}</span>`}</nav>` : "";
  return `<main class="docs-shell"><article class="docs-article-pane">${breadcrumbs}
    <header class="docs-article-header"><p>${escapeHtml(doc.meta.eyebrow)}</p><h1 class="docs-article-title">${escapeHtml(doc.meta.title)}</h1><p class="docs-article-lead">${escapeHtml(doc.meta.description)}</p><p>${draft ? "Working Draft · " : ""}Release v${escapeHtml(versionFor(doc))}</p></header>
    <details><summary>Browse chapters</summary>${docIndexHtml}</details>
    <div class="docs-prose">${tocHtml}${renderBlocksHtml(doc.blocks)}</div>
    <nav class="docs-prev-next" aria-label="Chapter pagination">${pageLink(prev, "prev", "Previous:")}${pageLink(next, "next", "Next:")}</nav>
  </article></main>`;
}

// 1. Pre-render every documentation chapter.
const paths = new Set(docs.map((doc) => doc.path));
if (docs.length !== paths.size) throw new Error("Duplicate documentation routes");
for (const [index, doc] of docs.entries()) {
  const fullUrl = `${SITE_URL}${doc.path}`;
  const html = injectMeta(template, {
    title: `${doc.meta.title} · Docs — Ochre`,
    description: doc.meta.description,
    url: fullUrl,
    bodyHtml: renderDoc(doc, index),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: doc.meta.title,
      description: doc.meta.description,
      url: fullUrl,
      dateModified: TODAY,
      version: versionFor(doc),
      proficiencyLevel: doc.meta.section === "learn" ? "Beginner"
        : doc.meta.section === "internals" ? "Expert" : "Intermediate",
      author: { "@type": "Organization", name: "Ochre Contributors" },
    },
  });
  writeRouteHtml(doc.path, html);
}

// 2. Build a crawlable index and canonical redirects for old public URLs.
writeRouteHtml("/docs", injectMeta(template, {
  title: "Documentation — Ochre Programming Language",
  description: "Learn Ochre from first program to concurrency, guides, language reference, specification, and compiler internals.",
  url: `${SITE_URL}/docs`,
  bodyHtml: `<main class="docs-shell"><article class="docs-article-pane"><h1>Ochre Documentation</h1><p>Release v${escapeHtml(version)}</p><div class="docs-prose">${docIndexHtml}</div></article></main>`,
}));
const redirects = Object.entries(docRedirects(docs)).flatMap(([slug, canonical]) => {
  if (!paths.has(canonical)) throw new Error(`Legacy documentation alias ${slug} points to missing ${canonical}`);
  return [`/docs/${slug} ${canonical} 301`, `/docs/${slug}/ ${canonical} 301`];
});
fs.writeFileSync(path.join(DIST_DIR, "_redirects"), `${redirects.join("\n")}\n`);
const notFoundHtml = (docsOnly) => injectMeta(template, {
  title: docsOnly ? "Documentation page not found — Ochre" : "Page not found — Ochre",
  description: "This page does not exist. Browse the Ochre documentation to find the current chapter.",
  url: `${SITE_URL}/docs`,
  bodyHtml: `<main class="docs-shell"><article class="docs-article-pane"><h1>${docsOnly ? "Documentation page not found" : "Page not found"}</h1><p><a href="/docs">Browse Ochre documentation</a></p></article></main>`,
  noIndex: true,
});
fs.writeFileSync(path.join(DIST_DIR, "404.html"), notFoundHtml(false));
fs.writeFileSync(path.join(DIST_DIR, "docs", "404.html"), notFoundHtml(true));

// 3. Pre-render top-level marketing pages. Render the About article from the
// same React component as the client, so JS-free visitors get the full page.
async function buildAboutPage() {
  const outDir = fs.mkdtempSync(path.join(ROOT, ".about-ssr-"));
  try {
    await build({
      root: ROOT,
      configFile: false,
      esbuild: { jsx: "automatic" },
      logLevel: "error",
      build: { ssr: "src/pages/about-server.tsx", outDir, copyPublicDir: false },
    });
    const { aboutMeta, renderAboutPage, renderStaticPages, changelogMeta, packagesMeta } = await import(pathToFileURL(path.join(outDir, "about-server.js")).href);
    return {
      path: "/about",
      ...aboutMeta,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: aboutMeta.title,
        description: aboutMeta.description,
        url: `${SITE_URL}/about`,
      },
      bodyHtml: `<main class="container">${renderAboutPage()}</main>`,
      other: renderStaticPages(), changelogMeta, packagesMeta,
    };
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
}
const about = await buildAboutPage();
const rendered = about.other;
writeRouteHtml("/", injectBody(template, renderSiteNavigation("/") + rendered.home + rendered.footer));
const staticPages = [
  {
    path: "/playground",
    title: "Ochre Playground",
    description: "Try Ochre in the browser with the WebAssembly-powered playground.",
    bodyHtml: rendered.playground,
  },
  {
    path: "/features",
    title: "Features — Ochre",
    description:
      "Explore optional values, explicit errors, immutable bindings, collection value semantics, tasks and Cranelift native builds.",
    bodyHtml: `<main class="container">${rendered.features}</main>`,
  },
  {
    path: "/benchmarks",
    title: "Benchmarks — Ochre",
    description:
      "Measured Ochre alpha.8 bytecode VM and experimental native AOT results for fib(35), with methodology and limitations.",
    bodyHtml: `<main class="container">${rendered.benchmarks}</main>`,
  },
  about,
  {path:"/changelog", ...about.changelogMeta, bodyHtml:`<main class="container">${rendered.changelog}</main>`},
  {path:"/packages", ...about.packagesMeta, bodyHtml:`<main class="container">${rendered.packages}</main>`},
];

for (const p of staticPages) {
  const html = injectMeta(template, {
    title: p.title,
    description: p.description,
    url: `${SITE_URL}${p.path}`,
    jsonLd: p.jsonLd,
    bodyHtml: (p.bodyHtml ? p.bodyHtml + rendered.footer : undefined) ?? `<main class="docs-shell"${p.path === "/playground" ? ' id="playground"' : ""}><h1>${escapeHtml(p.title)}</h1><p>${escapeHtml(p.description)}</p></main>`,
  });
  writeRouteHtml(p.path, html);
}

// 4. Generate sitemap.xml
const allUrls = [
  { loc: `${SITE_URL}/`, priority: "1.0" },
  { loc: `${SITE_URL}/docs`, priority: "0.95" },
  ...staticPages.map((p) => ({ loc: `${SITE_URL}${p.path}`, priority: "0.8" })),
  ...docs.map((d) => ({
    loc: `${SITE_URL}${d.path}`,
    priority: d.meta.section === "learn" ? "0.9" : "0.85",
  })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemapXml, "utf8");

// 5. Generate robots.txt
const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), robotsTxt, "utf8");

// 6. Generate llms.txt & llms-full.txt
const llmsLines = [
  `# Ochre Programming Language Documentation (v${version})`,
  "",
  "> Ochre (.och) is an alpha-stage, statically typed programming language implemented in Rust. It has explicit optional values and errors, Copy-on-Write collection semantics, VM tasks, a WebAssembly playground, and a subset that compiles ahead of time with Cranelift. See the compatibility matrix and known issues before relying on a capability.",
  "",
  `- Website: ${SITE_URL}`,
  `- [About Ochre](${SITE_URL}${about.path}): ${about.description}`,
  `- Repository: https://github.com/ochre-sh/ochre`,
  `- Full Markdown Corpus: ${SITE_URL}/llms-full.txt`,
  "",
];

for (const { id: sec } of DOC_SECTIONS_META) {
  llmsLines.push(`## ${sectionNames[sec]}`);
  llmsLines.push("");
  for (const d of docs.filter((x) => x.meta.section === sec)) {
    llmsLines.push(
      `- [${d.meta.title}](${SITE_URL}${d.path}): ${d.meta.description}`
    );
  }
  llmsLines.push("");
}
fs.writeFileSync(path.join(DIST_DIR, "llms.txt"), llmsLines.join("\n"), "utf8");

const llmsFull = docs
  .map(
    (d) =>
      `# ${d.meta.title}\n\nURL: ${SITE_URL}${d.path}\nSection: ${d.meta.eyebrow}\nRelease: v${versionFor(d)}\nSummary: ${d.meta.description}\n\n${d.rawBody}\n`
  )
  .join("\n---\n\n");
fs.writeFileSync(path.join(DIST_DIR, "llms-full.txt"), llmsFull, "utf8");

console.log(
  `✓ Pre-rendered ${docs.length + staticPages.length + 1} routes + generated sitemap.xml, robots.txt, llms.txt, llms-full.txt`
);
