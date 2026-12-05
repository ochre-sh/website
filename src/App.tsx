import { useEffect, useState, useCallback } from "react";
import initWasm, { run_ochre, format_ochre } from "./wasm/ochre_wasm";
import { EXAMPLES } from "./examples";
import forgeHeroImg from "./assets/forge-hero.jpg";
import CodeEditor from "./CodeEditor";
import FeaturesPage from "./pages/FeaturesPage";
import BenchmarksPage from "./pages/BenchmarksPage";
import AboutPage from "./pages/AboutPage";
import DocsPage from "./pages/DocsPage";
import DocsIndex from "./components/DocsIndex";
import { resolveDocByPath, DEFAULT_DOC_PATH } from "./docs/registry";
import release from "./docs/release.json";

type PageRoute =
  | { page: "home" }
  | { page: "features" }
  | { page: "benchmarks" }
  | { page: "docs"; slug?: string }
  | { page: "about" }
  | { page: "not-found" };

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
  if (clean === "/" || clean === "/playground") return { page: "home" };
  return { page: "not-found" };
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
    const target = new URL(path, window.location.href);
    if (target.origin !== window.location.origin) return;
    if (window.location.href !== target.href) {
      window.history.pushState({}, "", target);
    }
    setRoute(parseRoute(target.pathname));
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const hash = window.location.hash.slice(1);
      if (!hash) {
        window.scrollTo(0, 0);
        return;
      }
      let id: string;
      try { id = decodeURIComponent(hash); } catch { return; }
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView();
      if (/^H[1-6]$/.test(target.tagName)) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [route]);

  useEffect(() => {
    const meta = (() => {
      switch (route.page) {
        case "features":
          return {
            title: "Features — Ochre",
            desc: "Explicit options and results, copy-on-write value semantics, closures, and VM tasks and channels.",
            canonical: "https://ochrelang.org/features",
          };
        case "benchmarks":
          return {
            title: "Benchmarks — Ochre",
            desc: "The published fib(35) measurements compare Ochre’s bytecode VM and native AOT compiler on one workload.",
            canonical: "https://ochrelang.org/benchmarks",
          };
        case "about":
          return {
            title: "About — Ochre",
            desc: "What Ochre is, why it exists, and its roadmap.",
            canonical: "https://ochrelang.org/about",
          };
        case "docs": {
          if (!route.slug) return {
            title: "Documentation — Ochre Programming Language",
            desc: "Learn Ochre from first program to concurrency, guides, language reference, and compiler internals.",
            canonical: "https://ochrelang.org/docs",
          };
          const doc = resolveDocByPath(route.slug);
          if (!doc) return { title: "Documentation not found · Ochre", desc: "This documentation route does not exist." };
          return {
            title: `${doc.meta.title} · Docs — Ochre`,
            desc: doc.meta.description,
            canonical: `https://ochrelang.org${doc.path}`,
          };
        }
        case "not-found":
          return { title: "Page not found · Ochre", desc: "This Ochre page does not exist." };
        default:
          return {
            title: "Ochre — A language that forges fast",
            desc: "Ochre is a statically typed alpha language written in Rust, with a bytecode VM, a WebAssembly playground, and experimental native AOT.",
            canonical: "https://ochrelang.org/",
          };
      }
    })();
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", meta.desc);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if ("canonical" in meta && meta.canonical) {
      const link = canonEl ?? document.head.appendChild(document.createElement("link"));
      link.setAttribute("rel", "canonical");
      link.setAttribute("href", meta.canonical);
    } else {
      canonEl?.remove();
    }
    const robots = document.querySelector('meta[name="robots"]');
    robots?.setAttribute("content", "canonical" in meta ? "index, follow" : "noindex, follow");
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
      navigate("/playground#playground");
      if (wasmReady) {
        execute(snippet, true);
      }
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
                href="/docs"
                className={route.page === "docs" ? "nav-active" : ""}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  navigate("/docs");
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
                    Ochre v{release.version} is here ›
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
                    uses explicit optional values and fallible results. Run
                    scripts in the VM, or compile a supported subset to{" "}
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

      {route.page === "not-found" && (
        <main className="container subpage">
          <h1>Page not found</h1>
          <p>This Ochre page does not exist. <a href={DEFAULT_DOC_PATH}>Browse the documentation</a>.</p>
        </main>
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

      {route.page === "docs" && !route.slug && <DocsIndex onNavigate={navigate} />}
      {route.page === "docs" && route.slug && (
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
