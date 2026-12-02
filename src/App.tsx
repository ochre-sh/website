import { useEffect, useState, useCallback } from "react";
import initWasm, { run_ochre, format_ochre } from "./wasm/ochre_wasm";
import { EXAMPLES } from "./examples";

interface RunResult {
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

  const execute = useCallback((src: string) => {
    const t0 = performance.now();
    const raw = run_ochre(src);
    const ms = performance.now() - t0;
    const parsed = JSON.parse(raw) as {
      ok: boolean;
      output: string;
      error: string | null;
    };
    setResult({ ...parsed, ms });
  }, []);

  useEffect(() => {
    initWasm().then(() => {
      setWasmReady(true);
      execute(EXAMPLES[0].code);
    });
  }, [execute]);

  const handleSelectExample = (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setActiveId(id);
    setCode(ex.code);
    if (wasmReady) {
      execute(ex.code);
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
      setResult({ ok: false, output: "", error: parsed.error, ms: 0 });
    }
  };

  const handleCopyInstall = () => {
    navigator.clipboard.writeText(INSTALL_CMD);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="container">
      <nav className="nav">
        <div className="brand">
          <span className="brand-dot" />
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
          >
            GitHub
          </a>
        </div>
      </nav>

      <header className="hero">
        <div className="badge">v0.1.0-alpha · Written in Rust</div>
        <h1>
          Fast, safe, ergonomic.
          <br />
          <span>Forged in Rust.</span>
        </h1>
        <p>
          Ochre is a statically typed scripting and backend language with
          TypeScript/Go ergonomics, zero-null safety, colorless concurrency, and
          Cranelift native AOT compilation — all in one binary.
        </p>
        <div className="install-box">
          <code>{INSTALL_CMD}</code>
          <button className="copy-btn" onClick={handleCopyInstall}>
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </header>

      <section id="playground" className="playground">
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
              className="btn-primary"
              onClick={() => execute(code)}
              disabled={!wasmReady}
            >
              {wasmReady ? "▶ Run" : "Loading WASM..."}
            </button>
          </div>
        </div>

        <div className="pg-grid">
          <div className="editor-pane">
            <textarea
              className="editor-textarea"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && wasmReady) {
                  e.preventDefault();
                  execute(code);
                }
              }}
            />
          </div>
          <div className="output-pane">
            <div className="output-header">
              <span>Output (WebAssembly VM)</span>
              {result && (
                <span className={result.ok ? "status-ok" : "status-err"}>
                  {result.ok ? "OK" : "ERROR"} · {result.ms.toFixed(2)}ms
                </span>
              )}
            </div>
            <pre className="output-pre">
              {!wasmReady && "Initializing Ochre WASM runtime..."}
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
        <h2 className="section-title">Designed to remove everyday friction</h2>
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
              Copy-on-Write value semantics. No borrow-checker wall, no GC pause
              spikes.
            </p>
          </div>
          <div className="feature-card">
            <h3>Colorless concurrency</h3>
            <p>
              Spawn real parallel tasks with <code>spawn {"{ ... }"}</code>,{" "}
              <code>join</code>, and typed channels — zero <code>async/await</code>{" "}
              function coloring.
            </p>
          </div>
          <div className="feature-card">
            <h3>One binary toolchain</h3>
            <p>
              <code>ochre run</code>, <code>build</code> (Cranelift AOT),{" "}
              <code>test</code>, <code>fmt</code>, <code>check</code>,{" "}
              <code>init</code>, <code>repl</code>, and <code>lsp</code> out of
              the box.
            </p>
          </div>
        </div>
      </section>

      <section id="benchmark" className="bench-card">
        <h2 className="section-title" style={{ marginBottom: 8 }}>
          Native speed when it counts
        </h2>
        <p style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
          Recursive <code>fib(35) = 9,227,465</code> — Bytecode VM vs.{" "}
          <code>ochre build</code> (Cranelift Native AOT):
        </p>

        <div className="bench-row">
          <div className="bench-label">
            <span>Bytecode VM (<code>ochre bench_fib.och</code>)</span>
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
        <span>Ochre Programming Language · MIT License</span>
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
  );
}
