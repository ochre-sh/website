import { DOCS_BY_SECTION, DOC_SECTIONS_META } from "../docs/registry";
import release from "../docs/release.json";

export default function DocsIndex({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <main className="docs-shell">
      <article className="docs-article-pane">
        <div className="docs-article-head">
          <div className="eyebrow">Documentation · v{release.version}</div>
          <h1 className="docs-article-title">Ochre Documentation</h1>
          <p className="docs-article-lead">Learn the language, work through a project, look up a language rule, or explore how Ochre works.</p>
        </div>
        <div className="docs-prose">
          {DOC_SECTIONS_META.map((section) => (
            <section key={section.id} aria-labelledby={section.id}>
              <h2 id={section.id}>{section.label}</h2>
              <p>{section.tagline}</p>
              <ul>
                {DOCS_BY_SECTION[section.id].map((doc) => (
                  <li key={doc.path}>
                    <a className="doc-link" href={doc.path} onClick={(e) => {
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      onNavigate(doc.path);
                    }}>{doc.meta.title}</a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
