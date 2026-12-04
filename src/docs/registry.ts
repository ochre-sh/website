import { parseDoc, type DocSectionId, type ParsedDoc } from "./markdown";

export interface SectionInfo {
  id: DocSectionId;
  label: string;
  tagline: string;
}

export const DOC_SECTIONS_META: SectionInfo[] = [
  {
    id: "learn",
    label: "Learn",
    tagline: "Step-by-step book from first program to concurrency and testing.",
  },
  {
    id: "guides",
    label: "Guides",
    tagline: "End-to-end projects: CLIs, REST APIs, task processors, and native builds.",
  },
  {
    id: "reference",
    label: "Reference",
    tagline: "Syntax, types, operators, stdlib, CLI, diagnostics, and compatibility.",
  },
  {
    id: "internals",
    label: "Internals",
    tagline: "How Ochre's compiler, bytecode VM, CoW memory, and Cranelift AOT work.",
  },
];

const RAW_MODULES = import.meta.glob("../content/docs/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const SECTION_ORDER: Record<DocSectionId, number> = {
  learn: 0,
  guides: 1,
  reference: 2,
  internals: 3,
};

export const ALL_DOCS: ParsedDoc[] = Object.values(RAW_MODULES)
  .map((raw) => parseDoc(raw))
  .sort((a, b) => {
    const secDiff =
      SECTION_ORDER[a.meta.section] - SECTION_ORDER[b.meta.section];
    if (secDiff !== 0) return secDiff;
    return a.meta.order - b.meta.order;
  });

export const DOCS_BY_SECTION: Record<DocSectionId, ParsedDoc[]> = {
  learn: ALL_DOCS.filter((d) => d.meta.section === "learn"),
  guides: ALL_DOCS.filter((d) => d.meta.section === "guides"),
  reference: ALL_DOCS.filter((d) => d.meta.section === "reference"),
  internals: ALL_DOCS.filter((d) => d.meta.section === "internals"),
};

/** Backwards-compatible aliases for previously shared /docs/<slug> links */
export const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  "getting-started": "/docs/learn/installation-and-first-program",
  variables: "/docs/learn/variables-mutability-and-types",
  collections: "/docs/learn/collections",
  "control-flow": "/docs/learn/functions-and-control-flow",
  functions: "/docs/learn/functions-and-control-flow",
  "structs-enums": "/docs/learn/structs-and-enums",
  errors: "/docs/learn/option-and-result",
  concurrency: "/docs/learn/concurrency-and-channels",
  toolchain: "/docs/reference/cli",
  reference: "/docs/reference/stdlib",
  learn: "/docs/learn/what-is-ochre",
  guides: "/docs/guides/build-a-cli",
  internals: "/docs/internals/architecture",
};

export const DEFAULT_DOC_PATH = "/docs/learn/what-is-ochre";

export function resolveDocByPath(subpath?: string): ParsedDoc {
  const clean = (subpath || "").replace(/^\/+|\/+$/g, "");
  if (!clean) {
    return (
      ALL_DOCS.find((d) => d.path === DEFAULT_DOC_PATH) ?? ALL_DOCS[0]
    );
  }
  const alias = LEGACY_SLUG_REDIRECTS[clean];
  const targetPath = alias ?? `/docs/${clean}`;
  return (
    ALL_DOCS.find((d) => d.path === targetPath) ??
    ALL_DOCS.find((d) => d.meta.slug === clean) ??
    ALL_DOCS[0]
  );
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
