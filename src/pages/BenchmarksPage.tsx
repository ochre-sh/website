import { BenchEvidence } from "../components/BenchEvidence";
import ControlIcon from "../components/ControlIcon";
import TimingChart from "../components/TimingChart";
import { OchreCode } from "../ochreHighlight";
import "./ecosystem.css";

const benchmarkVersion = "v0.1.0-alpha.8";
const source = "https://github.com/ochre-sh/ochre/blob/" + benchmarkVersion + "/examples/bench_fib.och";
export const benchmarkRows = [
  { target: "Bytecode VM", median: 11.289, range: "10.462–12.899", samples: "10.462, 12.899, 11.289" },
  { target: "Native AOT", median: 0.066, range: "0.060–0.069", samples: "0.066, 0.060, 0.069" },
  { target: "Build + link", median: 0.212, range: "0.119–0.303", samples: "0.303, 0.212, 0.119" },
];

export default function BenchmarksPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return <article className="subpage ecosystem-page">
    <header className="subpage-hero">
      <p className="eyebrow">OchreBench / Results</p>
      <h1 className="subpage-title">What changed with the Agent Kit?</h1>
      <p className="subpage-lead">Across seven pilots, we graded 102 submissions. In Pilot 02, 10 of 10 submissions with the kit included passing tests, compared with 1 of 10 without it. In the last two pilots, both groups passed full verification.</p>
      <p className="eco-meta"><a href="#agent-results">Agent trials</a> · <a href="#workloads">Practical workloads</a> · <a href="#runtime">VM and native</a></p>
    </header>
    <BenchEvidence/>
    <section id="runtime" className="eco-split evidence">
      <div><p className="eyebrow">03 / Runtime · alpha.8 · December 23, 2026</p><h2>fib(35)</h2><p>Both targets compute 9,227,465 with the same official benchmark source. Lower elapsed wall-clock time is better. Native compilation time is measured separately from running the executable.</p><p><a href={source}>View exact benchmark source <ControlIcon name="diagonal"/></a></p></div>
      <div>
        <TimingChart rows={benchmarkRows}/>
        <table><caption>Wall-clock seconds · 3 runs per target</caption><thead><tr><th scope="col">Target</th><th scope="col">Median (s)</th><th scope="col">Range (s)</th></tr></thead><tbody>{benchmarkRows.map(row => <tr key={row.target}><th scope="row">{row.target}</th><td>{row.median.toFixed(3)}</td><td>{row.range}</td></tr>)}</tbody></table>
      </div>
    </section>
    <section className="eco-split">
      <div><p className="eyebrow">Reproduce</p><h2>The exact commands.</h2><p>Download the <a href={source}>tagged benchmark</a> as <code>bench_fib.och</code>, then use the pinned release. Run each command three times, using each process’s elapsed time.</p></div>
      <div className="eco-code-stack"><OchreCode code={`ochre --version
time ochre build bench_fib.och -o fib
time ./fib
time ochre run bench_fib.och`}/><p>Expected program output:</p><OchreCode code={`Computing fib(35)...
9227465`}/></div>
    </section>
    <section className="eco-split">
      <div><p className="eyebrow">Methodology</p><h2>Where these numbers come from.</h2></div>
      <div>
        <p>Checksum-verified official {benchmarkVersion} Linux binary (revision <code>fcfb3d71</code>), Debian container, kernel 6.18.64, reported Intel Xeon Platinum 8573C CPU, CC 14.2.0. The commands use default compiler settings; no custom optimization flags.</p>
        <p>Elapsed wall time measured by Python’s monotonic clock around each subprocess, including process startup. Three sequential trials included other activity in the shared environment; hardware scheduling, warm caches and load were not controlled. All processes exited successfully.</p>
        <table><caption>All raw samples (seconds, rounded)</caption><thead><tr><th scope="col">Target</th><th scope="col">Trials 1, 2, 3</th></tr></thead><tbody>{benchmarkRows.map(row=><tr key={row.target}><th scope="row">{row.target}</th><td>{row.samples}</td></tr>)}</tbody></table>
      </div>
    </section>
    <aside className="eco-note"><h2>What this does not establish</h2><p>Recursive Fibonacci stresses function calls and integer arithmetic. It is not representative of applications using collections, I/O or concurrency, and does not compare Ochre to another language. AOT is a subset, not a substitute for the full VM. Earlier website figures are replaced here by the pinned rerun rather than mixed into the comparison.</p><a href="/docs/reference/compatibility-matrix">Execution target compatibility <ControlIcon name="right"/></a></aside>
    <div className="subpage-cta"><div><h2>How Ochre executes code</h2><p>Explore the parser, checker and the different execution targets.</p></div><button className="pill-dark" onClick={() => onNavigate("/about")}>About Ochre <ControlIcon name="right"/></button></div>
  </article>;
}
