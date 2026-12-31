import ControlIcon from "../components/ControlIcon";
import release from "../docs/release.json";
import "./ecosystem.css";

const repo = "https://github.com/ochre-sh/ochre";
export const changelogMeta = {
  title: "Changelog — Ochre",
  description: "Published Ochre alpha releases, language changes, fixes and migrations.",
};

// Official published release dates (UTC): GitHub Releases API, retrieved 2026-12-23.

const releases = [
  { version: "0.1.0-alpha.9", date: "2026-12-31", title: "Shared tools for people and coding agents", sections: [
    ["Explore", "Use guide for offline examples, map for project structure, show for definitions and context for a focused view of a symbol."],
    ["Verify", "Check target compatibility, collect independent errors in one pass and run project verification. Use agent init to preview project instructions."],
    ["Strings", "Split once, strip prefixes and suffixes, slice Unicode text and join lists of strings."],
    ["Projects", "Refer to exported types and enum variants through module names. Use editor navigation across cached packages and inspect the cache with ochre cache verify."],
    ["Migration", "Splitting on an empty string now returns Unicode scalars without extra empty elements. Explicit Void functions can no longer return values. Give the function a result type or remove the returned value."],
  ] },
  { version: "0.1.0-alpha.8", date: "2026-12-16", title: "A language with a package ecosystem", sections: [
    ["Language", "Expression-bodied functions, String alias, say(), struct defaults and shorthand, indexed loops, typed collection methods and leading-dot chains."],
    ["Packages", "Edition 2026 introduces private-by-default modules and explicit imports. Registry packages use SHA-256 validation, SemVer resolution and lockfiles."],
    ["Tooling", "Named tests, more actionable parser and type diagnostics, build-info, temporary in-memory browser file operations, and improved LSP dependency refresh."],
    ["Fixes", "Test runner now detects unjoined descendant tasks and attempts bounded cleanup. Duplicate struct fields are rejected; project initialization and dependency handling are more robust."],
    ["Migration", "Existing projects without an edition retain legacy merged imports. To migrate, update declarations and callers to use explicit exports and imports, set edition = \"2026\", and check the project."],
  ] },
  { version: "0.1.0-alpha.7", date: "2026-12-10", title: "Correctness, reliability and engineering integrity", sections: [
    ["Fixes", "The published release and tagged changelog describe a correctness and reliability update resolving issues #1–#12 and website issues #4–#5."],
    ["Migration", "Consult the release changes and compare any scripts against the documented version before upgrading."],
  ] },
  { version: "0.1.0-alpha.6", date: "2026-12-06", title: "Alpha.6", sections: [] },
  { version: "0.1.0-alpha.5", date: "2026-12-06", title: "Alpha.5 · historical prerelease", sections: [] },
  { version: "0.1.0-alpha.4", date: "2026-12-04", title: "Type safety and compiler consistency", sections: [
    ["Language", "Deep immutability for let bindings, polymorphic built-in checking, improved task inference and evaluate-once nested copy-on-write updates."],
    ["Compiler", "Native AOT short-circuit logic and parallel-build isolation."],
    ["Migration", "Declare writable bindings with var; code that previously mutated a let value is rejected."],
  ] },
  { version: "0.1.0-alpha.3", date: "2026-12-03", title: "Alpha.3", sections: [] },
  { version: "0.1.0-alpha.2", date: "2026-12-02", title: "Alpha.2", sections: [] },
  { version: "0.1.0-alpha.1", date: "2026-12-02", title: "Alpha.1", sections: [] },
];

export default function ChangelogPage() {
  return <article className="subpage ecosystem-page changelog-page">
    <header className="subpage-hero">
      <p className="eyebrow">Releases / Changelog</p>
      <h1 className="subpage-title">Progress, in public.</h1>
      <p className="subpage-lead">Ochre is experimental. Follow what changed, what needs migration, and what is actually published. Dates below use UTC.</p>
      <p className="eco-meta"><a href={repo + "/releases/tag/v" + release.version}>Current official release · v{release.version} <ControlIcon name="diagonal"/></a></p>
      <p className="eco-meta"><a href="/docs/learn/alpha-9">Alpha.9 · Offline tools for people and agents <ControlIcon name="diagonal"/></a></p>
    </header>
    <section className="release-timeline" aria-label="Published releases">
      {releases.map(({version,date,title,sections}) => <article key={version} className="release-entry" id={"v"+version}>
        <div className="release-label"><time dateTime={date}>{date}</time><h2>v{version}</h2>{version === release.version && <p>Current release</p>}</div>
        <div className="release-description">
          <h3>{title}</h3>
          {sections.length ? <dl>{sections.map(([heading,body]) => <div key={heading}><dt>{heading}</dt><dd>{body}</dd></div>)}</dl> : <p>The official release record links the underlying source changes rather than supplying a detailed list. Review that record for the exact changes.</p>}
          <div className="eco-links">
            <a href={repo + "/releases/tag/v" + version}>Official release <ControlIcon name="diagonal"/></a>
            {version === release.version && <><a href="/docs/learn/migrate">Migration guide <ControlIcon name="right"/></a><a href={repo+"/blob/v"+version+"/CHANGELOG.md"}>Tagged changelog <ControlIcon name="diagonal"/></a></>}
          </div>
        </div>
      </article>)}
    </section>
    <aside className="eco-note"><h2>Development snapshots</h2><p>Development work is separate from official releases. This site does not describe snapshot behavior as shipped functionality.</p><a href={repo+"/releases/tag/dev-snapshot"}>Experimental snapshot record <ControlIcon name="diagonal"/></a></aside>
  </article>;
}
