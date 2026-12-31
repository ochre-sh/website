import ControlIcon from "./ControlIcon";
import { useEffect, useRef, useState } from "react";
import { DOCS_BY_SECTION, DOC_SECTIONS_META } from "../docs/registry";
import release from "../docs/release.json";
import DocsSearch from "./DocsSearch";
import DocsSearchLabel from "./DocsSearchLabel";
import "../docs/docs-redesign.css";

export default function DocsIndex({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const priorFocus = useRef<HTMLElement | null>(null);
  const openSearch = () => {
    priorFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : trigger.current;
    setSearchOpen(true);
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!searchOpen) openSearch();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [searchOpen]);
  return (
    <main className="docs-shell docs-index-shell">
      <article className="docs-article-pane">
        <div className="docs-article-head docs-index-intro">
          <div className="eyebrow">Documentation · v{release.version}</div>
          <h1 className="docs-article-title">Ochre <em>Documentation</em></h1>
          <p className="docs-article-lead">Start with the <a className="text-link" href="/docs/learn/five-minute-tour">five-minute tour</a>, <a className="text-link" href="/docs/learn/alpha-9">pair with a coding agent</a> or <a className="text-link" href="/docs/learn/alpha-9#delegate-the-task">delegate a task</a> without learning the syntax first.</p>
          <button type="button" className="docs-search-trigger" aria-haspopup="dialog" onClick={openSearch} ref={trigger}>
            <DocsSearchLabel />
          </button>
        </div>
        <nav className="chapter-shortcuts" aria-label="Documentation sections">
          {DOC_SECTIONS_META.map(({ id, label }) => (
            <a key={id} href={`#${id}`}>{label} <span>{DOCS_BY_SECTION[id].length}</span></a>
          ))}
        </nav>
        <div className="docs-prose docs-index-sections">
          {DOC_SECTIONS_META.map((section) => (
            <section key={section.id} className="docs-index-section" aria-labelledby={section.id}>
              <h2 id={section.id}>{section.label}</h2>
              <p>{section.tagline}</p>
              <ul>
                {DOCS_BY_SECTION[section.id].map((doc) => (
                  <li key={doc.path}>
                    <a className="doc-link" href={doc.path} onClick={(e) => {
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      onNavigate(doc.path);
                    }}>{doc.meta.title} <span aria-hidden="true"><ControlIcon name="diagonal"/></span></a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
      <DocsSearch
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          window.requestAnimationFrame(() => priorFocus.current?.focus());
        }}
        onSelect={(path) => {
          setSearchOpen(false);
          onNavigate(path);
        }}
      />
    </main>
  );
}
