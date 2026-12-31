import { useEffect, useState } from "react";
import { Snippet } from "../ochreHighlight";
import { useOchreRun } from "../useOchreRun";
import ControlIcon from "./ControlIcon";
import "./field-lab.css";

const adapters = [
  ["Default", "agents", "AGENTS.md"],
  ["Codex", "codex", ".agents/skills/ochre/SKILL.md"],
  ["Claude Code", "claude", ".claude/skills/ochre/SKILL.md"],
  ["Cursor", "cursor", ".cursor/rules/ochre.mdc"],
  ["Copilot", "copilot", ".github/instructions/ochre.instructions.md"],
  ["OpenCode", "opencode", ".opencode/skills/ochre/SKILL.md"],
];

const featured = [
  {index:1, brand:"OpenAI Codex", logo:"openai"},
  {index:2, brand:"Anthropic Claude Code", logo:"anthropic"},
  {index:3, brand:"Cursor", logo:"cursor"},
  {index:4, brand:"GitHub Copilot", logo:"githubcopilot"},
  {index:5, brand:"OpenCode", logo:"opencode"},
];

type Selection = { adapter:number; select:(index:number)=>void };

export function AgentLinks({select}:Pick<Selection,"select">) {
  return <nav aria-label="Agent setup" className="agent-links">
    <span>Works with</span>
    {featured.map(({index,brand,logo})=><a key={logo} aria-label={brand} href="#agent-kit" onClick={()=>select(index)}>
      <i className={logo} aria-hidden="true"/>
    </a>)}
  </nav>;
}

function AgentKit({adapter,select}:Selection) {
  const [stage,setStage] = useState(0);
  const [playing,play] = useState(false);
  const [name,id,path] = adapters[adapter];
  const command = "ochre agent init"+(adapter ? " --adapter "+id : "");
  const steps = [
    ["Preview",command,"See which file Ochre would add to a new project."],
    ["Write",command+" --write","After you review the preview, write the instructions into the project."],
    ["Verify","ochre verify","After your agent edits the code, check the project and read any skipped checks."],
  ];
  useEffect(()=>{
    if (!playing) return;
    const timer=setTimeout(()=>{
      if(stage===2) play(false);
      else setStage(stage+1);
    },1800);
    return ()=>clearTimeout(timer);
  },[stage,playing]);
  return <section className="home-section container two-column field-lab" id="agent-kit">
    <div><span className="section-label">02 / Agent Kit</span>
      <h2>Give your agent <em>the field guide.</em></h2>
      <p>Pick your coding agent. Ochre puts project instructions where that tool looks for them. They explain how to find an API, inspect code and check a change.</p>
      <div className="agent-choices" role="group" aria-label="Featured coding agents">
        {featured.map(({index,brand,logo})=><button key={logo} aria-label={brand} aria-pressed={adapter===index} onClick={()=>select(index)}>
          <i className={logo} aria-hidden="true"/>
        </button>)}
      </div>
      <label>All instruction formats
        <select value={adapter} onChange={e=>{select(Number(e.target.value));setStage(0);play(false)}}>
          {adapters.map(([label],i)=><option key={label} value={i}>{label}</option>)}
        </select>
      </label>
      <a className="text-link" href="/docs/learn/alpha-9">Follow the guide <ControlIcon name="diagonal"/></a>
    </div>
    <div>
      <div className="clock-line"><span>Example project · {name}</span>
        <button onClick={()=>{if(!playing&&stage===2)setStage(0);play(!playing)}}>
          <ControlIcon name={playing?"pause":stage===2?"replay":"play"}/> {playing?"Pause":stage===2?"Replay":"Play steps"}
        </button>
      </div>
      <div className="kit-map" key={id}>
        <div className="kit-tree"><b>lookout/</b><span>ochre.toml</span><span>src/main.och</span>
          <strong className={stage===0?"proposed":""}>{path}</strong></div>
        <div className="kit-route" key={stage}>
          <svg viewBox="0 0 120 60" aria-hidden="true" preserveAspectRatio="none">
            <path d="M0 54 C65 54 55 6 120 6" fill="none" stroke="currentColor" strokeDasharray="4 4"/>
            <circle cx="0" cy="54" r="4" fill="currentColor"/>
          </svg>
          <span><ControlIcon name={stage===2?"check":"right"}/> {["Proposed file","Instructions added","Project checks"][stage]}</span>
        </div>
      </div>
      <div className="rule-switch">{steps.map(([label],i)=><button key={label} aria-pressed={stage===i} onClick={()=>{play(false);setStage(i)}}>{i+1}. {label}</button>)}</div>
      <Snippet plain code={steps[stage][1]}/>
      <p aria-live="polite">{steps[stage][2]}</p><small>Simulation only. No files are written here.</small>
    </div>
  </section>;
}

const cases = [
  ["Field", 'struct User { name: Str }\nlet user = User { name: "Ama" }\n', 'say(user.nme)', 'say(user.name)', 'A field name is one letter short.'],
  ["Type", 'fn double(n: Int) => n * 2\n', 'say(double("21"))', 'say(double(21))', 'The function expects a number. Quotation marks turn it into text.'],
  ["Return", '', 'fn answer() -> Void => 42\nsay(answer())', 'fn answer() -> Int => 42\nsay(answer())', 'In alpha.9 a function that returns a number cannot declare a Void result.'],
];
function Diagnostics({open}:{open:(code:string)=>void}) {
  const [index,choose]=useState(0);
  const [fixed,fix]=useState(false);
  const {run,result,running,notice,clear,stop}=useOchreRun();
  const [,prefix,broken,correct,explanation]=cases[index];
  const code=prefix+(fixed?correct:broken);
  function apply(next:boolean){fix(next);run(prefix+(next?correct:broken))}
  return <section className="home-section container two-column field-lab" id="diagnostics">
    <div>
      <span className="section-label">03 / Live compiler</span>
      <h2>Catch it <em>before it runs.</em></h2>
      <p>Check the underlined code. Apply the fix to see which stage the program reaches next.</p>
      <div className="rule-switch">{cases.map(([label],i)=><button key={label} aria-pressed={index===i} onClick={()=>{clear();fix(false);choose(i)}}>{label}</button>)}</div>
      <p>{explanation}</p>
      <button className="text-link" onClick={()=>open(code)}>Edit in playground <ControlIcon name="diagonal"/></button>
    </div>
    <div>
      <div className="clock-line"><span>main.och</span><button onClick={()=>{clear();fix(false)}}><ControlIcon name="replay"/> Reset</button></div>
      <Snippet code={code} error={!fixed} focus={fixed ? ["user.name", "21", "Int"][index] : ["user.nme", '"21"', "Void"][index]}/>
      <div className="lab-actions">
        <button className="button-gold" onClick={()=>running?stop():run(code)}><ControlIcon name={running?"stop":"play"}/> {running?"Stop":fixed?"Run again":"Check code"}</button>
        <button className="button-outline" disabled={running} onClick={()=>apply(!fixed)}><ControlIcon name={fixed?"replay":"right"}/> {fixed?"Restore error":"Fix and run"}</button>
      </div>
      <div className="compiler-rail" key={result?.runId??"idle"}>
        {["Parse","Type check","Execute"].map((label,i)=><span key={label} className={result?.ok||result&&i===0?"passed":result&&i===1?"failed":""}>{label}</span>)}
      </div>
      <div className="compiler-output" role="status">{running?"Checking…":notice||result?.error||result?.output||"Ready to check main.och"}</div>
    </div>
  </section>;
}

export default function FieldLab({open,adapter,select}:Selection & {open:(code:string)=>void}) {
  return <><div className="section-wash"><AgentKit key={adapter} adapter={adapter} select={select}/></div><Diagnostics open={open}/></>;
}
