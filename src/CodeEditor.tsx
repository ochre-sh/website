import { useRef } from "react";
import { highlightOchre } from "./ochreHighlight";

interface CodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
}

export default function CodeEditor({ value, onChange, onRun }: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const allowTab = useRef(false);

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRun();
      return;
    }
    if (e.key === "Escape") { allowTab.current = true; return; }
    if (e.key === "Tab") {
      // Escape then Tab moves focus, as does Shift+Tab; never trap keyboard users.
      if (allowTab.current || e.shiftKey) { allowTab.current = false; return; }
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = value.slice(0, start) + "    " + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  const lineCount = value.split("\n").length;

  return (
    <div className="editor-pane">
      <div ref={gutterRef} className="line-gutter" aria-hidden="true">
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <div className="editor-stage">
        <pre ref={preRef} className="editor-highlight" aria-hidden="true">
          <code>{highlightOchre(value)}</code>
        </pre>
        <textarea
          className="editor-textarea"
          aria-label="Ochre code editor; Control or Command Enter runs code. Escape then Tab leaves the editor."
          onBlur={() => { allowTab.current = false; }}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
        />
      </div>
    </div>
  );
}
