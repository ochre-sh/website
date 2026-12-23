import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import InteractiveCodeBlock from "../components/InteractiveCodeBlock";
import DocsSearch from "../components/DocsSearch";
import "../docs/docs-redesign.css";
import { type MdBlock, type ParsedDoc } from "../docs/markdown";
import release from "../docs/release.json";
import { SPECIFICATION_PATH, SPECIFICATION_VERSION } from "../docs/specification";
import {
  DOCS_BY_SECTION,
  DOC_SECTIONS_META,
  getPrevNext,
  resolveDocByPath,
} from "../docs/registry";

interface DocsPageProps {
  slug?: string;
  wasmReady: boolean;
  onNavigate: (path: string) => void;
  onTryCode: (code: string) => void;
}

function navigateLink(event: MouseEvent<HTMLAnchorElement>, href: string, onNavigate: (href: string) => void) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onNavigate(href);
}

function moveFocus(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
}

function renderInline(
  text: string,
  onNavigate: (path: string) => void
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith("`")) {
      nodes.push(
        <code key={key++} className="doc-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++}>{renderInline(token.slice(2, -2), onNavigate)}</strong>
      );
    } else if (token.startsWith("*")) {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const [, label, href] = m;
        const isInternal = href.startsWith("/");
        nodes.push(
          <a
            key={key++}
            href={href}
            className="doc-link"
            target={isInternal ? undefined : "_blank"}
            rel={isInternal ? undefined : "noreferrer"}
            onClick={
              isInternal
                ? (e) => navigateLink(e, href, onNavigate)
                : undefined
            }
          >
            {renderInline(label, onNavigate)}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    last = re.lastIndex;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return nodes;
}

function renderBlocks(
  blocks: MdBlock[],
  wasmReady: boolean,
  onNavigate: (path: string) => void,
  onTryCode: (code: string) => void,
  docPath: string
): ReactNode[] {
  return blocks.map((block, idx) => {
    switch (block.type) {
      case "heading": {
        const Tag = block.level === 2 ? "h2" : "h3";
        return (
          <Tag
            key={idx}
            id={block.id}
            tabIndex={-1}
            className={block.level === 2 ? "doc-h2" : "doc-h3"}
          >
            <span>{renderInline(block.text, onNavigate)}</span>
            <a
              href={`${docPath}#${block.id}`}
              className="doc-anchor-link"
              aria-label={`Link to ${block.text}`}
              onClick={(e) => navigateLink(e, `${docPath}#${block.id}`, onNavigate)}
            >
              #
            </a>
          </Tag>
        );
      }
      case "paragraph":
        return (
          <p key={idx} className="doc-p">
            {renderInline(block.text, onNavigate)}
          </p>
        );
      case "code":
        return (
          <InteractiveCodeBlock
            key={`${docPath}-${idx}`}
            lang={block.lang}
            meta={block.meta}
            code={block.code}
            wasmReady={wasmReady}
            onTryCode={onTryCode}
          />
        );
      case "list": {
        const ListTag = block.ordered ? "ol" : "ul";
        return (
          <ListTag key={idx} className="doc-list">
            {block.items.map((item, j) => (
              <li key={j}>{renderInline(item, onNavigate)}</li>
            ))}
          </ListTag>
        );
      }
      case "table":
        return (
          <div
            key={idx}
            className="doc-table-wrap"
            role="region"
            aria-label={block.headers.join(", ")}
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  {block.headers.map((h, j) => (
                    <th key={j} scope="col">{renderInline(h, onNavigate)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>{renderInline(cell, onNavigate)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case "callout":
        return (
          <aside key={idx} className={`doc-callout callout-${block.kind}`}>
            <div className="doc-callout-title">{block.title}</div>
            <div className="doc-callout-body">
              {renderInline(block.body, onNavigate)}
            </div>
          </aside>
        );
      case "details":
        return (
          <details key={idx} className="doc-exercise-details">
            <summary className="doc-exercise-summary">{block.summary}</summary>
            <div className="doc-exercise-content">
              {renderBlocks(
                block.blocks,
                wasmReady,
                onNavigate,
                onTryCode,
                docPath
              )}
            </div>
          </details>
        );
      case "hr":
        return <hr key={idx} className="doc-hr" />;
      default:
        return <Fragment key={idx} />;
    }
  });
}

export default function DocsPage(props: DocsPageProps) {
  const doc = resolveDocByPath(props.slug);
  if (!doc) return (
    <main className="docs-shell">
      <article className="docs-article-pane">
        <h1 className="docs-article-title">Documentation page not found</h1>
        <p className="docs-article-lead">That chapter may have moved or the address may be incomplete.</p>
        <a className="doc-link" href="/docs" onClick={(e) => navigateLink(e, "/docs", props.onNavigate)}>Browse Ochre documentation</a>
      </article>
    </main>
  );
  return <DocArticle {...props} doc={doc} />;
}

function DocArticle({
  doc,
  wasmReady,
  onNavigate,
  onTryCode,
}: DocsPageProps & { doc: ParsedDoc }) {
  const { prev, next } = getPrevNext(doc);
  const [largeText, setLargeText] = useState(() => {
    try { return localStorage.getItem("ochre.largeText") === "true"; }
    catch { return false; }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeHeading, setActiveHeading] = useState<string>(
    doc.headings[0]?.id ?? ""
  );

  const searchTrigger = useRef<HTMLElement | null>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const closeSearch = () => {
    setSearchOpen(false);
    window.requestAnimationFrame(() => searchTrigger.current?.focus());
  };
  const openSearch = (event?: MouseEvent<HTMLButtonElement>) => {
    searchTrigger.current = event?.currentTarget ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setSearchOpen(true);
  };

  // Cmd/Ctrl+K opens search; Escape and the close button dismiss it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!searchOpen) openSearch();
      } else if (e.key === "Escape" && mobileNavOpen && !searchOpen) {
        e.preventDefault();
        setMobileNavOpen(false);
        mobileTrigger.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, mobileNavOpen]);

  // After mounting a chapter (or following browser history), restore a deep link.
  useEffect(() => {
    const restoreHash = () => {
      const hash = window.location.hash.slice(1);
      if (hash) window.requestAnimationFrame(() => {
        try { moveFocus(decodeURIComponent(hash)); } catch { /* malformed fragment */ }
      });
    };
    restoreHash();
    window.addEventListener("hashchange", restoreHash);
    window.addEventListener("popstate", restoreHash);
    return () => {
      window.removeEventListener("hashchange", restoreHash);
      window.removeEventListener("popstate", restoreHash);
    };
  }, [doc.path]);

  // Right-rail Table of Contents scroll-spy
  useEffect(() => {
    setActiveHeading(doc.headings[0]?.id ?? "");
    if (doc.headings.length === 0) return;

    const onScroll = () => {
      let current = doc.headings[0]?.id ?? "";
      for (const h of doc.headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 130) {
          current = h.id;
        }
      }
      setActiveHeading(current);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [doc.path, doc.headings]);

  const isSpecification = doc.meta.section === "specification";
  const docVersion = isSpecification ? SPECIFICATION_VERSION : release.version;
  const isPreviewGuide = doc.path === "/docs/learn/alpha-8";
  const statusLabel = isPreviewGuide ? "Recommended · alpha.8" : `${({
    "experimental": "Experimental",
    "vm-only": "VM Only",
    "planned": "Planned",
    "stable-alpha": "Alpha release",
    "working-draft": "Working Draft",
  })[doc.meta.status ?? "stable-alpha"]} · v${docVersion}`;

  const sectionLabel =
    DOC_SECTIONS_META.find((s) => s.id === doc.meta.section)?.label ?? "Docs";

  const handleNav = (path: string) => {
    setMobileNavOpen(false);
    const url = new URL(path, window.location.href);
    if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) {
      if (url.hash !== window.location.hash) window.history.pushState({}, "", url.hash);
      try { moveFocus(decodeURIComponent(url.hash.slice(1))); } catch { /* malformed fragment */ }
      return;
    }
    onNavigate(`${url.pathname}${url.search}${url.hash}`);
    if (!url.hash) window.requestAnimationFrame(() => {
      document.getElementById("docs-main-heading")?.focus({ preventScroll: true });
    });
  };

  return (
    <main className="docs-shell">
      <a className="docs-skip-link" href="#docs-main-heading" onClick={(e) => navigateLink(e, "#docs-main-heading", handleNav)}>Skip to article</a>
      {/* Mobile top bar */}
      <div className="docs-mobile-bar">
        <button
          type="button"
          className="docs-mobile-btn"
          ref={mobileTrigger}
          aria-controls="docs-chapters"
          aria-expanded={mobileNavOpen}
          onClick={() => setMobileNavOpen((v) => !v)}
        >
          {mobileNavOpen ? "✕ Close Menu" : `☰ ${sectionLabel} · ${doc.meta.title}`}
        </button>
        <button
          type="button"
          className="docs-mobile-btn"
          aria-haspopup="dialog"
          onClick={openSearch}
        >
          ⌕ Search
        </button>
      </div>

      <div className="docs-grid">
        {/* Left Navigation Sidebar */}
        <aside
          className={`docs-left-sidebar ${mobileNavOpen ? "is-open" : ""}`}
          id="docs-chapters"
          aria-label="Documentation navigation"
        >
          <button
            type="button"
            className="docs-search-trigger"
            aria-haspopup="dialog"
          onClick={openSearch}
          >
            <span className="docs-search-trigger-left">
              <span aria-hidden="true">⌕</span> Search docs…
            </span>
            <kbd className="docs-kbd" aria-hidden="true">⌘ / Ctrl K</kbd>
          </button>

          <nav className="docs-nav-groups">
            {DOC_SECTIONS_META.map((sec) => {
              const items = DOCS_BY_SECTION[sec.id];
              return (
                <div key={sec.id} className="docs-nav-group">
                  <div className="docs-nav-group-title">{sec.label}</div>
                  <div className="docs-nav-group-items">
                    {items.map((item) => {
                      const active = item.path === doc.path;
                      return (
                        <a
                          key={item.path}
                          href={item.path}
                          className={`docs-nav-link ${active ? "active" : ""}`}
                          aria-current={active ? "page" : undefined}
                          onClick={(e) => navigateLink(e, item.path, handleNav)}
                        >
                          {item.meta.title}
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Documentation Article */}
        <article className="docs-article-pane">
          <div className="docs-breadcrumb">
            <a
              href="/docs"
              onClick={(e) => navigateLink(e, "/docs", handleNav)}
            >
              Docs
            </a>
            <span>/</span>
            {isSpecification && doc.path !== SPECIFICATION_PATH ? (
              <a href={SPECIFICATION_PATH} onClick={(e) => navigateLink(e, SPECIFICATION_PATH, handleNav)}>{sectionLabel}</a>
            ) : (
              <span>{sectionLabel}</span>
            )}
            {doc.path !== SPECIFICATION_PATH && <>
              <span>/</span>
              <span className="docs-breadcrumb-cur">{doc.meta.title}</span>
            </>}
          </div>

          <header className="docs-article-header">
            <div className="docs-header-meta">
              <span className="eyebrow">{doc.meta.eyebrow}</span>
              <span
                className={`docs-status-pill ${
                  (doc.meta.status === "experimental" || isSpecification) ? "status-exp" : ""
                }`}
              >
                {statusLabel}
              </span>
            </div>
            <h1 id="docs-main-heading" tabIndex={-1} className="docs-article-title">{doc.meta.title}</h1>
            <p className="docs-article-lead">{doc.meta.description}</p>
          </header>

          <div className="reading-tools">
            {doc.headings.length > 0 && (
              <select
                aria-label="Jump to section"
                value=""
                onChange={(event) => handleNav(`${doc.path}#${event.target.value}`)}
              >
                <option value="" disabled>Jump to section</option>
                {doc.headings.map((h) => (
                  <option value={h.id} key={h.id}>{h.level === 3 ? "↳ " : ""}{h.text}</option>
                ))}
              </select>
            )}
            <button
              type="button"
              aria-pressed={largeText}
              onClick={() => {
                setLargeText(!largeText);
                try { localStorage.setItem("ochre.largeText", String(!largeText)); }
                catch { /* Reading controls still work without storage. */ }
              }}
            >
              Larger text
            </button>
          </div>
          <div className={largeText ? "docs-prose large-text" : "docs-prose"}>
            {renderBlocks(
              doc.blocks,
              wasmReady,
              handleNav,
              onTryCode,
              doc.path
            )}
          </div>

          {/* Previous / Next Chapter Navigation */}
          <nav className="docs-prev-next" aria-label="Chapter pagination">
            {prev ? (
              <a
                href={prev.path}
                className="docs-pager-card"
                rel="prev"
                onClick={(e) => navigateLink(e, prev.path, handleNav)}
              >
                <span className="docs-pager-dir">← Previous</span>
                <span className="docs-pager-title">{prev.meta.title}</span>
                <span className="docs-pager-sec">{prev.meta.eyebrow}</span>
              </a>
            ) : (
              <div />
            )}
            {next ? (
              <a
                href={next.path}
                className="docs-pager-card docs-pager-next"
                rel="next"
                onClick={(e) => navigateLink(e, next.path, handleNav)}
              >
                <span className="docs-pager-dir">Next →</span>
                <span className="docs-pager-title">{next.meta.title}</span>
                <span className="docs-pager-sec">{next.meta.eyebrow}</span>
              </a>
            ) : (
              <div />
            )}
          </nav>
        </article>

        {/* Right Rail: Table of Contents */}
        <aside className="docs-toc-rail" aria-label="On this page">
          {doc.headings.length > 0 && (
            <div className="docs-toc-box">
              <div className="docs-toc-title">On this page</div>
              <nav className="docs-toc-links">
                {doc.headings.map((h) => (
                  <a
                    key={h.id}
                    href={`${doc.path}#${h.id}`}
                    className={`docs-toc-link ${
                      h.level === 3 ? "is-sub" : ""
                    } ${activeHeading === h.id ? "active" : ""}`}
                    aria-current={activeHeading === h.id ? "location" : undefined}
                    onClick={(e) => navigateLink(e, `${doc.path}#${h.id}`, handleNav)}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}

          {isPreviewGuide ? (
            <div className="docs-toc-meta">
              <a href="/playground#playground">Try the team roster →</a>
            </div>
          ) : (
            <div className="docs-toc-meta">
              <a
                href={`https://github.com/ochre-sh/website/edit/main/src/content/docs/${doc.meta.section}/${doc.meta.slug}.md`}
                target="_blank"
                rel="noreferrer"
              >
                Edit this page on GitHub ↗
              </a>
              <a href="/llms.txt" target="_blank" rel="noreferrer">
                AI / LLM index (llms.txt) ↗
              </a>
            </div>
          )}
        </aside>
      </div>

      <DocsSearch
        open={searchOpen}
        onClose={closeSearch}
        onSelect={(path) => {
          setSearchOpen(false);
          handleNav(path);
        }}
      />
    </main>
  );
}
