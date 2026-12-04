import { Fragment, useEffect, useState, type ReactNode } from "react";
import InteractiveCodeBlock from "../components/InteractiveCodeBlock";
import DocsSearch from "../components/DocsSearch";
import { type MdBlock } from "../docs/markdown";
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
                ? (e) => {
                    e.preventDefault();
                    onNavigate(href);
                  }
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
            className={block.level === 2 ? "doc-h2" : "doc-h3"}
          >
            <span>{renderInline(block.text, onNavigate)}</span>
            <a
              href={`${docPath}#${block.id}`}
              className="doc-anchor-link"
              aria-label={`Link to ${block.text}`}
              onClick={(e) => {
                e.preventDefault();
                window.history.replaceState({}, "", `${docPath}#${block.id}`);
                document
                  .getElementById(block.id)
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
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
          <div key={idx} className="ref-table-wrap doc-table-wrap">
            <table className="ref-table">
              <thead>
                <tr>
                  {block.headers.map((h, j) => (
                    <th key={j}>{renderInline(h, onNavigate)}</th>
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

export default function DocsPage({
  slug,
  wasmReady,
  onNavigate,
  onTryCode,
}: DocsPageProps) {
  const doc = resolveDocByPath(slug);
  const { prev, next } = getPrevNext(doc);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeHeading, setActiveHeading] = useState<string>(
    doc.headings[0]?.id ?? ""
  );

  // Cmd/Ctrl + K shortcut for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Scroll to hash anchor if present
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
      }, 40);
    }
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

  const statusLabel = (() => {
    if (doc.meta.status === "experimental") return "Experimental · v0.1.0-alpha.4";
    if (doc.meta.status === "vm-only") return "VM Only · v0.1.0-alpha.4";
    return "Verified · v0.1.0-alpha.4";
  })();

  const sectionLabel =
    DOC_SECTIONS_META.find((s) => s.id === doc.meta.section)?.label ?? "Docs";

  const handleNav = (path: string) => {
    setMobileNavOpen(false);
    const [pathname, hash] = path.split("#");
    onNavigate(pathname);
    if (hash) {
      window.setTimeout(() => {
        window.history.replaceState({}, "", `${pathname}#${hash}`);
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
      }, 50);
    }
  };

  return (
    <main className="docs-shell">
      {/* Mobile top bar */}
      <div className="docs-mobile-bar">
        <button
          type="button"
          className="docs-mobile-btn"
          onClick={() => setMobileNavOpen((v) => !v)}
        >
          {mobileNavOpen ? "✕ Close Menu" : `☰ ${sectionLabel} · ${doc.meta.title}`}
        </button>
        <button
          type="button"
          className="docs-mobile-btn"
          onClick={() => setSearchOpen(true)}
        >
          ⌕ Search
        </button>
      </div>

      <div className="docs-grid">
        {/* Left Navigation Sidebar */}
        <aside
          className={`docs-left-sidebar ${mobileNavOpen ? "is-open" : ""}`}
          aria-label="Documentation navigation"
        >
          <button
            type="button"
            className="docs-search-trigger"
            onClick={() => setSearchOpen(true)}
          >
            <span className="docs-search-trigger-left">
              <span aria-hidden="true">⌕</span> Search docs…
            </span>
            <kbd className="docs-kbd">⌘K</kbd>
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
                          onClick={(e) => {
                            e.preventDefault();
                            handleNav(item.path);
                          }}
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
              href="/docs/learn/what-is-ochre"
              onClick={(e) => {
                e.preventDefault();
                handleNav("/docs/learn/what-is-ochre");
              }}
            >
              Docs
            </a>
            <span>/</span>
            <span>{sectionLabel}</span>
            <span>/</span>
            <span className="docs-breadcrumb-cur">{doc.meta.title}</span>
          </div>

          <header className="docs-article-header">
            <div className="docs-header-meta">
              <span className="eyebrow">{doc.meta.eyebrow}</span>
              <span
                className={`docs-status-pill ${
                  doc.meta.status === "experimental" ? "status-exp" : ""
                }`}
              >
                {statusLabel}
              </span>
            </div>
            <h1 className="docs-article-title">{doc.meta.title}</h1>
            <p className="docs-article-lead">{doc.meta.description}</p>
          </header>

          <div className="docs-prose">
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
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(prev.path);
                }}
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
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(next.path);
                }}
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
                    onClick={(e) => {
                      e.preventDefault();
                      window.history.replaceState({}, "", `${doc.path}#${h.id}`);
                      document
                        .getElementById(h.id)
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}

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
        </aside>
      </div>

      <DocsSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handleNav}
      />
    </main>
  );
}
