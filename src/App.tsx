import { useEffect, useState, useCallback, useRef } from "react";
import { useOchreRun } from "./useOchreRun";
import initWasm, { format_ochre } from "./wasm/ochre_wasm";
import { highlightOchre } from "./ochreHighlight";
import { previewAlpha8 } from "./docs/preview";
import { EXAMPLES } from "./examples";
import forgeHeroImg from "./assets/forge-hero.jpg";
import CodeEditor from "./CodeEditor";
import SiteNavigation from "./components/SiteNavigation";
import FeaturesPage from "./pages/FeaturesPage";
import BenchmarksPage from "./pages/BenchmarksPage";
import AboutPage, { aboutMeta } from "./pages/AboutPage";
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
  const initialExample = previewAlpha8 && window.location.pathname === "/playground"
    ? EXAMPLES.find((ex) => ex.id === "team")!
    : EXAMPLES[0];
  const [activeId, setActiveId] = useState(initialExample.id);
  const [code, setCode] = useState(initialExample.code);
  const drafts = useRef(new Map<string, string>());
  const [custom, setCustom] = useState<string | null>(null);
  const examples = custom === null ? EXAMPLES : [...EXAMPLES, { id: "custom", label: "From docs", code: custom }];
  const original = examples.find((example) => example.id === activeId)!.code;
  const { run, result, running: isStriking, stop, clear, notice } = useOchreRun();
  const [copied, setCopied] = useState(false);
  const [strikeCount, setStrikeCount] = useState(0);

  const [formatError, setFormatError] = useState<string | null>(null);

  const focusNextDestination = useRef(false);
  const navigate = useCallback((path: string, focusDestination = false) => {
    const target = new URL(path, window.location.href);
    if (target.origin !== window.location.origin) return;
    if (window.location.href !== target.href) {
      window.history.pushState({}, "", target);
    }
    focusNextDestination.current = focusDestination;
    setRoute(parseRoute(target.pathname));
  }, []);

  useEffect(() => {
    const onPop = () => {
      focusNextDestination.current = false;
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const shouldFocus = focusNextDestination.current;
      focusNextDestination.current = false;
      const focusHeading = (heading: HTMLElement | null) => {
        heading?.setAttribute("tabindex", "-1");
        heading?.focus({ preventScroll: true });
      };
      const hash = window.location.hash.slice(1);
      if (!hash) {
        window.scrollTo(0, 0);
        if (shouldFocus) focusHeading(document.querySelector("h1"));
        return;
      }
      let id: string;
      try { id = decodeURIComponent(hash); } catch { return; }
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView();
      if (/^H[1-6]$/.test(target.tagName)) focusHeading(target);
      else if (shouldFocus) focusHeading(target.querySelector("h1, h2"));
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
            title: aboutMeta.title,
            desc: aboutMeta.description,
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
    setFormatError(null);
    if (triggerStrike) setStrikeCount((c) => c + 1);
    run(src);
  }, [run]);

  useEffect(() => {
    let cancelled = false;
    initWasm().then(() => {
      if (cancelled) return;
      setWasmReady(true);
    }).catch(() => {
      if (!cancelled) clear("Could not load Ochre. Reload the page to retry.");
    });
    return () => { cancelled = true; };
  }, [clear]);

  const initialized = useRef(false);
  useEffect(() => {
    if (route.page !== "home") {
      clear();
    } else if (wasmReady && !initialized.current) {
      initialized.current = true;
      if (code === initialExample.code) execute(code, false);
    }
  }, [wasmReady, route.page, clear, execute, code, initialExample]);

  const handleSelectExample = (id: string) => {
    const ex = examples.find((e) => e.id === id);
    if (!ex || activeId === id) return;
    drafts.current.set(activeId, code);
    const next = drafts.current.get(id) ?? ex.code;
    setActiveId(id);
    setCode(next);
    setFormatError(null);
    clear();
    if (wasmReady && next === ex.code) execute(next, true);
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
      setFormatError(null);
    } else if (parsed.error) {
      // Keep formatter diagnostics separate from execution history and Run counter.
      setFormatError(parsed.error);
    }
  };

  const handleCopyInstall = () => {
    navigator.clipboard.writeText(INSTALL_CMD);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleTryInPlayground = useCallback(
    (snippet: string) => {
      drafts.current.set(activeId, code);
      setCustom(snippet);
      setActiveId("custom");
      setCode(snippet);
      navigate("/playground#playground");
      if (wasmReady) {
        execute(snippet, true);
      }
    },
    [navigate, wasmReady, execute, activeId, code]
  );

  return (
    <div>
      {previewAlpha8 && (
        <div className="preview-notice">
          <strong>alpha.8 · Local preview</strong> <a href="/docs/learn/alpha-8">Learn the new syntax →</a> · Downloads and reference cover v{release.version}.
        </div>
      )}
      <SiteNavigation
        pathname={window.location.pathname}
        copied={copied}
        onCopyInstall={handleCopyInstall}
        onNavigate={navigate}
      />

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
                    {previewAlpha8 ? "Latest release" : "Developer preview"} · v{release.version} ↗
                  </a>
                  <h1 className="hero-title">
                    Write a script.
                    <span className="hero-title-accent">See it run.</span>
                  </h1>
                  <p className="hero-desc">
                    Ochre is an experimental, statically typed language built in Rust.
                    Start in your browser, then run scripts locally with the Ochre CLI.
                  </p>
                  <div className="hero-ctas">
                    <a href="#playground" className="pill-white">Open playground ↓</a>
                    <a className="pill-dark" href="/docs/learn/five-minute-tour">Five-minute tour</a>
                  </div>
                </div>
                <div className="hero-demo">
                  <img src={forgeHeroImg} alt="" className="hero-art-img" />
                  <a className="script-preview" href="#playground" onClick={() => handleSelectExample("hello")}>
                    <span>First script <span aria-hidden="true">↘</span></span>
                    <code>{highlightOchre(EXAMPLES[0].code)}</code>
                    <samp>Team size: 12</samp>
                  </a>
                </div>
              </div>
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
                  Runs locally in WebAssembly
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
                  <div className="pg-actions">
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
                      disabled={!wasmReady}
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
                      onClick={() => isStriking ? stop() : execute(code, true)}
                      disabled={!wasmReady}
                    >
                      {!wasmReady
                        ? "Loading..."
                        : isStriking
                        ? "Stop"
                        : "▶ Run"}
                    </button>
                  </div>
                </div>

                {activeId === "files" && (
                  <div className="pg-lesson">
                    <span>Files stay in memory for one run. Add another name and run again.</span>
                    <a href="/docs/learn/alpha-8#import-a-module">Use modules and packages in the CLI →</a>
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
                    <a href="/docs/learn/five-minute-tour">Count new members →</a>
                  </div>
                )}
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

                    <div className="output-header" role="status">
                      <span>
                        OUTPUT{result ? ` · Run #${result.runId}` : ""}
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
                            ? "active"
                            : !result
                            ? ""
                            : result.phase === "parse"
                            ? "fail"
                            : "done"
                        }`}
                      >
                        1. Parse
                      </span>
                      <span>→</span>
                      <span
                        className={`step-pill ${
                          isStriking
                            ? "active"
                            : !result || result.phase === "parse"
                            ? ""
                            : result.phase === "typecheck"
                            ? "fail"
                            : "done"
                        }`}
                      >
                        2. Typecheck
                      </span>
                      <span>→</span>
                      <span
                        className={`step-pill ${
                          isStriking
                            ? "active"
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

                    <div key={result?.runId ?? 0} className="output-content">
                      {notice && <p role="alert">{notice}</p>}
                      {!notice && !wasmReady && "Loading Ochre WebAssembly VM..."}
                      {wasmReady && !notice && !isStriking &&
                        !result &&
                        "Click ▶ Run (or press Ctrl+Enter) to execute."}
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
          <AboutPage />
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
