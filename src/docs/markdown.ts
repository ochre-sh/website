export const DOC_SECTIONS_META = [
  { id: "learn", label: "Learn", tagline: "Step-by-step book from first program to concurrency and testing." },
  { id: "guides", label: "Guides", tagline: "End-to-end projects: CLIs, REST APIs, task processors, and native builds." },
  { id: "reference", label: "Reference", tagline: "Syntax, types, operators, stdlib, CLI, diagnostics, and compatibility." },
  { id: "specification", label: "Specification", tagline: "Versioned working draft of the language's observable behavior." },
  { id: "internals", label: "Internals", tagline: "How Ochre's compiler, bytecode VM, CoW memory, and Cranelift AOT work." },
] as const;

export type DocSectionId = (typeof DOC_SECTIONS_META)[number]["id"];

export type CalloutKind = "note" | "tip" | "important" | "warning" | "caution";

export interface DocFrontmatter {
  title: string;
  section: DocSectionId;
  slug: string;
  order: number;
  eyebrow: string;
  description: string;
  status?: "stable-alpha" | "experimental" | "vm-only" | "planned" | "working-draft";
}

export interface TocHeading {
  level: 2 | 3;
  text: string;
  id: string;
}

export type MdBlock =
  | { type: "heading"; level: 2 | 3; text: string; id: string }
  | { type: "paragraph"; text: string }
  | {
      type: "code";
      lang: string;
      meta: string[];
      code: string;
    }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "callout"; kind: CalloutKind; title: string; body: string }
  | { type: "details"; summary: string; blocks: MdBlock[] }
  | { type: "hr" };

export interface ParsedDoc {
  meta: DocFrontmatter;
  path: string;
  blocks: MdBlock[];
  headings: TocHeading[];
  plainText: string;
  rawBody: string;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function parseFrontmatter(raw: string): {
  meta: DocFrontmatter;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    throw new Error("Markdown doc is missing YAML frontmatter");
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    throw new Error("Unterminated YAML frontmatter");
  }
  const fmText = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trim();

  const map: Record<string, string> = {};
  for (const line of fmText.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colon = trimmed.indexOf(":");
    if (colon === -1) continue;
    const key = trimmed.slice(0, colon).trim();
    let val = trimmed.slice(colon + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    map[key] = val;
  }

  const meta: DocFrontmatter = {
    title: map.title || "Untitled",
    section: (map.section as DocSectionId) || "learn",
    slug: map.slug || "untitled",
    order: Number(map.order || "99"),
    eyebrow: map.eyebrow || "",
    description: map.description || "",
    status: map.status as DocFrontmatter["status"],
  };

  return { meta, body };
}

function parseTableRow(row: string): string[] {
  const cells: string[] = [];
  const line = row.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  let ticks = 0;
  let cell = "";
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "\\" && line[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (ch === "`") {
      let end = i + 1;
      while (line[end] === "`") end++;
      const count = end - i;
      if (ticks === 0) ticks = count;
      else if (count === ticks) ticks = 0;
      cell += line.slice(i, end);
      i = end - 1;
    } else if (ch === "|" && ticks === 0) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += ch;
    }
  }
  cells.push(cell.trim());
  return cells;
}

export function parseMarkdownBlocks(
  body: string,
  headings?: TocHeading[],
  usedIds = new Map<string, number>()
): MdBlock[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: MdBlock[] = [];

  const uniqueId = (base: string) => {
    const count = usedIds.get(base) ?? 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Blank line
    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Collapsible <details> block (for exercises & solutions)
    if (trimmed.startsWith("<details")) {
      let summary = "Show Solution";
      const innerLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("</details>")) {
        const cur = lines[i].trim();
        const sumMatch = cur.match(/^<summary>(.*?)<\/summary>$/);
        if (sumMatch) {
          summary = sumMatch[1].trim();
        } else {
          innerLines.push(lines[i]);
        }
        i++;
      }
      if (i < lines.length) i++; // consume </details>
      blocks.push({
        type: "details",
        summary,
        blocks: parseMarkdownBlocks(innerLines.join("\n").trim(), undefined, usedIds),
      });
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```(.*)$/);
    if (fenceMatch) {
      const info = fenceMatch[1].trim().split(/\s+/).filter(Boolean);
      const lang = info[0] || "text";
      const meta = info.slice(1);
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // closing ```
      blocks.push({
        type: "code",
        lang,
        meta,
        code: codeLines.join("\n"),
      });
      continue;
    }

    // Headings (## and ###)
    const hMatch = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length as 2 | 3;
      const text = hMatch[2].trim();
      // Rule anchors depend on the rule ID, not copy that may change later.
      const ruleId = text.match(/^(SPEC-[A-Z]+-[0-9]{3})(?=\s|$)/)?.[1];
      const id = uniqueId(ruleId ? ruleId.toLowerCase() : slugifyHeading(text));
      blocks.push({ type: "heading", level, text, id });
      if (headings) {
        headings.push({ level, text, id });
      }
      i++;
      continue;
    }

    // Callout / blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const first = quoteLines[0] || "";
      const alertMatch = first.match(
        /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i
      );
      if (alertMatch) {
        const kind = alertMatch[1].toLowerCase() as CalloutKind;
        const customTitle = alertMatch[2].trim();
        const defaultTitles: Record<CalloutKind, string> = {
          note: "Note",
          tip: "Tip",
          important: "Important",
          warning: "Warning",
          caution: "Caution",
        };
        blocks.push({
          type: "callout",
          kind,
          title: customTitle || defaultTitles[kind],
          body: quoteLines.slice(1).join(" ").trim(),
        });
      } else {
        blocks.push({
          type: "callout",
          kind: "note",
          title: "Note",
          body: quoteLines.join(" ").trim(),
        });
      }
      continue;
    }

    // Markdown table
    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())
    ) {
      const headers = parseTableRow(lines[i]);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // Paragraph (consume until blank line or next block starter)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith("```") ||
        cur.startsWith("##") ||
        cur.startsWith(">") ||
        cur.startsWith("<details") ||
        /^---+$/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        (cur.startsWith("|") &&
          i + 1 < lines.length &&
          /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim()))
      ) {
        break;
      }
      paraLines.push(cur);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }
  }

  return blocks;
}

export function stripMarkdownForSearch(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseDoc(raw: string): ParsedDoc {
  const { meta, body } = parseFrontmatter(raw);
  const headings: TocHeading[] = [];
  const blocks = parseMarkdownBlocks(body, headings);
  return {
    meta,
    path: meta.section === "specification" && meta.slug === "introduction"
      ? "/docs/specification"
      : `/docs/${meta.section}/${meta.slug}`,
    blocks,
    headings,
    plainText: stripMarkdownForSearch(body),
    rawBody: body,
  };
}

export function compareDocs(a: ParsedDoc, b: ParsedDoc): number {
  return DOC_SECTIONS_META.findIndex((section) => section.id === a.meta.section)
    - DOC_SECTIONS_META.findIndex((section) => section.id === b.meta.section)
    || a.meta.order - b.meta.order;
}
