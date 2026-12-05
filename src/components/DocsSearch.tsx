import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ALL_DOCS, searchDocs, type SearchHit } from "../docs/registry";

interface DocsSearchProps {
  open: boolean;
  onClose: () => void;
  onSelect: (path: string) => void;
}

export default function DocsSearch({ open, onClose, onSelect }: DocsSearchProps) {
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const hits: SearchHit[] = useMemo(() => query.trim()
    ? searchDocs(query, 12)
    : ALL_DOCS.slice(0, 8).map((doc) => ({
        doc, snippet: doc.meta.description, score: 1,
      })), [query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setSelectedIdx(0);
      return;
    }
    inputRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  const select = (hit: SearchHit) => {
    onSelect(hit.headingId ? `${hit.doc.path}#${hit.headingId}` : hit.doc.path);
  };

  const inputKeys = (event: KeyboardEvent<HTMLInputElement>) => {
    const direction = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (direction && hits.length) {
      event.preventDefault();
      const index = Math.max(0, Math.min(hits.length - 1, selectedIdx + direction));
      setSelectedIdx(index);
      document.getElementById(`docs-search-option-${index}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing && hits[selectedIdx]) {
      event.preventDefault();
      select(hits[selectedIdx]);
    }
  };

  const dialogKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Tab") {
      const items = modalRef.current?.querySelectorAll<HTMLElement>("input, button:not([disabled])");
      if (!items?.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  if (!open) return null;

  return (
    <div className="docs-search-backdrop" onClick={onClose}>
      <div
        className="docs-search-modal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search Ochre documentation"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={dialogKeys}
      >
        <div className="docs-search-input-row">
          <span className="docs-search-icon" aria-hidden="true">⌕</span>
          <input
            ref={inputRef}
            type="search"
            className="docs-search-input"
            aria-label="Search chapters, types, and commands"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedIdx(0);
            }}
            onKeyDown={inputKeys}
            placeholder="Search chapters, types, built-ins, CLI commands…"
          />
          <button className="docs-kbd docs-search-close" type="button" aria-label="Close search" onClick={onClose}>Esc</button>
        </div>

        <p className="docs-sr-only" role="status">
          {query.trim() ? `${hits.length} results` : "Suggested chapters"}
          {hits[selectedIdx] ? `. ${hits[selectedIdx].doc.meta.title} selected.` : "."}
        </p>
        <div className="docs-search-results">
          {hits.length === 0 ? (
            <div className="docs-search-empty">No documentation matches for “{query}”.</div>
          ) : hits.map((hit, index) => (
            <button
              key={hit.doc.path}
              id={`docs-search-option-${index}`}
              type="button"
              className={`docs-search-item ${index === selectedIdx ? "is-selected" : ""}`}
              onMouseEnter={() => setSelectedIdx(index)}
              onFocus={() => setSelectedIdx(index)}
              onClick={() => select(hit)}
            >
              <span className="docs-search-item-top">
                <span className="docs-search-section">{hit.doc.meta.section}</span>
                <span className="docs-search-title">
                  {hit.doc.meta.title}{hit.headingText ? ` › ${hit.headingText}` : ""}
                </span>
              </span>
              <span className="docs-search-snippet">{hit.snippet}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
