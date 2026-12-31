import { useSmoothRange } from "./useSmoothRange";
import ControlIcon from "./ControlIcon";
import { useEffect, useState } from "react";
import { Snippet } from "../ochreHighlight";
import "./lookout.css";

const prompt = "Build a lookout lamp in Ochre. Turn it on at 18:00 and off at 06:00. Use ochre guide offline. Write tests for 05:00, 06:00, 17:00 and 18:00. Run ochre verify and show me the results.";
const trees = Array.from({length: 92}, (_, i) => {
  const x = i * 7;
  const y = 206 - Math.round(29 * Math.cos(x / 92)) - (i * 37 % 21);
  return <use key={i} href="#pine" transform={`translate(${x} ${y}) scale(${.4 + (i * 13 % 19) / 18})`}/>;
});

function Valley({hour, lit}: {hour:number; lit:boolean}) {
  const night = hour < 6 || hour >= 19;
  const twilight = !night && (hour < 8 || hour >= 17);
  const arc = night ? ((hour+5)%24)/11 : (hour-6)/13;
  return <svg className="valley" viewBox="0 0 632 226" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor={night ? "#101128" : twilight ? "#613849" : "#71b6cc"}/>
        <stop offset=".7" stopColor={night ? "#635986" : twilight ? "#ffad49" : "#ffefbb"}/>
      </linearGradient>
      <radialGradient id="beam"><stop stopColor="#ffdb6a" stopOpacity=".85"/><stop offset="1" stopColor="#ff9c29" stopOpacity="0"/></radialGradient>
      <path id="pine" d="M0 0h2v6h2v6h3l-3 3 5 8H5l7 10H6l8 10h-12v9h-3v-9h-12l8-10h-6l7-10h-4l5-8-3-3h3V6h2Z"/>
    </defs>
    <rect width="632" height="226" fill="url(#sky)"/>
    {Array.from({length:64},(_,i)=><rect key={i} x={i*113%632} y={i*i*17%101} width={1+i%2} height={1+i%2} fill="#fff5ce" opacity={night?.8:twilight?.34:0}/>)}
    <circle cx={60+480*arc} cy={134-92*Math.sin(arc*Math.PI)} r={night?18:34} fill={night?"#e0e9ff":"#fff5ba"}/>
    <g fill="#fff1db" opacity=".38" className="haze">
      <path d="M22 61h49v-5h27v-5h39v6h35v4h28v3H22zm294 24h34v-7h60v4h26v5H316zm182-50h38v-5h31v4h28v4h-97z"/>
    </g>
    <path fill={night?"#494269":"#c77a5d"} d="M0 96l55 22 62-40 19 18 13-6 64 55 70-31 17 5 47-31 55 43 54-23 43 21 91-62 42 16v144H0Z"/>
    <path fill={night?"#292744":"#784250"} d="M0 80l70 40 15-9 84 48 43-19 28 23 40-6 39 22 97-48 20 11 59-20 25 12 75-43 37 3v132H0Z"/>
    <g fill={night?"#191a32":"#452d40"}>{trees}</g>
    <path fill="#161521" d="M0 157l104 35 72 5 84 27 60-13 126-35 34 1 152-43v92H0Z"/>
    <g fill="#161521">
      {[8,34,73,106,530,561,608,630].map((x,i)=><use key={x} href="#pine" transform={`translate(${x} ${[64,113,125,150,124,94,45,82][i]}) scale(${[2.5,1.8,2,1.4,1.4,1.9,2.5,2][i]})`}/>)}
      <path d="M410 126h86v6h-86zm11-26h64v27h-64zm-10 0 41-19 43 19zM451 62h3v23h-3z"/>
      <path d="M431 132l-6 61m50-61 6 61m-50-58 48 43m-4-43-48 43" stroke="#161521" strokeWidth="5"/>
    </g>
    {lit && <circle className="lamp-glow" cx="453" cy="113" r="64" fill="url(#beam)"/>}
    {[426,437,448,459,470].map(x=><rect key={x} x={x} y="104" width="9" height="16" fill={lit?"#fff38a":"#494054"}/>)}
  </svg>;
}

export default function Lookout({open}: {open:(code:string)=>void}) {
  const {position,current,move,settle,range}=useSmoothRange(18,0,23);
  const hour=Math.round(position);
  const [fixed,setFixed] = useState(true);
  const [playing,setPlaying] = useState(false);
  const [copied,setCopied] = useState("");
  useEffect(()=>{
    if (!playing) return;
    const start=performance.now();
    const origin=current.current;
    let frame:number;
    function tick(now:number){
      const elapsed=(now-start)/850;
      if(elapsed>=24){move(Math.round(origin));setPlaying(false);return}
      move(Math.min(23,(origin+elapsed)%24));
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing]);
  const lit = hour < 6 || (fixed ? hour >= 18 : hour > 18);
  const code = `fn lamp(hour: Int) -> Str {
    if hour ${fixed?">=":">"} 18 || hour < 6 {
        return "On"
    }
    return "Off"
}

say(lamp(${hour}))`;
  return <section className="container home-section two-column lookout" id="lookout">
    <div>
      <span className="section-label">01 / The lookout</span>
      <h2>When do the <em>lights come on?</em></h2>
      <p>At six in the evening, the lookout should light up. One missing equals sign leaves the tower dark for an hour.</p>
      <p>Try both rules at 18:00. Drag the clock to check what happens at dawn.</p>
      <div className="rule-switch">
        {[false,true].map(ok=><button key={String(ok)} aria-pressed={fixed===ok} onClick={()=>{setPlaying(false);setFixed(ok);settle(18)}}>{ok?"Corrected":"Original"} <code>{ok?">=":">"}</code></button>)}
      </div>
      <Snippet code={code} focus={fixed?">= 18":"> 18"} error={!fixed}/>
      <button className="text-link" onClick={()=>open(code)}>Open in playground <ControlIcon name="diagonal"/></button>
    </div>
    <div className="observation">
      <div className="clock-line"><span>LOOKOUT / 01</span><button onClick={()=>{if(playing)settle();setPlaying(!playing)}}>{playing?<><ControlIcon name="pause"/> Pause</>:<><ControlIcon name="play"/> Play a day</>}</button></div>
      <Valley hour={position} lit={lit}/>
      <input aria-label="Hour at the lookout" type="range" {...range} aria-valuetext={hour+":00"}
        onPointerDown={()=>{setPlaying(false);range.onPointerDown()}}
        onKeyDown={e=>{setPlaying(false);range.onKeyDown(e)}}/>
      <div className="clock-line"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
      <output>{String(hour).padStart(2,"0")}:00 · Lamp {lit?"on":"off"} <b>{hour===18&&!lit?"Expected on":"Matches schedule"}</b></output>
      <details id="agent-task"><summary>Give this task to your agent</summary>
        <p>{prompt}</p>
        <button className="text-link" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setCopied("Copied!")}catch{setCopied("Select the text above to copy")}}}><ControlIcon name={copied==="Copied!"?"check":"copy"}/> {copied||"Copy prompt"}</button>
        <a className="text-link" href="/docs/learn/alpha-9#delegate-the-task">Agent setup <ControlIcon name="diagonal"/></a>
      </details>
    </div>
  </section>
}
