import ControlIcon from "./components/ControlIcon";
import { lazy, Suspense, useEffect, useState, useCallback, useRef, type RefObject } from "react";
import NotFound from "./pages/NotFound";
import "./page-states.css";
import release from "./docs/release.json";
import SiteNavigation from "./components/SiteNavigation";
import SiteFooter from "./components/SiteFooter";
import Playground, { usePlayground } from "./components/Playground";
import HomePage from "./pages/HomePage";
import FeaturesPage from "./pages/FeaturesPage";
import BenchmarksPage from "./pages/BenchmarksPage";
import AboutPage, { aboutMeta } from "./pages/AboutPage";
import ChangelogPage, { changelogMeta } from "./pages/ChangelogPage";
import PackagesPage, { packagesMeta } from "./pages/PackagesPage";
// Defer the documentation components and their entire Markdown/search corpus.
const DocsPage = lazy(() => import("./pages/DocsPage"));
const DocsIndex = lazy(() => import("./components/DocsIndex"));

type PageRoute =
  | { page: "home" }
  | { page: "features" }
  | { page: "benchmarks" }
  | { page: "docs"; slug?: string }
  | { page: "about" }
  | { page: "playground" }
  | { page: "packages" }
  | { page: "changelog" }
  | { page: "not-found" };

const INSTALL_CMD =
  `curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/v${release.version}/install.sh | OCHRE_VERSION=v${release.version} sh`;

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
  if (clean === "/playground") return { page: "playground" };
  if (clean === "/packages") return { page: "packages" };
  if (clean === "/changelog") return { page: "changelog" };
  if (clean === "/") return { page: "home" };
  return { page: "not-found" };
}

function RouteFocus({ route, focusNextDestination }: { route: PageRoute; focusNextDestination: RefObject<boolean> }) {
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

  return null;
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() =>
    parseRoute(window.location.pathname)
  );
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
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

  const playground = usePlayground(navigate, route.page === "home" || route.page === "playground", route.page === "playground");

  useEffect(() => {
    const onPop = () => {
      focusNextDestination.current = false;
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);


  useEffect(() => {
    let cancelled = false;
    async function updateMetadata() {
    const meta = await (async () => {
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
            desc: "Explore 102 coding agent submissions, five practical OchreBench tasks and VM and native timings with methods and raw data.",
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
            desc: "Learn Ochre, pair with a coding agent or delegate your first task. Explore guides, the language reference and compiler internals.",
            canonical: "https://ochrelang.org/docs",
          };
          const {resolveDocByPath} = await import("./docs/registry");
          const doc = resolveDocByPath(route.slug);
          if (!doc) return { title: "Documentation not found · Ochre", desc: "This documentation route does not exist." };
          return {
            title: `${doc.meta.title} · Docs — Ochre`,
            desc: doc.meta.description,
            canonical: `https://ochrelang.org${doc.path}`,
          };
        }
        case "playground": return {title:"Ochre Playground", desc:"Write and run Ochre with the official browser WebAssembly runtime.", canonical:"https://ochrelang.org/playground"};
        case "packages": return {title:packagesMeta.title, desc:packagesMeta.description, canonical:"https://ochrelang.org/packages"};
        case "changelog": return {title:changelogMeta.title, desc:changelogMeta.description, canonical:"https://ochrelang.org/changelog"};
        case "not-found":
          return { title: "Page not found · Ochre", desc: "This Ochre page does not exist." };
        default:
          return {
            title: "Ochre — Write it together",
            desc: "Ochre is a statically typed language for people and coding agents. Write it yourself, pair with an agent, or describe the result and let your agent write the code.",
            canonical: "https://ochrelang.org/",
          };
      }
    })();
    if (cancelled) return;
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
    }
    void updateMetadata().catch(() => { /* Existing prerendered metadata remains if a chunk fails. */ });
    return () => { cancelled = true; };
  }, [route]);

  const handleCopyInstall = async () => {
    try { await navigator.clipboard.writeText(INSTALL_CMD); setCopied(true); setCopyError(false); setTimeout(() => setCopied(false), 1800); }
    catch { setCopyError(true); }
  };
  return <div className="site-shell">
    <a href="#main-content" className="site-skip">Skip to content</a>
    <header className="site-header">
      <SiteNavigation pathname={window.location.pathname} copied={copied} onCopyInstall={handleCopyInstall} onNavigate={navigate}/>
      {copyError && <p role="status" className="container">Could not copy. <a href="/docs/learn/installation-and-first-program">See installation instructions.</a></p>}
    </header>
    <Suspense fallback={
      <main id="main-content" tabIndex={-1} className="page-loading">
        <div role="status">
          <img src="/brand/ochre-mark.png" width="44" height="44" alt="" />
          Loading documentation…
        </div>
      </main>
    }>
    {route.page === "home" ? <HomePage editor={<Playground {...playground} compact onExpand={()=>navigate("/playground#playground", true)}/>}
      wasmReady={playground.wasmReady} onTryCode={playground.tryCode} onSelectExample={playground.selectExample} onCopyInstall={handleCopyInstall} copied={copied} installCommand={INSTALL_CMD}/>
    : <div id="main-content" tabIndex={-1}>
      {route.page === "playground" && <main className="container dedicated-playground" id="playground"><div className="section-intro"><span className="section-label">Playground · v{release.version}</span><h1>Run Ochre in your browser</h1><p>Try a sample or paste a single file from your coding agent. Run it with a new input and compare the output with what you asked for. <a className="text-link" href="/docs/learn/alpha-9">For projects, use the CLI <ControlIcon name="diagonal"/></a></p></div><Playground {...playground}/></main>}
      {route.page === "features" && <main className="container"><FeaturesPage onNavigate={navigate}/></main>}
      {route.page === "benchmarks" && <main className="container"><BenchmarksPage onNavigate={navigate}/></main>}
      {route.page === "docs" && !route.slug && <DocsIndex onNavigate={navigate}/>}
      {route.page === "docs" && route.slug && <DocsPage slug={route.slug} wasmReady={playground.wasmReady} onNavigate={navigate} onTryCode={playground.tryCode}/>}
      {route.page === "about" && <main className="container"><AboutPage/></main>}
      {route.page === "packages" && <main className="container"><PackagesPage/></main>}
      {route.page === "changelog" && <main className="container"><ChangelogPage/></main>}
      {route.page === "not-found" && <NotFound />}
    </div>}
    <RouteFocus route={route} focusNextDestination={focusNextDestination}/>
    </Suspense>
    <SiteFooter/>
  </div>;
}
