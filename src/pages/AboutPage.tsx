import "./ecosystem.css";
import release from "../docs/release.json";

const repository = "https://github.com/ochre-sh/ochre";

export const aboutMeta = {
  title: "About Ochre — Write it together",
  description: "Why Ochre exists, how it works, and where this experimental, open-source programming language written in Rust is headed.",
};

const principles = [
  ["Predictable value semantics", "If you copy a price list to try out a discount, editing the copy should leave the original alone. That is the model for Ochre’s lists and maps. Channels, by contrast, are how tasks communicate."],
  ["Explicit absence and failure", "A customer record might have no phone number. Reading that record might also fail. Ochre uses Option for a value that might be absent and Result for an operation that might fail. Those are different situations, and the code can say so."],
  ["Straightforward concurrency", "Starting work, waiting for it to finish, and passing messages should be easy to spot in a program. In the CLI VM, tasks and channels provide those building blocks. Concurrency is not available in every runtime."],
  ["Static typing with approachable syntax", "Catch a wrong kind of value before the program runs without writing a type annotation on every local variable. The checker can often work out the type from the value you give it."],
  ["Integrated developer tooling", "Running, checking, formatting, and testing a program are part of the same workflow. The Ochre CLI puts those commands in one place, so there’s less to set up before writing your first program."],
  ["Performance without unnecessary complexity", "Start by writing code that’s easy to read. Measure where time goes, then improve the parts that matter. Native compilation is one experiment in that direction, not a promise that every program will run faster."],
];

const roadmap = [
  ["Correctness first", "Turn bug reports into regression tests and fix cases where the checker accepts a program the runtime can’t handle."],
  ["More consistent runtimes", "Compare the same programs across the CLI VM, browser, and native builds. Fix unintended differences and document the ones that remain."],
  ["Broader native compilation", "Expand coverage beyond the current subset as support can be tested against the VM."],
  ["A more useful standard library", "Let real programs guide which everyday operations belong in the standard library, and document how each one can fail."],
  ["An ecosystem built through use", "Grow the collection of examples and improve editor and project workflows as more people use Ochre for their own projects."],
];

export default function AboutPage() {
  return (
    <article className="subpage ecosystem-page about-page">
      <header className="subpage-hero">
        <div className="eyebrow">About Ochre</div>
        <h1 className="subpage-title">Write it together.</h1>
        <p className="subpage-lead">
          Ochre is an experimental, open-source language built in Rust for people and coding agents.
          You can learn the language, work alongside an agent or describe the outcome and ask it to do the implementation.
          In each case, you can inspect the same code, run the same tests and decide whether the result meets your needs.
        </p>
      </header>

      <section className="about-section" aria-labelledby="why">
        <h2 className="section-title" id="why">Why Ochre exists</h2>
        <div className="about-copy">
          <p>
            A small script often starts with a simple job: read a file, total some orders,
            print a report. Then a row is missing a price, the file can’t be opened, or a
            second report needs to use its own copy of the order list. Before long, the
            tricky part isn’t the calculation. It’s knowing what the program will do next.
          </p>
          <p>
            Ochre started as an experiment in making those everyday cases visible in the
            code without making the first draft harder to write. The long-term goal is a
            language you can reach for when a one-off script starts becoming a tool someone
            else depends on.
          </p>
        </div>
      </section>

      <section className="about-section" aria-labelledby="philosophy">
        <h2 className="section-title" id="philosophy">Design philosophy</h2>
        <div className="about-grid">
          {principles.map(([title, description]) => (
            <div className="about-card" key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="about-section" aria-labelledby="how">
        <h2 className="section-title" id="how">How Ochre works</h2>
        <figure className="about-flow">
          <figcaption>From source code to a running program</figcaption>
          <ol className="about-flow-steps" role="list" aria-label="Source and shared frontend">
            <li className="about-flow-node"><strong>Ochre source</strong><span>The <code>.och</code> file you write.</span></li>
            <li className="about-flow-node"><strong>Parser</strong><span>Turns the text into a structured program.</span></li>
            <li className="about-flow-node"><strong>Type checker</strong><span>Checks how values are used before execution or compilation.</span></li>
          </ol>
          <p className="about-flow-branch">After type checking, choose an execution path:</p>
          <ul className="about-flow-targets" role="list" aria-label="Execution paths">
            <li className="about-flow-node"><strong>Bytecode VM</strong><span>The CLI compiles your source into bytecode and runs it with <code>ochre run</code>.</span></li>
            <li className="about-flow-node"><strong>Native AOT · experimental</strong><span><code>ochre build</code> compiles a subset of Ochre ahead of time into a native executable.</span></li>
            <li className="about-flow-node"><strong>Browser WASM runtime</strong><span>The playground runs bytecode in a WebAssembly build of the VM. It doesn’t compile your program to WebAssembly.</span></li>
          </ul>
        </figure>
        <p className="about-note"><a href="/docs/internals/architecture">Explore the compiler architecture in Internals</a>.</p>
      </section>

      <section className="about-section" aria-labelledby="today">
        <div className="eyebrow"><a href={`/docs/learn/installation-and-first-program`}>Release v{release.version}</a></div>
        <h2 className="section-title" id="today">Where Ochre stands today</h2>
        <div className="about-grid">
          <div className="about-card">
            <h3>Implemented</h3>
            <p>The CLI VM supports alpha.9 features including <code>say</code>, <code>String</code>, method chains, struct defaults, indexed loops, Option and Result, Edition 2026 modules, tasks, channels, and verified packages via <a href="https://packages.ochrelang.org">packages.ochrelang.org</a>. The CLI includes checking, formatting, named tests, package management, and LSP.</p>
          </div>
          <div className="about-card">
            <h3>Experimental</h3>
            <p>Native compilation covers a tested subset including primitive values, expression functions, and basic control flow. The browser playground runs single-file alpha.9 programs with temporary in-memory files, without OS threads or HTTP serving.</p>
          </div>
          <div className="about-card">
            <h3>Known limitations</h3>
            <p>
              This is an alpha release. Native AOT does not yet cover structs, lists, closures, or channels, and the CLI HTTP server has documented limits.
              See <a href="/docs/reference/known-issues">Known Issues</a> and the <a href="/docs/reference/compatibility-matrix">backend compatibility matrix</a>.
            </p>
          </div>
          <div className="about-card">
            <h3>Still a goal</h3>
            <p>Broader native AOT coverage, generics, an expanded standard library (including OS-backed randomness), and growing the package catalog at <a href="https://packages.ochrelang.org">packages.ochrelang.org</a>.</p>
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="roadmap">
        <h2 className="section-title" id="roadmap">Roadmap</h2>
        <p className="about-copy">These are priorities, not a release calendar. What people find in real programs will help shape the work.</p>
        <ol className="about-priorities">
          {roadmap.map(([title, description]) => (
            <li key={title}><strong>{title}.</strong> {description}</li>
          ))}
        </ol>
      </section>

      <section className="about-section" aria-labelledby="open">
        <h2 className="section-title" id="open">Building in the open</h2>
        <div className="about-copy">
          <p>
            Ochre is an independent project, open source under the MIT license. It grows
            through experiments, what those experiments teach us, and feedback from people
            trying the language outside its own examples.
          </p>
          <p>
            Try a script you already know well, or build a small project from scratch.
            If something breaks, <a href={`${repository}/issues`}>report it</a> with the
            smallest example you can share. Questions about design decisions, docs fixes,
            and code contributions are welcome, too.
          </p>
        </div>
      </section>

      <section className="subpage-cta about-cta" aria-labelledby="try">
        <div>
          <h2 id="try">Try Ochre</h2>
          <p>Start with the tour, or go straight to the playground and change an example.</p>
        </div>
        <div className="hero-ctas">
          <a href="/docs/learn/five-minute-tour" className="pill-white">Five-minute tour</a>
          <a href="/docs" className="pill-dark">Documentation</a>
          <a href="/playground" className="pill-dark">Playground</a>
          <a href="https://packages.ochrelang.org" className="pill-dark">Packages</a>
          <a href={repository} className="pill-dark">GitHub repository</a>
          <a href={`${repository}/issues`} className="pill-dark">Issue tracker</a>
        </div>
      </section>
    </article>
  );
}
