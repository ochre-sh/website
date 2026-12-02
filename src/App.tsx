import { useEffect, useState, useCallback } from "react";
import initWasm, { run_ochre, format_ochre } from "./wasm/ochre_wasm";
import { EXAMPLES } from "./examples";
import ForgeBackground from "./ForgeBackground";

interface RunResult {
  runId: number;
  ok: boolean;
  output: string;
  error: string | null;
  ms: number;
}

const INSTALL_CMD =
  "curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/main/install.sh | sh";

export default function App() {
  const [wasmReady, setWasmReady] = useState(false);
  const [activeId, setActiveId] = useState(EXAMPLES[0].id);
  const [code, setCode] = useState(EXAMPLES[0].code);
  const [result, setResult] = useState<RunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [strikeCount, setStrikeCount] = useState(0);
  const [isStriking, setIsStriking] = useState(false);

  const execute = useCallback((src: string, triggerStrike: boolean) => {
    if (triggerStrike) {
      setStrikeCount((c) => c + 1);
      setIsStriking(true);
    }

    // Brief tactile forge animation so the user clearly sees re-execution happen
    const delay = triggerStrike ? 140 : 0;
    window.setTimeout(() => {
      const t0 = performance.now();
      const raw = run_ochre(src);
      const ms = performance.now() - t0;
      const parsed = JSON.parse(raw) as {
        ok: boolean;
        output: string;
        error: string | null;
      };
      setResult((prev) => ({
        runId: (prev?.runId ?? 0) + 1,
        ...parsed,
        ms,
      }));
      if (triggerStrike) {
        window.setTimeout(() => setIsStriking(false), 240);
      }
    }, delay);
  }, []);

  useEffect(() => {
    initWasm().then(() => {
      setWasmReady(true);
      execute(EXAMPLES[0].code, false);
    });
  }, [execute]);

  const handleSelectExample = (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setActiveId(id);
    setCode(ex.code);
    if (wasmReady) {
      execute(ex.code, true);
    }
  };

  const handleFormat = () => {
    if (!wasmReady) return;
    const parsed = JSON.parse(format_ochre(code)) as {
      ok: boolean;
      code: string;
      error: string | null;
    };
    if (parsed.ok) {
      setCode(parsed.code);
    } else if (parsed.error) {
      setResult((prev) => ({
        runId: (prev?.runId ?? 0) + 1,
        ok: false,
        output: "",
        error: parsed.error,
        ms: 0,
      }));
    }
  };

  const handleCopyInstall = () => {
    navigator.clipboard.writeText(INSTALL_CMD);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const lineCount = code.split("\n").length;

  return (
    <>
      <ForgeBackground strikeCount={strikeCount} />

      <div className="page-shell">
        <div className="nav-wrap">
          <div className="container">
            <nav className="nav">
              <div className="brand">
                <span className="brand-mark" />
                Ochre
              </div>
              <div className="nav-links">
                <a href="#playground">Playground</a>
                <a href="#features">Features</a>
                <a href="#benchmark">Benchmark</a>
                <a
                  href="https://github.com/ochre-sh/ochre"
                  target="_blank"
                  rel="noreferrer"
                  className="nav-cta"
                >
                  GitHub ↗
                </a>
              </div>
            </nav>
          </div>
        </div>

        <div className="container">
          <header className="hero">
            <div className="badge">
              <span className="badge-pulse" />
              v0.1.0-alpha · Forged on Rust + Cranelift
            </div>
            <h1>
              Fast, safe, ergonomic.
              <br />
              <span>Forged in Rust.</span>
            </h1>
            <p>
              Ochre is a statically typed scripting and backend language with
              TypeScript/Go ergonomics, zero-null safety, colorless concurrency,
              and Cranelift native AOT compilation — all in one binary.
            </p>
            <div className="install-box">
              <span className="install-prompt">$</span>
              <code>{INSTALL_CMD}</code>
              <button className="copy-btn" onClick={handleCopyInstall}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </header>

          <section
            id="playground"
            className={`playground ${isStriking ? "striking" : ""}`}
          >
            <div className="pg-chrome">
              <div className="window-dots">
                <span className="dot rust" />
                <span className="dot amber" />
                <span className="dot gold" />
              </div>
              <span className="file-pill">{activeId}.och</span>
              <span className="shortcut-hint">Ctrl+Enter to forge &amp; run</span>
            </div>

            <div className="pg-toolbar">
              <div className="pg-tabs">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.id}
                    className={`tab-btn ${activeId === ex.id ? "active" : ""}`}
                    onClick={() => handleSelectExample(ex.id)}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
              <div className="pg-actions">
                <button
                  className="btn-secondary"
                  onClick={handleFormat}
                  disabled={!wasmReady}
                >
                  Format
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => setResult(null)}
                  disabled={!result}
                >
                  Clear
                </button>
                <button
                  className="btn-primary"
                  onClick={() => execute(code, true)}
                  disabled={!wasmReady}
                >
                  {!wasmReady
                    ? "Loading WASM..."
                    : isStriking
                    ? "⚡ Forging..."
                    : "▶ Run"}
                </button>
              </div>
            </div>

            <div className="pg-grid">
              <div className="editor-pane">
                <div className="line-gutter" aria-hidden="true">
                  {Array.from({ length: lineCount }, (_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  className="editor-textarea"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      (e.ctrlKey || e.metaKey) &&
                      e.key === "Enter" &&
                      wasmReady
                    ) {
                      e.preventDefault();
                      execute(code, true);
                    }
                  }}
                />
              </div>

              <div className="output-pane">
                <div className="forge-bar-track">
                  <div
                    key={strikeCount}
                    className={`forge-bar-fill ${strikeCount > 0 ? "running" : ""}`}
                  />
                </div>

                <div className="output-header">
                  <span>
                    Output · WASM VM
                    {result ? ` · Run #${result.runId}` : ""}
                  </span>
                  {result && (
                    <span className={result.ok ? "status-ok" : "status-err"}>
                      {result.ok ? "✓ OK" : "✗ ERROR"} · {result.ms.toFixed(2)}ms
                    </span>
                  )}
                </div>

                <div className="pipeline-steps">
                  <span
                    className={`step-pill ${
                      isStriking
                        ? "active"
                        : result
                        ? "done"
                        : ""
                    }`}
                  >
                    1. Lex &amp; Parse
                  </span>
                  <span>→</span>
                  <span
                    className={`step-pill ${
                      isStriking
                        ? "active"
                        : result
                        ? result.ok
                          ? "done"
                          : "fail"
                        : ""
                    }`}
                  >
                    2. Typecheck
                  </span>
                  <span>→</span>
                  <span
                    className={`step-pill ${
                      isStriking
                        ? "active"
                        : result
                        ? result.ok
                          ? "done"
                          : "fail"
                        : ""
                    }`}
                  >
                    3. Execute
                  </span>
                </div>

                <pre
                  key={result?.runId ?? 0}
                  className="output-pre"
                >
                  {!wasmReady && "Heating up Ochre WebAssembly runtime..."}
                  {wasmReady && !result && "Hit ▶ Run (or Ctrl+Enter) to execute."}
                  {wasmReady && result && (
                    <>
                      {result.output}
                      {result.error && (
                        <div className="output-err">{result.error}</div>
                      )}
                      {result.ok && !result.output && "(no output)"}
                    </>
                  )}
                </pre>
              </div>
            </div>
          </section>

          <section id="features">
            <div className="section-head">
              <div className="section-eyebrow">Why Ochre</div>
              <h2 className="section-title">
                Designed to remove everyday friction
              </h2>
            </div>
            <div className="features-grid">
              <div className="feature-card">
                <h3>No null. Explicit errors.</h3>
                <p>
                  Built-in <code>T?</code> Option, <code>T!E</code> Result,{" "}
                  <code>?</code> propagation, <code>??</code> coalescing, and
                  exhaustive <code>match</code> catch edge cases at compile time.
                </p>
              </div>
              <div className="feature-card">
                <h3>Safety without lifetime hell</h3>
                <p>
                  Immutable by default (<code>let</code> vs <code>var</code>) with
                  Copy-on-Write value semantics. No borrow-checker wall, no GC
                  pause spikes.
                </p>
              </div>
              <div className="feature-card">
                <h3>Colorless concurrency</h3>
                <p>
                  Spawn real parallel tasks with <code>spawn {"{ ... }"}</code>,{" "}
                  <code>join</code>, and typed channels — zero{" "}
                  <code>async/await</code> function coloring.
                </p>
              </div>
              <div className="feature-card">
                <h3>One binary toolchain</h3>
                <p>
                  <code>ochre run</code>, <code>build</code> (Cranelift AOT),{" "}
                  <code>test</code>, <code>fmt</code>, <code>check</code>,{" "}
                  <code>init</code>, <code>repl</code>, and <code>lsp</code> out
                  of the box.
                </p>
              </div>
            </div>
          </section>

          <section id="benchmark" className="bench-card">
            <div className="section-eyebrow">Cranelift Native AOT</div>
            <h2 className="section-title" style={{ marginBottom: 8 }}>
              Native speed when it counts
            </h2>
            <p style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
              Recursive <code>fib(35) = 9,227,465</code> — Bytecode VM vs.{" "}
              <code>ochre build</code> standalone native machine code:
            </p>

            <div className="bench-row">
              <div className="bench-label">
                <span>
                  Bytecode VM (<code>ochre bench_fib.och</code>)
                </span>
                <span>61.62s</span>
              </div>
              <div className="bench-track">
                <div className="bench-fill-vm" />
              </div>
            </div>

            <div className="bench-row">
              <div className="bench-label">
                <span>
                  <strong>Cranelift Native AOT</strong> (
                  <code>ochre build bench_fib.och</code>)
                </span>
                <strong style={{ color: "var(--green)" }}>
                  0.37s (~166x faster)
                </strong>
              </div>
              <div className="bench-track">
                <div className="bench-fill-aot" />
              </div>
            </div>
          </section>

          <footer className="footer">
            <span>Ochre Programming Language · Forged in Rust · MIT License</span>
            <span>
              <a
                href="https://github.com/ochre-sh/ochre"
                target="_blank"
                rel="noreferrer"
              >
                github.com/ochre-sh/ochre
              </a>
            </span>
          </footer>
        </div>
      </div>
    </>
  );
}
