import { useState } from "react";
import { highlightOchre } from "../ochreHighlight";
import { run_ochre } from "../wasm/ochre_wasm";

interface InteractiveCodeBlockProps {
  lang: string;
  meta: string[];
  code: string;
  wasmReady: boolean;
  onTryCode: (code: string) => void;
}

interface InlineRun {
  ok: boolean;
  output: string;
  stderr?: string;
  exit_code?: number;
  error: string | null;
  ms: number;
}

export default function InteractiveCodeBlock({
  lang,
  meta,
  code,
  wasmReady,
  onTryCode,
}: InteractiveCodeBlockProps) {
  const isOchre = lang === "ochre";
  const mode = isOchre ? meta[0] : undefined;
  const isRunnable = mode === "runnable";
  const isError = mode === "error" || mode === "runtime-error";

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(code);
  const [copied, setCopied] = useState(false);
  const [runResult, setRunResult] = useState<InlineRun | null>(null);

  const badgeLabel = (() => {
    if (isRunnable) return "Ochre · Runnable (WASM)";
    if (mode === "error") return "Expected Compile Error";
    if (mode === "runtime-error") return "Expected Runtime Error";
    if (mode === "check") return "Ochre · Type-check only";
    if (mode === "http") return "Ochre · CLI / HTTP";
    if (mode === "test") return "Ochre · CLI test";
    if (mode === "aot") return "Ochre · Native AOT";
    if (mode === "cli") return "Ochre · CLI / VM";
    if (mode === "format") return "Ochre · CLI formatter";
    if (mode === "illustrative") return "Ochre · Fragment";
    if (isOchre) return "Ochre";
    if (lang === "bash" || lang === "sh" || lang === "powershell") return "Terminal";
    if (lang === "text") return "Output";
    return lang.toUpperCase();
  })();

  const handleCopy = () => {
    navigator.clipboard?.writeText(draft);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleRun = () => {
    if (!wasmReady) return;
    const t0 = performance.now();
    try {
      const parsed = JSON.parse(run_ochre(draft));
      const ms = performance.now() - t0;
      setRunResult({
        ok: Boolean(parsed.ok),
        output: parsed.output || "",
        stderr: parsed.stderr || "",
        exit_code: typeof parsed.exit_code === "number" ? parsed.exit_code : undefined,
        error: parsed.error || null,
        ms,
      });
    } catch {
      setRunResult({
        ok: false,
        output: "",
        error: "The browser runtime could not complete this example.",
        ms: performance.now() - t0,
      });
    }
  };

  return (
    <div
      className={`doc-code-card ${isError ? "doc-code-error" : ""} ${
        isRunnable ? "doc-code-runnable" : ""
      }`}
    >
      <div className="doc-code-header">
        <span
          className={`doc-code-badge ${
            isError
              ? "badge-err"
              : isRunnable
                ? "badge-run"
                : "badge-neutral"
          }`}
        >
          {badgeLabel}
        </span>

        <div className="doc-code-actions">
          {isRunnable && (
            <>
              <button
                type="button"
                className="doc-code-btn doc-code-btn-run"
                disabled={!wasmReady}
                onClick={handleRun}
              >
                ▶ {wasmReady ? "Run" : "Loading…"}
              </button>
              <button
                type="button"
                className="doc-code-btn"
                aria-pressed={editing}
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? "Done" : "Edit"}
              </button>
              {draft !== code && (
                <button
                  type="button"
                  className="doc-code-btn"
                  onClick={() => {
                    setDraft(code);
                    setRunResult(null);
                  }}
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                className="doc-code-btn"
                onClick={() => onTryCode(draft)}
              >
                Playground ↗
              </button>
            </>
          )}
          <button
            type="button"
            className="doc-code-btn"
            onClick={handleCopy}
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
      </div>

      {editing ? (
        <textarea
          className="doc-code-editor"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          spellCheck={false}
          rows={Math.max(4, draft.split("\n").length + 1)}
          aria-label="Editable Ochre code example"
        />
      ) : (
        <pre className="doc-code-pre">
          <code>{isOchre ? highlightOchre(draft) : draft}</code>
        </pre>
      )}

      {runResult && (
        <div
          role="status"
          className={`doc-code-output ${
            runResult.ok ? "output-ok" : "output-err"
          }`}
        >
          <div className="doc-output-bar">
            <span>{runResult.ok ? "✓ Output" : "✗ Diagnostic"}</span>
            <span className="doc-output-ms">{runResult.ms.toFixed(1)} ms</span>
          </div>
          <pre className="doc-output-pre">
            {runResult.ok
              ? [runResult.output, runResult.stderr].filter(Boolean).join("") || "(no output)"
              : runResult.error ||
                (typeof runResult.exit_code === "number"
                  ? `${runResult.stderr ? runResult.stderr : ""}Exited with status ${runResult.exit_code}`
                  : "Unknown error")}
          </pre>
        </div>
      )}
    </div>
  );
}
