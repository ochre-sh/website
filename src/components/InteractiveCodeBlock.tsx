import ControlIcon from "./ControlIcon";
import { useState } from "react";
import { highlightOchre } from "../ochreHighlight";
import { useOchreRun } from "../useOchreRun";

interface InteractiveCodeBlockProps {
  lang: string;
  meta: string[];
  code: string;
  wasmReady: boolean;
  onTryCode: (code: string) => void;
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
  const { run, running, result: runResult, clear, stop, notice } = useOchreRun();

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

  const [copyError, setCopyError] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopyError(true);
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
                onClick={() => running ? stop() : run(draft)}
              >
                {running ? <><ControlIcon name="stop"/> Stop</> : wasmReady ? <><ControlIcon name="play"/> Run</> : "Loading…"}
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
                    clear();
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
                Playground <ControlIcon name="diagonal"/>
              </button>
            </>
          )}
          <button
            type="button"
            className="doc-code-btn"
            onClick={handleCopy}
          >
            <ControlIcon name={copied?"check":"copy"}/> {copied ? "Copied" : "Copy"}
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
        <pre className="doc-code-pre" tabIndex={0} aria-label="Code example">
          <code>{isOchre ? highlightOchre(draft) : draft}</code>
        </pre>
      )}

      {copyError && <p className="doc-output-pre" role="status">Could not copy. Select the code to copy it manually.</p>}
      {notice && <p className="doc-output-pre" role="status">{notice}</p>}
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
