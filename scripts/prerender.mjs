import fs from "node:fs";
import path from "node:path";
import { parseDoc } from "../src/docs/markdown.ts";

const ROOT = path.resolve(import.meta.dir, "..");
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
          const th = b.headers.map((h) => `<th>${renderInlineHtml(h)}</th>`).join("");
          const tr = b.rows
            .map(
              (r) =>
                `<tr>${r.map((c) => `<td>${renderInlineHtml(c)}</td>`).join("")}</tr>`
            )
            .join("");
          return `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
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

function injectMeta(template, { title, description, url, bodyHtml, jsonLd }) {
  let html = template;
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
    html = html.replace(
      "</head>",
      `  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n  </head>`
    );
  }

  if (bodyHtml) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${bodyHtml}</div>`
    );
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

const SECTION_ORDER = { learn: 0, guides: 1, reference: 2, internals: 3 };
const docs = walk(DOCS_DIR)
  .map((file) => parseDoc(fs.readFileSync(file, "utf8")))
  .sort((a, b) => {
    const d = SECTION_ORDER[a.meta.section] - SECTION_ORDER[b.meta.section];
    return d !== 0 ? d : a.meta.order - b.meta.order;
  });

// 1. Pre-render every documentation chapter
for (const doc of docs) {
  const fullUrl = `${SITE_URL}${doc.path}`;
  const title = `${doc.meta.title} · Docs — Ochre`;
  const articleHtml = `<main class="docs-shell"><article class="docs-article-pane"><header><p>${escapeHtml(doc.meta.eyebrow)}</p><h1>${escapeHtml(doc.meta.title)}</h1><p>${escapeHtml(doc.meta.description)}</p></header>${renderBlocksHtml(doc.blocks)}</article></main>`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: doc.meta.title,
    description: doc.meta.description,
    url: fullUrl,
    dateModified: TODAY,
    proficiencyLevel:
      doc.meta.section === "learn"
        ? "Beginner"
        : doc.meta.section === "internals"
          ? "Expert"
          : "Intermediate",
    author: { "@type": "Organization", name: "Ochre Contributors" },
  };

  const html = injectMeta(template, {
    title,
    description: doc.meta.description,
    url: fullUrl,
    bodyHtml: articleHtml,
    jsonLd,
  });
  writeRouteHtml(doc.path, html);
}

// 2. Pre-render /docs index (same content as first Learn chapter)
if (docs[0]) {
  const first = docs[0];
  const html = injectMeta(template, {
    title: "Documentation — Ochre Programming Language",
    description:
      "Learn Ochre from first program to concurrency, guides, language reference, and compiler internals.",
    url: `${SITE_URL}/docs`,
    bodyHtml: `<main class="docs-shell"><article><h1>Ochre Documentation</h1><p>${escapeHtml(first.meta.description)}</p>${renderBlocksHtml(first.blocks)}</article></main>`,
  });
  writeRouteHtml("/docs", html);
}

// 3. Pre-render top-level marketing pages
const staticPages = [
  {
    path: "/features",
    title: "Features — Ochre",
    description:
      "Zero null, explicit T?/T!E error handling, deep immutability, Copy-on-Write value semantics, colorless concurrency, and Cranelift native AOT.",
  },
  {
    path: "/benchmarks",
    title: "Benchmarks — Ochre",
    description:
      "Ochre Bytecode VM vs Cranelift Native AOT: 166x speedup on fib(35) (61.62s down to 0.37s) with a 173 KB gzipped WASM runtime.",
  },
  {
    path: "/about",
    title: "About — Ochre",
    description:
      "What Ochre is, why it exists, its 8-crate Rust compiler architecture, and roadmap.",
  },
];

for (const p of staticPages) {
  const html = injectMeta(template, {
    title: p.title,
    description: p.description,
    url: `${SITE_URL}${p.path}`,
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
const sectionNames = {
  learn: "Learn",
  guides: "Guides",
  reference: "Reference",
  internals: "Internals",
};

const llmsLines = [
  "# Ochre Programming Language Documentation (v0.1.0-alpha.4)",
  "",
  "> Ochre (.och) is a statically typed, general-purpose programming language written in Rust with zero null, explicit T?/T!E error handling, deep immutability, Copy-on-Write value semantics, colorless concurrency, and Cranelift native AOT compilation.",
  "",
  `- Website: ${SITE_URL}`,
  `- Repository: https://github.com/ochre-sh/ochre`,
  `- Full Markdown Corpus: ${SITE_URL}/llms-full.txt`,
  "",
];

for (const sec of ["learn", "guides", "reference", "internals"]) {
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
      `# ${d.meta.title}\n\nURL: ${SITE_URL}${d.path}\nSection: ${d.meta.eyebrow}\nSummary: ${d.meta.description}\n\n${d.rawBody}\n`
  )
  .join("\n---\n\n");
fs.writeFileSync(path.join(DIST_DIR, "llms-full.txt"), llmsFull, "utf8");

console.log(
  `✓ Pre-rendered ${docs.length + staticPages.length + 1} routes + generated sitemap.xml, robots.txt, llms.txt, llms-full.txt`
);
