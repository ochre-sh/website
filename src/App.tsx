import { useEffect, useState, useCallback } from "react";
import initWasm, { run_ochre, format_ochre } from "./wasm/ochre_wasm";
import { EXAMPLES } from "./examples";
import forgeHeroImg from "./assets/forge-hero.jpg";
import CodeEditor from "./CodeEditor";
import FeaturesPage from "./pages/FeaturesPage";
import BenchmarksPage from "./pages/BenchmarksPage";
import AboutPage from "./pages/AboutPage";
import DocsPage from "./pages/DocsPage";
import { resolveDocByPath, DEFAULT_DOC_PATH } from "./docs/registry";

type PageRoute =
  | { page: "home" }
  | { page: "features" }
  | { page: "benchmarks" }
  | { page: "docs"; slug?: string }
  | { page: "about" };

interface RunResult {
  runId: number;
  ok: boolean;
  output: string;
  error: string | null;
  ms: number;
}

const INSTALL_CMD =
  "curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/main/install.sh | sh";

function parseRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/features") return { page: "features" };
  if (clean === "/benchmarks") return { page: "benchmarks" };
  if (clean === "/about") return { page: "about" };
  if (clean === "/docs") return { page: "docs" };
  if (clean.startsWith("/docs/")) {
    const slug = clean.slice("/docs/".length);
    return { page: "docs", slug };
  }
  return { page: "home" };
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() =>
    parseRoute(window.location.pathname)
  );
  const [wasmReady, setWasmReady] = useState(false);
  const [activeId, setActiveId] = useState(EXAMPLES[0].id);
  const [code, setCode] = useState(EXAMPLES[0].code);
  const [result, setResult] = useState<RunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [strikeCount, setStrikeCount] = useState(0);
  const [isStriking, setIsStriking] = useState(false);

  const navigate = useCallback((path: string) => {
    const next = parseRoute(path);
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const meta = (() => {
      switch (route.page) {
        case "features":
          return {
            title: "Features — Ochre",
            desc: "Zero null, explicit T?/T!E error handling, Copy-on-Write safety, colorless concurrency, TypeScript-style closures, and one Rust binary.",
          };
        case "benchmarks":
          return {
            title: "Benchmarks — Ochre",
            desc: "Ochre Bytecode VM vs Cranelift Native AOT: 166x speedup on fib(35) (61.62s down to 0.37s) with a 164 KB gzipped WASM runtime.",
          };
        case "about":
          return {
            title: "About — Ochre",
            desc: "What Ochre is, why we built it, its 8-crate Rust compiler architecture, and the roadmap to v0.2.",
          };
        case "docs": {
          const doc = resolveDocByPath(route.slug);
          return {
            title: `${doc.meta.title} · Docs — Ochre`,
            desc: doc.meta.description,
            canonical: `https://ochrelang.org${doc.path}`,
          };
        }
        default:
          return {
            title: "Ochre — A language that forges fast",
            desc: "Ochre (.och) is a statically typed, general-purpose programming language written in Rust — zero null crashes, colorless concurrency, and 166x Cranelift native AOT.",
            canonical: "https://ochrelang.org/",
          };
      }
    })();
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", meta.desc);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl && "canonical" in meta && meta.canonical) {
      canonEl.setAttribute("href", meta.canonical);
    }
  }, [route]);

  const execute = useCallback((src: string, triggerStrike: boolean) => {
    if (triggerStrike) {
      setStrikeCount((c) => c + 1);
      setIsStriking(true);
    }

    const delay = triggerStrike ? 130 : 0;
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
        window.setTimeout(() => setIsStriking(false), 220);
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

  const handleTryInPlayground = useCallback(
    (snippet: string) => {
      setActiveId("custom");
      setCode(snippet);
      navigate("/");
      if (wasmReady) {
        execute(snippet, true);
      }
      window.setTimeout(() => {
        document
          .getElementById("playground")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    },
    [navigate, wasmReady, execute]
  );

  return (
    <div>
      {/* Minimal Top Bar */}
      <div className="container">
        <nav className="nav">
          <div className="nav-left">
            <a
              href="/"
              className="brand"
              onClick={(e) => {
                e.preventDefault();
                navigate("/");
              }}
            >
              ochre
            </a>
            <div className="nav-links">
              <a
                href="/features"
                className={route.page === "features" ? "nav-active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/features");
                }}
              >
                Features
              </a>
              <a
                href="/benchmarks"
                className={route.page === "benchmarks" ? "nav-active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/benchmarks");
                }}
              >
                Benchmarks
              </a>
              <a
                href={DEFAULT_DOC_PATH}
                className={route.page === "docs" ? "nav-active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(DEFAULT_DOC_PATH);
                }}
              >
                Docs
              </a>
              <a
                href="/about"
                className={route.page === "about" ? "nav-active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/about");
                }}
              >
                About
              </a>
            </div>
          </div>
          <div className="nav-right">
            <a
              href="https://github.com/ochre-sh/ochre"
              target="_blank"
              rel="noreferrer"
              className="nav-ghost"
            >
              GitHub
            </a>
            <button className="pill-white" onClick={handleCopyInstall}>
              {copied ? "✓ Copied" : "Install"}
            </button>
          </div>
        </nav>
      </div>

      {/* Home Page */}
      {route.page === "home" && (
        <>
          <header className="hero-section">
            <div className="container">
              <div className="hero-grid">
                <div className="hero-left">
                  <a
                    href="https://github.com/ochre-sh/ochre/releases"
                    target="_blank"
                    rel="noreferrer"
                    className="announce-pill"
                  >
                    Ochre v0.1-alpha is here ›
                  </a>
                  <h1 className="hero-title">
                    A language that
                    <span className="hero-title-accent">forges fast.</span>
                  </h1>
                </div>

                <div className="hero-right">
                  <p className="hero-desc">
                    <strong>Ochre</strong> is a statically typed, general-purpose
                    programming language written in <strong>Rust</strong>. It
                    eliminates <code>null</code> crashes, <code>async</code>{" "}
                    coloring, and lifetime friction — running scripts instantly
                    on its VM or compiling to{" "}
                    <strong>native machine code</strong> with Cranelift.
                  </p>
                  <div className="hero-ctas">
                    <a href="#playground" className="pill-white">
                      Try in Playground
                    </a>
                    <button
                      className="pill-dark"
                      onClick={() => navigate("/about")}
                    >
                      What is Ochre?
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="hero-art-wrap">
              <img
                src={forgeHeroImg}
                alt="Sculptural forged iron and molten ochre ribbons"
                className="hero-art-img"
              />
            </div>
          </header>

          <main className="container">
            <section id="playground" className="section-block">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Interactive Playground</div>
                  <h2 className="section-title">Run Ochre in your browser</h2>
                </div>
                <span className="shortcut-hint">
                  Compiled to 164 KB WebAssembly · Zero server round-trip
                </span>
              </div>

              <div className={`playground ${isStriking ? "striking" : ""}`}>
                <div className="pg-chrome">
                  <div className="window-dots">
                    <span className="dot active" />
                    <span className="dot" />
                    <span className="dot" />
                  </div>
                  <span className="file-pill">{activeId}.och</span>
                  <span className="shortcut-hint">Ctrl+Enter to run</span>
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
                      className="btn-ghost"
                      onClick={handleFormat}
                      disabled={!wasmReady}
                    >
                      Format
                    </button>
                    <button
                      className="btn-ghost"
                      onClick={() => setResult(null)}
                      disabled={!result}
                    >
                      Clear
                    </button>
                    <button
                      className="btn-run"
                      onClick={() => execute(code, true)}
                      disabled={!wasmReady}
                    >
                      {!wasmReady
                        ? "Loading..."
                        : isStriking
                        ? "Running..."
                        : "▶ Run"}
                    </button>
                  </div>
                </div>

                <div className="pg-grid">
                  <CodeEditor
                    value={code}
                    onChange={setCode}
                    onRun={() => {
                      if (wasmReady) execute(code, true);
                    }}
                  />

                  <div className="output-pane">
                    <div className="forge-bar-track">
                      <div
                        key={strikeCount}
                        className={`forge-bar-fill ${strikeCount > 0 ? "running" : ""}`}
                      />
                    </div>

                    <div className="output-header">
                      <span>
                        STDOUT{result ? ` · Run #${result.runId}` : ""}
                      </span>
                      {result && (
                        <span
                          className={result.ok ? "status-ok" : "status-err"}
                        >
                          {result.ok ? "✓ OK" : "✗ ERROR"} ·{" "}
                          {result.ms.toFixed(2)}ms
                        </span>
                      )}
                    </div>

                    <div className="pipeline-steps">
                      <span
                        className={`step-pill ${
                          isStriking ? "active" : result ? "done" : ""
                        }`}
                      >
                        1. Parse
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

                    <pre key={result?.runId ?? 0} className="output-pre">
                      {!wasmReady && "Loading Ochre WebAssembly VM..."}
                      {wasmReady &&
                        !result &&
                        "Click ▶ Run (or press Ctrl+Enter) to execute."}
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
              </div>

              <div className="install-strip">
                <code>$ {INSTALL_CMD}</code>
                <button className="pill-white" onClick={handleCopyInstall}>
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </section>
          </main>
        </>
      )}

      {/* Dedicated Subpages */}
      {route.page === "features" && (
        <main className="container">
          <FeaturesPage onNavigate={navigate} />
        </main>
      )}

      {route.page === "benchmarks" && (
        <main className="container">
          <BenchmarksPage onNavigate={navigate} />
        </main>
      )}

      {route.page === "docs" && (
        <DocsPage
          slug={route.slug}
          wasmReady={wasmReady}
          onNavigate={navigate}
          onTryCode={handleTryInPlayground}
        />
      )}

      {route.page === "about" && (
        <main className="container">
          <AboutPage onNavigate={navigate} />
        </main>
      )}

      <div className="container">
        <footer className="footer">
          <span>ochre · forged in rust · mit license</span>
          <div className="footer-links">
            <a
              href="/features"
              onClick={(e) => {
                e.preventDefault();
                navigate("/features");
              }}
            >
              Features
            </a>
            <a
              href="/benchmarks"
              onClick={(e) => {
                e.preventDefault();
                navigate("/benchmarks");
              }}
            >
              Benchmarks
            </a>
            <a
              href="/docs"
              onClick={(e) => {
                e.preventDefault();
                navigate("/docs");
              }}
            >
              Docs
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate("/about");
              }}
            >
              About
            </a>
            <a
              href="https://github.com/ochre-sh/ochre"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
