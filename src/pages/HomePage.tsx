import FieldLab, { AgentLinks } from "../components/FieldLab";
import { PilotScores } from "../components/BenchEvidence";
import Lookout from "../components/Lookout";
import { useState, type ReactNode } from "react";
import release from "../docs/release.json";
import { EXAMPLES } from "../examples";
import { Snippet } from "../ochreHighlight";
import Trail from "../components/Trail";
import ControlIcon from "../components/ControlIcon";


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
  ["Run a project", "ochre check\nochre run", "Check for errors first. If the check passes, run the entry file from your project directory.", "/docs/reference/cli"],
  ["Explore with an agent", "ochre agent init\nochre map\nochre guide --search trim", "Preview the instructions, inspect the project and find a string method offline. These commands leave your files untouched.", "/docs/learn/alpha-9"],
  ["Format a file", "ochre fmt src/main.och\nochre fmt --write src/main.och", "The first command previews the formatting. Run the second to save it.", "/docs/reference/cli"],
  ["Test a change", "ochre test\nochre verify", "Run named tests, then check the whole project. Look for skipped checks in the report.", "/docs/learn/testing-and-debugging"],
  ["Build a native app", "ochre check --target native\nochre build src/main.och -o app", "Check native compatibility first. If your program uses an unsupported feature, run it on the VM with ochre run.", "/docs/guides/compile-to-native"],
] as const;
export default function HomePage({ editor, onTryCode, onSelectExample, onCopyInstall, copied, installCommand }: { editor:ReactNode; wasmReady:boolean; onTryCode:(s:string)=>void; onSelectExample:(id:string)=>void; onCopyInstall:()=>void; copied:boolean; installCommand:string }) {
  const [task,chooseTask]=useState(0);
  const [adapter,select] = useState(0);
  const [topicId, setTopicId]=useState(0);
  const topic=topics[topicId];
  const example=topic.id ? EXAMPLES.find(e=>e.id===topic.id) : undefined;
  return <main id="main-content" className="home-redesign">
    <section className="forge-hero" aria-labelledby="home-title">
      <div className="forge-intro container">
        <a className="release-indicator" href="/changelog"><span aria-hidden="true"/> v{release.version} <span>·</span> Experimental</a>
        <h1 id="home-title"><span className="hero-title-line">Write it</span>{" "}<em>together.</em></h1>
        <p>Ochre is a statically typed language for people and coding agents. Write it yourself, pair with an agent, or describe the result and let your agent write the code.</p>
        <div className="hero-ctas"><a className="button-gold" href="#playground">Try Ochre <ControlIcon name="down"/></a><a className="button-outline" href="#agent-task" onClick={()=>document.querySelector("details#agent-task")?.setAttribute("open","")}>Use an agent <ControlIcon name="diagonal"/></a></div>
        <AgentLinks select={select}/>
      </div>
    </section>
    <section id="playground" className="hero-live container">
      <div className="workbench-title">
        <h2>Playground</h2>
        <span>Ctrl + Enter to run</span>
      </div>
      {editor}
      <nav className="experiment-index" aria-label="Interactive examples">
        {[
          ["lookout","Light the tower"],
          ["agent-kit","Set up an agent"],
          ["diagnostics","Fix a compiler error"],
          ["trail","Move the trail"],
        ].map(([id,label],index)=><a key={id} href={"#"+id}>
          <span>0{index+1}</span>{label}<ControlIcon name="down"/>
        </a>)}
      </nav>
    </section>
    <Lookout open={onTryCode}/>
    <FieldLab open={onTryCode} adapter={adapter} select={select}/>
    <section className="install-band"><div className="container install-band-inner"><div><strong>Take it to your terminal.</strong><small>macOS / Linux · pinned official release</small></div><code>{installCommand}</code><button className="button-outline install-copy" onClick={onCopyInstall}><ControlIcon name={copied?"check":"copy"}/>{copied?"Copied!":"Copy install"}</button><span className="sr-only" role="status">{copied?"Installation command copied.":""}</span><a href="/docs/learn/installation-and-first-program">All platforms <ControlIcon name="diagonal"/></a></div></section>
    <Trail open={onTryCode}/>
    <section className="section-wash"><div className="container home-section"><div className="section-intro"><span className="section-label">05 / Explore</span><h2>Learn by doing.</h2><p>Start with an idea, run it in the workbench and make it your own. CLI-only features have their own guide.</p></div><div className="explorer">
      <div className="explorer-topics" aria-label="Language topics">{topics.map((t,i)=><button key={t.title} aria-pressed={topicId===i} onClick={()=>setTopicId(i)}><span>{String(i+1).padStart(2,"0")}</span>{t.title}<span aria-hidden="true"><ControlIcon name="diagonal"/></span></button>)}</div>
      <div className="explorer-content"><span className="target-label">{example?"Browser + CLI VM":"Local CLI VM"}</span><h3>{topic.title}</h3><p>{topic.text}</p>{example&&<Snippet className="example-preview" code={example.code}/>}<p><strong>Expected:</strong> {topic.expected}</p><div className="inline-links">{example&&<button className="button-gold" onClick={()=>{onSelectExample(example.id); document.getElementById("playground")?.scrollIntoView();}}>Try in workbench <ControlIcon name="up"/></button>}<a className="text-link" href={docs+topic.doc}>Read the chapter <ControlIcon name="diagonal"/></a></div></div>
    </div></div></section>
    <section className="container home-section"><div className="section-intro"><span className="section-label">06 / Build</span><h2>What will you build?</h2><p>Start with a CLI utility, a small API or a batch processor. Each guide is tied to the released language, not a speculative example.</p></div>
      <div className="application-list">{[["Command-line task manager","Keep and export a list of tasks","/docs/guides/build-a-task-manager"],["HTTP quote API","Respond to an HTTP request with a team-plan quote","/docs/guides/build-a-team-plan-quote-api"],["Concurrent processor","Process a batch of work using tasks and channels","/docs/guides/build-a-concurrent-processor"]].map(([title,desc,href],i)=><a key={href} href={href}><small>0{i+1} · CLI VM</small><h3>{title}</h3><p>{desc}</p><span>Build the project <ControlIcon name="diagonal"/></span></a>)}</div>
    </section>
    <section className="section-wash"><div className="container home-section two-column">
      <div><span className="section-label">07 / OchreBench</span><h2>Did the agent <em>leave a test?</em></h2>
        <p>Both groups solved every task in Pilot 02. The kit asked agents to add regression tests. All ten submissions with the kit included tests that passed.</p>
        <a className="button-outline" href="/benchmarks">Explore all results <ControlIcon name="diagonal"/></a>
      </div>
      <div><span className="section-label">Pilot 02 · Submissions with passing tests</span>
        <PilotScores index={0}/>
        <small>Five tasks, two rounds per group. Later trials saw smaller differences.</small>
      </div>
    </div></section>
    <section className="container home-section two-column"><div><span className="section-label">08 / Packages</span><h2>Build on each other.</h2><p>Discover public packages, install dependencies, and create libraries of your own. Ochre's lockfile records exact resolved versions.</p><div className="inline-links"><a className="button-gold" href="/packages">Browse packages</a><a className="text-link" href="/docs/guides/packages">Publishing guide <ControlIcon name="diagonal"/></a></div></div><div className="pipeline-card"><span>CLI / PROJECT</span><Snippet plain code={"ochre init journal\ncd journal\nochre add slug"}/><span>src/main.och</span><Snippet code={'import "@slug"\nsay(slug.make("Hello, Ochre 8!"))'}/><small>Run locally: <code>ochre run</code>. Registry installation requires a connection on first resolve.</small></div></section>
    <section className="section-wash" id="commands"><div className="container home-section two-column field-lab">
      <div><span className="section-label">09 / Tools</span><h2>What should I <em>run next?</em></h2>
        <p>Pick a task to see the commands for your terminal.</p>
      </div>
      <div>
        <div className="rule-switch" role="group" aria-label="Choose a terminal task">
          {workflows.map(([label],i)=><button key={label} aria-pressed={task===i} onClick={()=>chooseTask(i)}>{label}</button>)}
        </div>
        <div key={task} className="command-answer" aria-live="polite">
          <Snippet plain code={workflows[task][1]}/>
          <p>{workflows[task][2]}</p>
          <a className="text-link" href={workflows[task][3]}>Read the guide <ControlIcon name="diagonal"/></a>
        </div>
      </div>
    </div></section>
    <section className="container home-section status-community"><div><span className="section-label">10 / Status</span><h2>Still taking shape.</h2><p>Ochre is experimental. Syntax and behavior can evolve; the CLI, browser and experimental native compiler do not promise identical coverage. Report surprising behavior and share what you learn.</p><div className="inline-links"><a href="/docs/reference/known-issues">Known issues <ControlIcon name="diagonal"/></a><a href="/docs/specification">Specification <ControlIcon name="diagonal"/></a><a href="/changelog">Changelog <ControlIcon name="diagonal"/></a></div></div><div><span className="section-label">11 / Community</span><h2>Help shape <em>Ochre.</em></h2><p>Try the language, build a small project, challenge the design, improve the docs or contribute to its implementation.</p><div className="inline-links"><a className="button-gold" href="https://github.com/ochre-sh/ochre">Explore GitHub <ControlIcon name="diagonal"/></a><a className="text-link" href="https://github.com/ochre-sh/ochre/issues">Report a bug <ControlIcon name="diagonal"/></a></div></div></section>
  </main>;
}
