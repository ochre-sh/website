import { useSmoothRange } from "./useSmoothRange";
import { useEffect } from "react";
import { Snippet } from "../ochreHighlight";
import { useOchreRun } from "../useOchreRun";
import ControlIcon from "./ControlIcon";
import "./trail.css";

const saved = [3, 6, 4, 7, 5];
const points = (route:number[]) => route.map((n,i)=>[48+i*126,230-n*22].join(",")).join(" ");

// Fixed contour lines keep the terrain still while the visitor edits a route.
const contours = [[74,54],[428,252],[580,36]].map(([x,y],k)=>
  <g key={k} transform={`translate(${x} ${y}) rotate(${-24+k*32})`}>
    {Array.from({length:22},(_,i)=>{
      const r=12+i*11;
      const line=Array.from({length:101},(_,j)=>{
        const t=j*Math.PI/50;
        const radius=r*(1+.11*Math.sin(3*t+k)+.06*Math.cos(5*t+i*.08)+.025*Math.cos(9*t));
        return [radius*1.3*Math.cos(t),radius*.78*Math.sin(t)].map(n=>n.toFixed(1)).join(",");
      });
      return <polygon key={i} points={line.join(" ")} strokeOpacity={i%5===0?.38:.18}/>;
    })}
  </g>
);

export default function Trail({open}:{open:(code:string)=>void}) {
  const {position,settle,range}=useSmoothRange(8,1,9);
  const height=Math.round(position);
  const {run,result,running,clear,notice}=useOchreRun();
  const trail=[...saved];
  trail[2]=height;
  const drawing=[...trail];
  drawing[2]=position;
  const code=`var trail = [${saved.join(", ")}]
let saved = trail

trail[2] = ${height}

say(saved)
say(trail)`;
  useEffect(()=>clear(),[height,clear]);
  return <section id="trail" className="container home-section two-column field-lab">
    <div>
      <span className="section-label">04 / Copy on write</span>
      <h2>Move the trail.<em>Keep the original.</em></h2>
      <p>Drag the gold waypoint up or down. The dotted path is the route you saved. Only the working copy moves.</p>
      <Snippet code={code} focus={`trail[2] = ${height}`}/>
      <div className="lab-actions">
        <button className="button-gold" disabled={running} onClick={()=>run(code)}><ControlIcon name="play"/> {running?"Running…":"Run code"}</button>
        <button className="text-link" onClick={()=>open(code)}>Edit in playground <ControlIcon name="diagonal"/></button>
      </div>
      <div className="trail-result" role="status">{notice||result?.error||result?.output}</div>
    </div>
    <div>
      <div className="clock-line"><span>ROUTE / 05 POINTS</span><button onClick={()=>settle(saved[2])}><ControlIcon name="replay"/> Reset</button></div>
      <div className="trail-map">
        <svg viewBox="0 0 600 250" fill="none" aria-hidden="true">
          <g stroke="currentColor">{contours}</g>
          <path stroke="currentColor" strokeOpacity=".3" strokeDasharray="2 6" d="M300 10V240M48 0V250M174 0V250M426 0V250M552 0V250"/>
          <polyline points={points(saved)} stroke="var(--text)" strokeWidth="2" strokeDasharray="5 6"/>
          <polyline points={points(drawing)} stroke="var(--ochre-bright)" strokeWidth="3" strokeLinejoin="round"/>
          {saved.map((n,i)=><circle key={i} cx={48+i*126} cy={230-22*n} r="6" fill="var(--bg)" stroke={i===2?"var(--text)":"var(--ochre-bright)"} strokeWidth="3"/>)}
          <g transform="translate(565 20)" fill="var(--text)"><path d="M0 0l-6 18 6-4 6 4Z"/><text x="-4" y="32" fontSize="12">N</text></g>
        </svg>
        <input type="range" {...range} aria-label="Third waypoint height" aria-valuetext={String(height)}/>
      </div>
      {[saved,trail].map((values,i)=><div className="trail-row" key={i}>
        <span>{i?"trail":"saved"}</span>
        {values.map((v,j)=><b key={j} data-changed={i===1&&j===2&&v!==saved[j]}>{v}</b>)}
      </div>)}
      <p>{height===saved[2]?"Both paths coincide. Move the center point to separate them.":<>The third value in <code>trail</code> is now {height}. In <code>saved</code> it’s still 4.</>}</p>
      <a className="text-link" href="/docs/learn/copy-on-write">How copying works <ControlIcon name="diagonal"/></a>
    </div>
  </section>;
}
