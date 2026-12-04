import { useEffect, useMemo, useRef, useState } from "react";
import { ALL_DOCS, searchDocs, type SearchHit } from "../docs/registry";

interface DocsSearchProps {
  open: boolean;
  onClose: () => void;
  onSelect: (path: string) => void;
}

export default function DocsSearch({
  open,
  onClose,
  onSelect,
}: DocsSearchProps) {
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const hits: SearchHit[] = useMemo(() => {
    if (!query.trim()) {
      return ALL_DOCS.slice(0, 8).map((doc) => ({
        doc,
        snippet: doc.meta.description,
        score: 1,
      }));
    }
    return searchDocs(query, 12);
  }, [query]);

  useEffect(() => {
    if (open) {
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, Math.max(0, hits.length - 1)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && hits[selectedIdx]) {
        e.preventDefault();
        const hit = hits[selectedIdx];
        const target = hit.headingId
          ? `${hit.doc.path}#${hit.headingId}`
          : hit.doc.path;
        onSelect(target);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hits, selectedIdx, onClose, onSelect]);

  if (!open) return null;

  return (
    <div
      className="docs-search-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search Ochre documentation"
      onClick={onClose}
    >
      <div
        className="docs-search-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="docs-search-input-row">
          <span className="docs-search-icon" aria-hidden="true">
            ⌕
          </span>
          <input
            ref={inputRef}
            type="search"
            className="docs-search-input"
            placeholder="Search chapters, types, built-ins, CLI commands…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="docs-kbd">ESC</kbd>
        </div>

        <div className="docs-search-results">
          {hits.length === 0 ? (
            <div className="docs-search-empty">
              No documentation matches for “{query}”.
            </div>
          ) : (
            hits.map((hit, idx) => {
              const target = hit.headingId
                ? `${hit.doc.path}#${hit.headingId}`
                : hit.doc.path;
              return (
                <button
                  key={`${hit.doc.path}-${hit.headingId ?? "root"}`}
                  type="button"
                  className={`docs-search-item ${
                    idx === selectedIdx ? "is-selected" : ""
                  }`}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    onSelect(target);
                    onClose();
                  }}
                >
                  <div className="docs-search-item-top">
                    <span className="docs-search-section">
                      {hit.doc.meta.section}
                    </span>
                    <span className="docs-search-title">
                      {hit.doc.meta.title}
                      {hit.headingText ? ` › ${hit.headingText}` : ""}
                    </span>
                  </div>
                  <div className="docs-search-snippet">{hit.snippet}</div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
