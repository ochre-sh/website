import {useState} from "react";
import measurements from "../measurements.json";
import ControlIcon from "./ControlIcon";
import {OchreCode} from "../ochreHighlight";
import "./evidence.css";

const pilots = [
  ["Keeping tests", "Both groups solved the five tasks twice. The kit explicitly asked for regression tests. Nine CLI-only submissions left no passing test behind."],
  ["Repository changes", "Agents changed Ochrebin and Ochre Stash. All existing suites passed. Three CLI-only submissions missed formatting."],
  ["Repairing bugs", "Every repair included a test that caught the original defect. Formatting accounted for all three verification misses."],
  ["Repair rerun", "Fresh sessions repeated the bugs after string and diagnostic changes. Only one shell call separated the groups. Two CLI-only submissions missed formatting."],
  ["Parcel service", "Agents repaired compiler errors, chose a scanner retry policy and added express shipping. Both groups passed all 74 scenario checks."],
  ["Parcel rerun", "Five of six pairs used the same number of calls. A single express-shipping submission accounted for the entire two-call difference."],
];
const workloads: Record<string,string[]> = {
  calculator:["CLI calculator","Signed arithmetic, bad numbers, unknown operations and missing arguments."],
  "json-import":["JSON import","Unicode, extra fields, missing values and unexpected types."],
  typo:["Field repair","Fix a misspelled field while preserving greetings for different names."],
  refactor:["Pricing refactor","Replace the pricing rule to check that both callers use the shared module."],
  invoice:["Invoice totals","Apply discounts before tax and round half cents up."],
};

export function PilotScores({index}:{index:number}){
  const pair=measurements.trials[index];
  return <>
      {pair.map((arm,i)=><div className="score-line" key={i}>
        <div><span>{i?"CLI + Agent Kit":"CLI only"}</span><strong>{arm.score} / {arm.count}</strong></div>
        <div className="score-ticks" aria-hidden="true">{Array.from({length:arm.count},(_,j)=><i key={j} data-pass={j<arm.score}/>)}</div>
      </div>)}
  </>;
}

export function AgentEvidence(){
  const [index,pick]=useState(0);
  const pair=measurements.trials[index];
  const metric=index===0?"Left runnable tests":"Passed full verification";
  return <section id="agent-results" className="eco-split evidence">
    <div>
      <p className="eyebrow">01 / Coding agents</p>
      <h2>Same tasks, two setups.</h2>
      <p>Both groups solved every assigned task. The biggest difference was what they left for the next developer.</p>
      <p>Choose a pilot to compare the same tasks with and without project instructions.</p>
      <div className="pilot-list" role="group" aria-label="Agent trials">
        {pilots.map(([name],i)=><button key={name} aria-pressed={index===i} onClick={()=>pick(i)}><span>0{i+2}</span>{name}<ControlIcon name="right"/></button>)}
      </div>
    </div>
    <div aria-live="polite">
      <p className="eyebrow">Pilot 0{index+2} / {pair[0].count*2} submissions</p>
      <h2>{metric}</h2>
      <PilotScores index={index}/>
      <p>{pilots[index][1]}</p>
      <table><caption>Both rounds combined</caption>
        <thead><tr><th>Outcome</th><th>CLI only</th><th>With kit</th></tr></thead>
        <tbody><tr><th>Tasks passed</th>{pair.map((a,i)=><td key={i}>{a.count}/{a.count}</td>)}</tr>
          <tr><th>Shell calls</th>{pair.map((a,i)=><td key={i}>{a.calls}</td>)}</tr></tbody>
      </table>
      <a className="text-link" href={`https://github.com/ochre-sh/ochre/tree/${measurements.compiler.revision}/benchmarks/trials/pilot-0${index+2}`}>Inspect this pilot <ControlIcon name="diagonal"/></a>
    </div>
  </section>
}

export function BenchEvidence(){
  const [selected,select]=useState(1);
  const task=measurements.tasks[selected];
  return <>
    <AgentEvidence/>
    <details className="bench-method">
      <summary>How we graded 102 submissions</summary>
      <p>Pilot 01 tested five small tasks twice, from a CLI calculator to an invoice feature. All ten submissions passed. It had no comparison group.</p>
      <p>Pilots 02–07 used 46 paired tasks across two rounds, giving 92 submissions. Fresh GPT-6 sessions had the same task, CLI and offline guide within each pair. One received Agent Kit instructions. Agents could check and edit before submitting. They could see their instructions. The evaluator knew which group they were in.</p>
      <p>Passing the behavior checks and passing project verification are separate outcomes. Pilot 02 measured retained tests instead of full verification. Tasks and compiler revisions varied across pilots. Shell calls can contain several commands. These small trials cannot establish a speed, cost or token advantage.</p>
    </details>
    <section id="workloads" className="eco-split evidence">
      <div><p className="eyebrow">02 / OchreBench · alpha.9</p>
        <h2>Five everyday tasks.</h2>
        <p>Each of seven runs passed all 40 reference checks and rejected all five deliberately broken starters. These are fixed solutions, separate from the agent trials.</p>
        <p>Select a row to see what the grader tested. A suite with more checks launches more processes.</p>
      </div>
      <div>
        <table><caption>Time per task suite · milliseconds</caption>
          <thead><tr><th>Task</th><th>Checks</th><th>Median</th><th>Range</th></tr></thead>
          <tbody>{measurements.tasks.map((t,i)=><tr key={t.name} data-active={i===selected}>
            <th><button aria-pressed={i===selected} onClick={()=>select(i)}>{workloads[t.name][0]}</button></th>
            <td>{t.checks}</td><td>{t.median.toFixed(1)}</td><td>{Math.min(...t.samples).toFixed(1)}–{Math.max(...t.samples).toFixed(1)}</td>
          </tr>)}</tbody>
        </table>
        <div aria-live="polite"><strong>{workloads[task.name][0]}</strong><p>{workloads[task.name][1]}</p>
          <div className="run-bars" aria-label="Seven elapsed times in milliseconds">
            {task.samples.map((v,i)=><div key={i}><span>{v.toFixed(1)}</span><i style={{height:100*v/Math.max(...measurements.tasks.flatMap(t=>t.samples))}}/><small>#{i+1}</small></div>)}
          </div>
        </div>
      </div>
    </section>
    <details className="bench-method"><summary>Reproduce the timing results and download the data</summary>
      <p>Linux x86-64 · Intel Core i5-8350U · release CLI <code>{measurements.compiler.revision.slice(0,8)}</code>. Run this command seven times, saving each report separately.</p>
      <OchreCode code="ochre bench --rounds 1 --timeout 60 --json"/>
      <p>For each reference task, sum the elapsed milliseconds of its VM check and individual test processes. The table shows the median and full range of those seven sums. Startup and output capture count toward each process. System load and caches varied. The separate recursive profile in the reports is excluded.</p>
      <a className="text-link" download href="/ochrebench-runs.json">Download seven reports <ControlIcon name="down"/></a>
    </details>
  </>
}
