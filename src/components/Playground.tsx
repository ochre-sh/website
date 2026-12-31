import ControlIcon from "./ControlIcon";
import { useCallback, useEffect, useRef, useState } from "react";
import { useOchreRun } from "../useOchreRun";
import { EXAMPLES, type PlaygroundExample } from "../examples";
import CodeEditor from "../CodeEditor";
import "./playground.css";

const DRAFT_KEY = "ochre-playground-v1";
let formatterPromise: Promise<typeof import("../wasm/ochre_wasm")> | undefined;
let formatter: typeof import("../wasm/ochre_wasm") | undefined;
function loadFormatter() {
  if (!formatterPromise) {
    formatterPromise = import("../wasm/ochre_wasm")
      .then(async wasm => { await wasm.default(); formatter = wasm; return wasm; })
      .catch(error => { formatterPromise = undefined; throw error; });
  }
  return formatterPromise;
}
function loadDrafts(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}");
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(Object.entries(parsed).filter(([key,value]) => EXAMPLES.some(e => e.id === key) && typeof value === "string" && value.length <= 100000));
  } catch { return {}; }
}
function initialState(): PlaygroundExample {
  const params = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.startsWith("#playground?") ? location.hash.slice("#playground?".length) : "");
  const shared = location.pathname === "/playground" ? fragment.get("code") ?? params.get("code") : null;
  if (shared !== null && shared.length <= 10000) return {id: "custom", label: "Shared code", code: shared};
  return EXAMPLES.find(e => e.id === params.get("example")) ?? EXAMPLES.find(e => e.id === "team")!;
}

export function usePlayground(onNavigate: (path: string, focusDestination?: boolean) => void, visible = true, autoplay = true) {
  const [initial] = useState(initialState);
  const [drafts, setDrafts] = useState(loadDrafts);
  const [activeId, setActiveId] = useState(initial.id);
  const [custom, setCustom] = useState<PlaygroundExample | null>(() => initial.id === "custom" ? initial : null);
  const [code, setCode] = useState(() => initial.id === "custom" || new URLSearchParams(location.search).has("example") ? initial.code : drafts[initial.id] ?? initial.code);
  const [formatReady, setFormatReady] = useState(Boolean(formatter));
  useEffect(() => {
    if (!visible || !autoplay) return;
    let canceled = false;
    // Prepare once while the visible editor is usable; hero and route share the same formatter.
    void loadFormatter().then(() => { if (!canceled) setFormatReady(true); })
      .catch(() => { if (!canceled) { setFormatReady(true); } });
    return () => { canceled = true; };
  }, [visible, autoplay]);
  const [formatError, setFormatError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState("");
  const {run, result, running: isStriking, clear, notice, stop} = useOchreRun();
  const examples = custom === null ? EXAMPLES : [...EXAMPLES, custom];
  const original = examples.find(e => e.id === activeId)?.code ?? "";
  const wasmReady = true; // Worker initialization is lazy and reports failures through notice.
  const revision = useRef(0);
  const setDraft = useCallback((next: string) => {
    revision.current++;
    setCode(next);
    if (activeId !== "custom" && next.length <= 100000) {
      setDrafts(old => ({...old, [activeId]: next}));
    }
  }, [activeId]);
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch { /* storage unavailable */ }
  }, [drafts]);
  const initialized = useRef(false);
  const execute = useCallback((source: string) => { initialized.current = true; setFormatError(null); run(source); }, [run]);
  useEffect(() => {
    if (!visible) { clear(); return; }
    if (autoplay && !initialized.current) {
      // React StrictMode tears down mount effects. Schedule after that cleanup.
      const timer = window.setTimeout(() => {
        initialized.current = true;
        // Only built-in unedited examples may autoplay, never arbitrary shared/draft code.
        if (initial.id !== "custom" && activeId === initial.id && code === initial.code) execute(code);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [visible, autoplay, code, activeId, initial, clear, execute]);
  useEffect(() => {
    // Same-document shared links may change only the URL fragment, not reload React.
    // Reconcile a real history/hash event without executing the imported code.
    let last = location.href;
    function reconcileShare() {
      if (location.href === last) return;
      last = location.href;
      if (location.pathname !== "/playground") return;
      const params = new URLSearchParams(location.search);
      const fragment = new URLSearchParams(location.hash.startsWith("#playground?") ? location.hash.slice("#playground?".length) : "");
      const shared = fragment.get("code") ?? params.get("code");
      if (shared === null || shared.length > 10000) return;
      revision.current++;
      initialized.current = true;
      setCustom({id: "custom", label: "Shared code", code: shared});
      setActiveId("custom");
      setCode(shared);
      setFormatError(null);
      clear();
    }
    window.addEventListener("hashchange", reconcileShare);
    window.addEventListener("popstate", reconcileShare);
    return () => {
      window.removeEventListener("hashchange", reconcileShare);
      window.removeEventListener("popstate", reconcileShare);
    };
  }, [clear]);
  const handleSelectExample = (id: string) => {
    const ex = examples.find(e => e.id === id);
    if (!ex || activeId === id) return;
    revision.current++;
    setActiveId(id);
    const next = id === "custom" ? ex.code : drafts[id] ?? ex.code;
    setCode(next);
    setFormatError(null);
    clear();
    if (autoplay && id !== "custom" && next === ex.code) execute(next);
  };
  const tryCode = useCallback((snippet: string) => {
    revision.current++;
    setCustom({id:"custom", label:"From docs", code:snippet});
    setActiveId("custom");
    setCode(snippet);
    setFormatError(null);
    clear();
    onNavigate("/playground#playground");
    initialized.current = true;
    // The user explicitly selected "Playground" on this runnable documentation block.
    execute(snippet);
  }, [clear, onNavigate, execute]);
  const handleFormat = async () => {
    const requestedRevision = revision.current;
    const snapshot = code;
    try {
      const wasm = formatter ?? await loadFormatter();
      const parsed = JSON.parse(wasm.format_ochre(snapshot)) as {ok: boolean;code: string;error: string | null};
      if (revision.current !== requestedRevision) return;
      if (parsed.ok) { setDraft(parsed.code); setFormatError(null); }
      else setFormatError(parsed.error ?? "Formatting failed.");
    } catch { if (revision.current === requestedRevision) setFormatError("Could not initialize the formatter. Try Format again."); }
  };
  async function clipboard(value: string, message: string) {
    try { await navigator.clipboard.writeText(value); setActionNotice(message); }
    catch { setActionNotice("Clipboard unavailable. You can select the code manually."); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([code], {type:"text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href=url; link.download=activeId + ".och"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setActionNotice("Download started.");
  }
  function share() {
    const url = new URL("/playground", location.origin);
    const builtIn = EXAMPLES.find(e => e.code === code);
    if (builtIn) {
      url.searchParams.set("example", builtIn.id);
      url.hash = "playground";
    } else {
      // Fragments keep code out of the HTTP request. Opening never runs it.
      url.hash = "playground?" + new URLSearchParams({code}).toString();
    }
    void clipboard(url.href, "Share link copied. Do not include secrets in shared code.");
  }
  return { wasmReady, formatReady, activeId, code, setCode: setDraft, examples, original, result, isStriking, stop, clear, notice, formatError, setFormatError, execute, handleSelectExample, selectExample: handleSelectExample, handleFormat, tryCode, actionNotice, clipboard, download, share };
}

type PlaygroundProps = ReturnType<typeof usePlayground> & { compact?: boolean; onExpand?: () => void };
export default function Playground({compact, onExpand, wasmReady, formatReady, activeId, code, setCode, examples, original, result, isStriking, stop, clear, notice, formatError, setFormatError, execute, handleSelectExample, handleFormat, actionNotice, clipboard, download, share}: PlaygroundProps) {
  if (compact) return (
    <div className={`playground playground-compact ${isStriking ? "striking" : ""}`}>
      <div className="compact-pg-toolbar">
        <span className="compact-pg-filename file-pill" title={`${activeId}.och`}>{activeId}.och</span>
        <select
          className="compact-pg-examples"
          aria-label="Example"
          value={activeId}
          onChange={event => handleSelectExample(event.target.value)}
        >
          {examples.map(example => <option key={example.id} value={example.id}>{example.label}</option>)}
        </select>
        <button className="compact-pg-run btn-run" aria-label={isStriking ? "Stop" : "Run"} onClick={() => isStriking ? stop() : execute(code)} disabled={!wasmReady}>
          {isStriking ? <><svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12"><rect x="1" y="1" width="10" height="10" rx="1" fill="currentColor"/></svg> Stop</> : <><svg aria-hidden="true" width="11" height="12" viewBox="0 0 12 12"><path d="m2 1 9 5-9 5z" fill="currentColor"/></svg> Run</>}
        </button>
        {onExpand && <button className="compact-pg-expand btn-ghost" aria-label="Open playground" title="Open playground" onClick={onExpand}><ControlIcon name="expand"/></button>}
      </div>
      <CodeEditor value={code} onChange={setCode} onRun={() => { if (!isStriking) execute(code); }} />
      <div className="output-pane compact-pg-output">
        <div className="output-header" role="status">
          <span>OUTPUT{result ? ` · Run #${result.runId}` : isStriking ? " · Running…" : ""}</span>
          {result && <span className={result.ok ? "status-ok" : "status-err"}>
            {result.outcome === "exit" ? "Exited" : result.ok ? "✓ OK" : "✗ ERROR"}
          </span>}
        </div>
        <div className="output-content" aria-live="polite" tabIndex={0} aria-label="Program output">
          {notice && <p role="alert">{notice}</p>}
          {!notice && isStriking && "Executing in the browser runtime…"}
          {!notice && !isStriking && !result && "Run the code to see its output."}
          {result && <>
            {result.output && <section className="output-block" aria-label="Standard output"><pre>{result.output}</pre></section>}
            {result.stderr && <section className="output-block output-stderr" aria-label="Standard error"><pre>{result.stderr}</pre></section>}
            {result.error && <section className="output-block output-err" aria-label="Run diagnostic"><pre>{result.error}</pre></section>}
            {!result.output && !result.stderr && !result.error && "(no output)"}
          </>}
        </div>
      </div>
    </div>
  );
  return <div className={`playground playground-full ${isStriking ? "striking" : ""}`}>

                <div className="pg-chrome pg-toolbar">
                  <span className="file-pill">{activeId}.och</span>
                  {onExpand ? <button type="button" className="pg-expand-icon btn-ghost" aria-label="Open playground" title="Open playground" onClick={onExpand}><ControlIcon name="expand"/></button> : <span className="shortcut-hint">Ctrl+Enter to run · Esc then Tab to leave editor</span>}
                  <div className="pg-actions">
                    <button className="btn-ghost" onClick={() => clipboard(code, "Code copied")}><ControlIcon name="copy"/> Copy code</button>
                    <button className="btn-ghost" onClick={download}>Download .och</button>
                    <button className="btn-ghost" title="Code is included in the link. Never share secrets." disabled={code.length > 10000} onClick={share}>Share link</button>
                    <button
                      className="btn-ghost"
                      disabled={code === original}
                      onClick={() => {
                        setCode(original);
                        setFormatError(null);
                        clear();
                      }}
                    >
                      Reset
                    </button>
                    <button
                      className="btn-ghost"
                      onClick={handleFormat}
                      disabled={(!formatReady && !compact) || isStriking}
                    >
                      Format
                    </button>
                    <button
                      className="btn-ghost"
                      onClick={() => clear()}
                      disabled={!result}
                    >
                      Clear
                    </button>
                    <button
                      className="btn-run"
                      onClick={() => isStriking ? stop() : execute(code)}
                      disabled={!wasmReady}
                    >
                      {!wasmReady
                        ? "Loading..."
                        : isStriking
                        ? <><ControlIcon name="stop"/> Stop</>
                        : <><ControlIcon name="play"/> Run</>}
                    </button>
                  </div>
                </div>

                <div className="pg-toolbar pg-example-bar">
                  <div className="pg-tabs" role="group" aria-label="Examples">
                    {examples.map((ex) => (
                      <button
                        key={ex.id}
                        aria-pressed={activeId === ex.id}
                        className={`tab-btn ${activeId === ex.id ? "active" : ""}`}
                        onClick={() => handleSelectExample(ex.id)}
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>

                </div>

                {activeId === "files" && (
                  <div className="pg-lesson">
                    <span>Files stay in memory for one run. Add another name and run again.</span>
                    <a href="/docs/learn/alpha-8#import-a-module">Use modules and packages in the CLI <ControlIcon name="right"/></a>
                  </div>
                )}
                {activeId === "typo" && (
                  <div className="pg-lesson">
                    <span>Read the hint, fix the assignment on line 2 and run again. Expect 3.</span>
                  </div>
                )}
                {activeId === "team" && (
                  <div className="pg-lesson">
                    <span>Change the default role to <code>"Designer"</code>. Which two people get the new role?</span>
                  </div>
                )}
                {activeId === "hello" && (
                  <div className="pg-lesson">
                    <span>Change <code>12</code> to <code>15</code> and run the script again.</span>
                    <a href="/docs/learn/five-minute-tour">Count new members <ControlIcon name="right"/></a>
                  </div>
                )}
                <p className="pg-feedback" role="status">{actionNotice}</p>
                <div className="pg-grid">
                  <CodeEditor
                    value={code}
                    onChange={setCode}
                    onRun={() => {
                      if (!isStriking) execute(code);
                    }}
                  />

                  <div className="output-pane">


                    <div className="output-header" role="status">
                      <span>
                        OUTPUT{result ? ` · Run #${result.runId}` : isStriking ? " · Running…" : ""}
                      </span>
                      {result && (
                        <span className="output-run-meta">
                          <span
                            className={
                              result.outcome === "exit"
                                ? "status-exit"
                                : result.ok
                                ? "status-ok"
                                : "status-err"
                            }
                          >
                            {result.outcome === "exit"
                              ? "Exited"
                              : result.ok
                              ? "✓ OK"
                              : "✗ ERROR"}
                          </span>
                          {typeof result.exit_code === "number" && (
                            <span className="output-exit-status">
                              Exit status {result.exit_code}
                            </span>
                          )}
                          <span>{result.ms.toFixed(2)}ms</span>
                        </span>
                      )}
                    </div>

                    <div className="pipeline-steps">
                      <span
                        className={`step-pill ${
                          isStriking
                            ? ""
                            : !result
                            ? ""
                            : result.phase === "parse"
                            ? "fail"
                            : "done"
                        }`}
                      >
                        1. Parse
                      </span>
                      <span><ControlIcon name="right"/></span>
                      <span
                        className={`step-pill ${
                          isStriking
                            ? ""
                            : !result || result.phase === "parse"
                            ? ""
                            : result.phase === "typecheck"
                            ? "fail"
                            : "done"
                        }`}
                      >
                        2. Typecheck
                      </span>
                      <span><ControlIcon name="right"/></span>
                      <span
                        className={`step-pill ${
                          isStriking
                            ? ""
                            : !result || result.phase !== "execute"
                            ? ""
                            : result.outcome === "exit" && !result.ok
                            ? "terminated"
                            : result.ok
                            ? "done"
                            : "fail"
                        }`}
                      >
                        3. Execute
                      </span>
                    </div>

                    {formatError && (
                      <div
                        className="output-err format-diagnostic"
                        role="alert"
                        aria-live="polite"
                        style={{
                          padding: "8px 14px",
                          borderBottom: "1px solid var(--border)",
                          fontFamily: "var(--mono)",
                          fontSize: "0.82rem",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        <strong>Format error:</strong> {formatError}
                      </div>
                    )}

                    <div key={result?.runId ?? 0} className="output-content" aria-live="polite">
                      {notice && <p role="alert">{notice}</p>}
                      {!notice && isStriking && "Executing in the browser runtime…"}
                      {wasmReady && !notice && !isStriking &&
                        !result &&
                        "Click Run (or press Ctrl+Enter) to execute."}
                      {wasmReady && result && (
                        <>
                          {result.output && (
                            <section
                              aria-label="Standard output"
                              className="output-block"
                            >
                              <p className="output-stream-label" aria-hidden="true">
                                stdout
                              </p>
                              <pre>{result.output}</pre>
                            </section>
                          )}
                          {result.stderr && (
                            <section
                              aria-label="Standard error"
                              className="output-block output-stderr"
                            >
                              <p className="output-stream-label" aria-hidden="true">
                                stderr
                              </p>
                              <pre>{result.stderr}</pre>
                            </section>
                          )}
                          {result.error && (
                            <section
                              aria-label="Run diagnostic"
                              className="output-block output-err"
                            >
                              <p className="output-stream-label" aria-hidden="true">
                                diagnostic
                              </p>
                              <pre>{result.error}</pre>
                            </section>
                          )}
                          {!result.output &&
                            !result.stderr &&
                            !result.error &&
                            "(no output)"}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

}
