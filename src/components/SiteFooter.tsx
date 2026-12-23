import BrandMark from "./BrandMark";
const groups = [
  ["Language", [["Features", "/features"], ["Playground", "/playground"], ["Benchmarks", "/benchmarks"], ["Specification", "/docs/specification"]]],
  ["Learn", [["Documentation", "/docs"], ["Getting started", "/docs/learn/five-minute-tour"], ["Project guides", "/docs/guides/build-a-cli"], ["Installation", "/docs/learn/installation-and-first-program"]]],
  ["Ecosystem", [["Packages", "/packages"], ["Editor support", "/docs/reference/cli"], ["GitHub", "https://github.com/ochre-sh/ochre"], ["Releases", "https://github.com/ochre-sh/ochre/releases"]]],
  ["Project", [["About", "/about"], ["Contributing", "https://github.com/ochre-sh/ochre/blob/main/CONTRIBUTING.md"], ["Issues", "https://github.com/ochre-sh/ochre/issues"], ["Changelog", "/changelog"]]]
] as const;
export default function SiteFooter() {
  return <footer className="site-footer"><div className="container footer-grid">
    <div className="footer-brand"><a className="brand" href="/"><BrandMark/></a><p>Forged in Rust.<br/>Built in the open.</p><small>MIT license · Experimental</small></div>
    {groups.map(([heading, links]) => <div key={heading}><h2>{heading}</h2><ul>{links.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul></div>)}
  </div></footer>;
}
