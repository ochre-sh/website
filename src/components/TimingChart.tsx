import { useState } from "react";

type Timing = { target: string; median: number; samples: string };

export default function TimingChart({rows}: {rows: Timing[]}) {
  const [trial, setTrial] = useState(0);
  const max = Math.max(...rows.flatMap(row => row.samples.split(",").map(Number)));
  return <div className="timings">
    <div className="rule-switch" role="group" aria-label="Benchmark sample">
      {["Median", "Run 1", "Run 2", "Run 3"].map((label, i) =>
        <button key={label} aria-pressed={trial === i} onClick={()=>setTrial(i)}>{label}</button>)}
    </div>
    <div aria-live="polite">
      {rows.map(row=>{
        const value = trial ? Number(row.samples.split(",")[trial-1]) : row.median;
        return <div key={row.target}>
          <div className="clock-line"><span>{row.target}</span><strong>{value.toFixed(3)} s</strong></div>
          <div className="timing-track"><div style={{width: value*100/max+"%"}}/></div>
        </div>;
      })}
    </div>
  </div>;
}
