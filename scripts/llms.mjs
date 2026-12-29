import { DOC_SECTIONS_META } from "../src/docs/markdown.ts";
import { SPECIFICATION_VERSION } from "../src/docs/specification.ts";

export function documentationFiles(docs, version, aboutDescription, SITE_URL) {
  const versionFor = (doc) => doc.meta.section === "specification" ? SPECIFICATION_VERSION : version;
  const llmsLines = [
    `# Ochre Programming Language Documentation (v${version})`,
    "",
    "> Ochre (.och) is an alpha-stage, statically typed programming language implemented in Rust. It has explicit optional values and errors, Copy-on-Write collection semantics, VM tasks, a WebAssembly playground, and a subset that compiles ahead of time with Cranelift. See the compatibility matrix and known issues before relying on a capability.",
    "",
    `- Website: ${SITE_URL}`,
    `- [About Ochre](${SITE_URL}/about): ${aboutDescription}`,
    `- Repository: https://github.com/ochre-sh/ochre`,
    `- Full Markdown Corpus: ${SITE_URL}/llms-full.txt`,
    "",
  ];

  for (const { id: sec, label } of DOC_SECTIONS_META) {
    llmsLines.push(`## ${label}`);
    llmsLines.push("");
    for (const d of docs.filter((x) => x.meta.section === sec)) {
      llmsLines.push(
        `- [${d.meta.title}](${SITE_URL}${d.path}): ${d.meta.description}`
      );
    }
    llmsLines.push("");
  }

  const llmsFull = docs
    .map(
      (d) =>
        `# ${d.meta.title}\n\nURL: ${SITE_URL}${d.path}\nSection: ${d.meta.eyebrow}\nRelease: v${versionFor(d)}\nSummary: ${d.meta.description}\n\n${d.rawBody}\n`
    )
    .join("\n---\n\n");
  const index = llmsLines.join("\n");
  return { "llms.txt": index, "llm.txt": index, "llms-full.txt": llmsFull };
}
