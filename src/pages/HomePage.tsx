import { useState, type ReactNode } from "react";
import release from "../docs/release.json";
import { EXAMPLES } from "../examples";
import { highlightOchre } from "../ochreHighlight";
import InteractiveCodeBlock from "../components/InteractiveCodeBlock";
import ControlIcon from "../components/ControlIcon";
import { benchmarkRows } from "./BenchmarksPage";

const docs = "/docs/learn/";
const topics = [
  { title:"The basics", text:"Declare immutable values with let, mutable values with var. The checker infers types from expressions.", id:"hello", doc:"variables-mutability-and-types", expected:"Team size: 12" },
  { title:"Functions & collections", text:"Transform a list with closures and compose small functions.", id:"closures", doc:"collections", expected:"Scaled numbers, even numbers and total." },
  { title:"Structs", text:"Give data a shape, with defaults for common values.", id:"team", doc:"structs-and-enums", expected:"Three team members with a role each." },
  { title:"Pattern matching", text:"Handle the variants of an enum explicitly.", id:"structs", doc:"pattern-matching", expected:"Two greetings, with distinct role badges." },
  { title:"Explicit errors", text:"Use Option for absence and Result for recoverable failure. Propagate or handle errors.", id:"errors", doc:"option-and-result", expected:"A successful ratio, a fallback and a handled error." },
  { title:"Concurrency", text:"Spawn tasks and communicate through typed channels in the CLI VM. Browser host concurrency is not supported.", id:null, doc:"concurrency-and-channels", expected:"Run the guide locally using the CLI VM." },
  { title:"Modules & packages", text:"Organize an Edition 2026 project, resolve dependencies and selectively import exported types.", id:null, doc:"modules-and-imports", expected:"Install dependencies and run locally, not in WebAssembly." },
] as const;
const workflows = [
  ["Check, run, format", "ochre check\nochre run\nochre fmt src/main.och", "Use the CLI from your project directory.", "/docs/reference/cli"],
  ["Test your program", "ochre test", "Named tests run in the CLI VM.", "/docs/learn/testing-and-debugging"],
  ["Compile supported code", "ochre build src/main.och -o app", "Experimental native AOT covers a subset, not every VM program.", "/docs/guides/compile-to-native"],
] as const;
export default function HomePage({ editor, wasmReady, onTryCode, onSelectExample, onCopyInstall, copied, installCommand }: { editor:ReactNode; wasmReady:boolean; onTryCode:(s:string)=>void; onSelectExample:(id:string)=>void; onCopyInstall:()=>void; copied:boolean; installCommand:string }) {
  const [step, setStep] = useState(0);
  const [topicId, setTopicId]=useState(0);
  const topic=topics[topicId];
  const example=topic.id ? EXAMPLES.find(e=>e.id===topic.id) : undefined;
  return <main id="main-content" className="home-redesign">
    <section className="forge-hero" aria-labelledby="home-title">
      <div className="forge-intro container">
        <a className="release-indicator" href="/changelog"><span aria-hidden="true"/> v{release.version} <span>·</span> Experimental</a>
        <h1 id="home-title"><span className="hero-title-line">Write it</span>{" "}<em>together.</em></h1>
        <p>Ochre is a statically typed language for people and coding agents. Write it yourself, pair with an agent, or describe the result and let your agent write the code.</p>
        <div className="hero-ctas"><a className="button-gold" href="#playground">Try Ochre <ControlIcon name="down"/></a><a className="button-outline" href="/docs/learn/alpha-9">Use an agent <ControlIcon name="diagonal"/></a></div>
      </div>
    </section>
    <section id="playground" className="hero-live container">
      <div className="workbench-title">
        <h2>Playground</h2>
        <span>Ctrl + Enter to run</span>
      </div>
      {editor}
    </section>
    <section className="section-wash"><div className="container home-section two-column">
      <div>
        <span className="section-label">One task · Three ways to start</span>
        <h2>You choose <em>how much to write.</em></h2>
        <p>Start with a request in plain language. You can leave the syntax to your coding agent and review the examples it returns.</p>
        <div className="inline-links">
          <a className="text-link" href="/docs/learn/five-minute-tour">Write it yourself ↗</a>
          <a className="text-link" href="/docs/learn/alpha-9">Pair on a change ↗</a>
          <a className="text-link" href="/docs/learn/alpha-9#delegate-the-task">Hand off the task ↗</a>
        </div>
      </div>
      <div className="pipeline-card">
        <span>Example · A greeting</span>
        <p>“Trim extra spaces around names. Keep spaces between words.”</p>
        <section className="agent-steps" key={step}>
          <pre><code>{highlightOchre('fn greet(name: Str) => "Hello, " + name.trim() + "!"')}</code></pre>
          <strong>✓ “  Ama Mensah  ” → “Hello, Ama Mensah!”</strong>
        </section>
        <button type="button" className="text-link" onClick={() => setStep(step + 1)}>Replay example ↻</button>
      </div>
    </div></section>
    <section className="install-band"><div className="container install-band-inner"><div><strong>Take it to your terminal.</strong><small>macOS / Linux · pinned official release</small></div><code>{installCommand}</code><button className="button-outline install-copy" onClick={onCopyInstall}><ControlIcon name={copied?"check":"copy"}/>{copied?"Copied!":"Copy install"}</button><span className="sr-only" role="status">{copied?"Installation command copied.":""}</span><a href="/docs/learn/installation-and-first-program">All platforms ↗</a></div></section>
    <section className="home-section container value-section"><div className="editorial-lead"><span className="section-label">01 / Philosophy</span><h2>Clarity is a <em>design choice.</em></h2><p>Readable code is not just about syntax. Ochre explores how everyday operations can be predictable without hiding the important details.</p><a className="text-link" href="/docs/learn/why-ochre">Why Ochre exists ↗</a></div>
      <div className="value-demo"><h3>Change a copy. Keep the original.</h3><p>Lists use copy-on-write value semantics. Mutating one binding preserves the other. Edit the second number and run the program to see for yourself.</p><InteractiveCodeBlock lang="ochre" meta={["runnable"]} code={EXAMPLES.find(e=>e.id==="lists")!.code} wasmReady={wasmReady} onTryCode={onTryCode}/><a className="text-link" href="/docs/learn/copy-on-write">Read about value semantics ↗</a></div>
    </section>
    <section className="section-wash"><div className="container home-section"><div className="section-intro"><span className="section-label">02 / Explore</span><h2>Learn by doing.</h2><p>Start with an idea, run it in the workbench and make it your own. CLI-only features have their own guide.</p></div><div className="explorer">
      <div className="explorer-topics" aria-label="Language topics">{topics.map((t,i)=><button key={t.title} aria-pressed={topicId===i} onClick={()=>setTopicId(i)}><span>{String(i+1).padStart(2,"0")}</span>{t.title}<span aria-hidden="true">↗</span></button>)}</div>
      <div className="explorer-content"><span className="target-label">{example?"Browser + CLI VM":"Local CLI VM"}</span><h3>{topic.title}</h3><p>{topic.text}</p>{example&&<pre className="example-preview"><code>{highlightOchre(example.code)}</code></pre>}<p><strong>Expected:</strong> {topic.expected}</p><div className="inline-links">{example&&<button className="button-gold" onClick={()=>{onSelectExample(example.id); document.getElementById("playground")?.scrollIntoView();}}>Try in workbench ↑</button>}<a className="text-link" href={docs+topic.doc}>Read the chapter ↗</a></div></div>
    </div></div></section>
    <section className="container home-section"><div className="section-intro"><span className="section-label">03 / Build</span><h2>Small programs, real work.</h2><p>Start with a CLI utility, a small API or a batch processor. Each guide is tied to the released language, not a speculative example.</p></div>
      <div className="application-list">{[["Command-line task manager","Keep and export a list of tasks","/docs/guides/build-a-task-manager"],["HTTP quote API","Respond to an HTTP request with a team-plan quote","/docs/guides/build-a-team-plan-quote-api"],["Concurrent processor","Process a batch of work using tasks and channels","/docs/guides/build-a-concurrent-processor"]].map(([title,desc,href],i)=><a key={href} href={href}><small>0{i+1} · CLI VM</small><h3>{title}</h3><p>{desc}</p><span>Build the project ↗</span></a>)}</div>
    </section>
    <section className="section-wash"><div className="container home-section two-column"><div><span className="section-label">04 / Measurement</span><h2>Performance needs context.</h2><p>Compare bytecode VM and experimental native AOT on the same workload. The benchmarks page records methodology, versions and limitations rather than making blanket performance claims.</p><a className="button-outline" href="/benchmarks">View benchmarks ↗</a></div><div className="pipeline-card"><span>FIB(35) · ALPHA.8 · MEDIAN OF 3 RUNS</span><strong>Same source. Same result.</strong><div>{benchmarkRows.map(row=><p key={row.target}><b>{row.median.toFixed(3)} s</b><small>{row.target}</small></p>)}</div><p>One recursive benchmark on Linux x86-64; not a general performance comparison.</p><a href="/benchmarks" className="text-link">Methodology and all samples ↗</a></div></div></section>
    <section className="container home-section two-column"><div><span className="section-label">05 / Packages</span><h2>Build on each other.</h2><p>Discover public packages, install dependencies, and create libraries of your own. Ochre's lockfile records exact resolved versions.</p><div className="inline-links"><a className="button-gold" href="/packages">Browse packages</a><a className="text-link" href="/docs/guides/packages">Publishing guide ↗</a></div></div><div className="pipeline-card"><span>CLI / PROJECT</span><pre><code>ochre init journal{"\n"}cd journal{"\n"}ochre add slug</code></pre><span>src/main.och</span><pre><code>{highlightOchre('import "@slug"\nsay(slug.make("Hello, Ochre 8!"))')}</code></pre><small>Run locally: <code>ochre run</code>. Registry installation requires a connection on first resolve.</small></div></section>
    <section className="section-wash"><div className="container home-section"><div className="section-intro"><span className="section-label">06 / Tools</span><h2>A language is more than syntax.</h2><p>The CLI, formatter, type checker, tests, package manager, language server and browser playground support the development workflow. Editor integration and native coverage are still evolving.</p></div><div className="workflow-grid">{workflows.map(([title,cmd,desc,href])=><article key={title}><h3>{title}</h3><pre><code>{cmd}</code></pre><p>{desc}</p><a className="text-link" href={href}>Learn more ↗</a></article>)}</div></div></section>
    <section className="container home-section status-community"><div><span className="section-label">07 / Status</span><h2>Still taking shape.</h2><p>Ochre is experimental. Syntax and behavior can evolve; the CLI, browser and experimental native compiler do not promise identical coverage. Report surprising behavior and share what you learn.</p><div className="inline-links"><a href="/docs/reference/known-issues">Known issues ↗</a><a href="/docs/specification">Specification ↗</a><a href="/changelog">Changelog ↗</a></div></div><div><span className="section-label">08 / Community</span><h2>Help shape <em>Ochre.</em></h2><p>Try the language, build a small project, challenge the design, improve the docs or contribute to its implementation.</p><div className="inline-links"><a className="button-gold" href="https://github.com/ochre-sh/ochre">Explore GitHub ↗</a><a className="text-link" href="https://github.com/ochre-sh/ochre/issues">Report a bug ↗</a></div></div></section>
  </main>;
}
