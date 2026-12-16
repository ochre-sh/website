import { previewAlpha8 } from "./preview";
import previewGuide from "../content/alpha8.md?raw";
import { DEFAULT_DOC_PATH, docRedirects } from "./routes";
import { compareDocs, slugifyHeading, DOC_SECTIONS_META, parseDoc, type DocSectionId, type ParsedDoc } from "./markdown";

export { DOC_SECTIONS_META };

const RAW_MODULES = import.meta.glob("../content/docs/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const sources = Object.values(RAW_MODULES);
if (previewAlpha8) {
  sources.push(previewGuide);
  const tips: Record<string, [string, string]> = {
    "modules-and-imports": ["Import a module", "Omit .och or import a local package by alias."],
    cli: ["Use a local package", "Check your project entry and inspect local dependencies."],
    diagnostics: ["Fix an assignment", "Get spelling help when assigning to an unknown name."],
    stdlib: ["Save a roster", "Read lines and append UTF-8 text."],
    "five-minute-tour": ["Print a line", "Use say instead of println for the same output."],
    "variables-mutability-and-types": ["Give members a default role", "String is an alias for Str."],
    "structs-and-enums": ["Give members a default role", "Supply a field default once, then override it per instance."],
    "functions-and-control-flow": ["Number a roster", "Use for index, value in items to read the position and value together."],
    "strings-and-operators": ["Clean up names", "Chain text methods like name.trim().lower()."],
    collections: ["Add up hours", "Chain filter and sum with short callbacks."],
    "testing-and-debugging": ["Test a rule", "Give tests readable names with test blocks."],
    syntax: ["Print a line", "See the new syntax alongside the alpha.7 forms below."],
  };
  for (const [i, raw] of sources.entries()) {
    const slug = raw.match(/^slug: (.+)$/m)?.[1];
    const tip = slug && tips[slug];
    if (!tip) continue;
    const [heading, note] = tip;
    const link = "/docs/learn/alpha-8#" + slugifyHeading(heading);
    sources[i] = raw.replace(/^(---\n[\s\S]*?\n---\n)/, `$1\n**Alpha.8** ${note} [${heading}](${link}).\n`);
  }
}
export const ALL_DOCS: ParsedDoc[] = sources.map(parseDoc).sort(compareDocs);

export const DOCS_BY_SECTION = Object.fromEntries(
  DOC_SECTIONS_META.map(({ id }) => [id, ALL_DOCS.filter((doc) => doc.meta.section === id)]),
) as Record<DocSectionId, ParsedDoc[]>;

export { DEFAULT_DOC_PATH, LEGACY_SLUG_REDIRECTS } from "./routes";

const DOC_REDIRECTS = docRedirects(ALL_DOCS);

export function resolveDocByPath(subpath?: string): ParsedDoc | null {
  const clean = (subpath || "").replace(/^\/+|\/+$/g, "");
  const targetPath = !clean ? DEFAULT_DOC_PATH
    : Object.hasOwn(DOC_REDIRECTS, clean) ? DOC_REDIRECTS[clean]
    : `/docs/${clean}`;
  return ALL_DOCS.find((d) => d.path === targetPath) ?? null;
}

export function getPrevNext(doc: ParsedDoc): {
  prev: ParsedDoc | null;
  next: ParsedDoc | null;
} {
  const idx = ALL_DOCS.findIndex((d) => d.path === doc.path);
  return {
    prev: idx > 0 ? ALL_DOCS[idx - 1] : null,
    next: idx >= 0 && idx + 1 < ALL_DOCS.length ? ALL_DOCS[idx + 1] : null,
  };
}

export interface SearchHit {
  doc: ParsedDoc;
  headingId?: string;
  headingText?: string;
  snippet: string;
  score: number;
}

export function searchDocs(query: string, limit = 12): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);

  const hits: SearchHit[] = [];

  for (const doc of ALL_DOCS) {
    const titleLow = doc.meta.title.toLowerCase();
    const descLow = doc.meta.description.toLowerCase();
    const bodyLow = doc.plainText.toLowerCase();

    let score = 0;
    let matchedHeading: { id: string; text: string } | undefined;

    for (const term of terms) {
      if (titleLow.includes(term)) score += 30;
      if (titleLow.startsWith(term)) score += 20;
      if (descLow.includes(term)) score += 12;
      for (const h of doc.headings) {
        if (h.text.toLowerCase().includes(term)) {
          score += 18;
          if (!matchedHeading) matchedHeading = { id: h.id, text: h.text };
        }
      }
      if (bodyLow.includes(term)) score += 5;
    }

    if (score === 0) continue;

    // Extract contextual snippet
    const firstPos = bodyLow.indexOf(terms[0]);
    let snippet = doc.meta.description;
    if (firstPos !== -1) {
      const start = Math.max(0, firstPos - 55);
      const end = Math.min(doc.plainText.length, firstPos + 120);
      snippet =
        (start > 0 ? "…" : "") +
        doc.plainText.slice(start, end).trim() +
        (end < doc.plainText.length ? "…" : "");
    }

    hits.push({
      doc,
      headingId: matchedHeading?.id,
      headingText: matchedHeading?.text,
      snippet,
      score,
    });
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
