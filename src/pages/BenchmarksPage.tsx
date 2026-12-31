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
      <p className="eyebrow">Benchmarks / Measured December 23, 2026</p>
      <h1 className="subpage-title">What did we measure?</h1>
      <p className="subpage-lead">Ochre has a bytecode VM and an experimental native AOT compiler. Here is a reproducible comparison on one deliberately narrow recursive workload.</p>
      <p className="eco-meta">Measured on {benchmarkVersion} · Linux x86-64</p>
    </header>
    <section className="eco-split">
      <h2>How do agents use Ochre?</h2>
      <div><p>We gave coding agents the same tasks with and without the Agent Kit. The trials cover compiler errors, ambiguous requests and changes across files. A passing test checks behavior. It does not tell us whether the agent understood every requirement.</p>
      <a className="text-link" href="https://github.com/ochre-sh/ochre/tree/v0.1.0-alpha.9/benchmarks/trials/pilot-07">Read the trial results ↗</a>
      <p>For local compiler measurements, use <code>ochre bench --json</code>. The timings below measure a Fibonacci program, separately from the agent trials.</p></div>
    </section>
    <section className="eco-split">
      <div><p className="eyebrow">Recursive Fibonacci</p><h2>fib(35)</h2><p>Both targets compute 9,227,465 with the same official benchmark source. Lower elapsed wall-clock time is better. Native compilation time is measured separately from running the executable.</p><p><a href={source}>View exact benchmark source ↗</a></p></div>
      <div>
        <div className="benchmark-chart" aria-hidden="true">
          {benchmarkRows.map(row => <div key={row.target} className="bench-row"><div className="bench-label"><span>{row.target}</span><span>{row.median.toFixed(3)} s</span></div><div className="bench-track"><span style={{width: (100*row.median/benchmarkRows[0].median)+"%"}}/></div></div>)}
        </div>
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
    <aside className="eco-note"><h2>What this does not establish</h2><p>Recursive Fibonacci stresses function calls and integer arithmetic. It is not representative of applications using collections, I/O or concurrency, and does not compare Ochre to another language. AOT is a subset, not a substitute for the full VM. Earlier website figures are replaced here by the pinned rerun rather than mixed into the comparison.</p><a href="/docs/reference/compatibility-matrix">Execution target compatibility →</a></aside>
    <div className="subpage-cta"><div><h2>How Ochre executes code</h2><p>Explore the parser, checker and the different execution targets.</p></div><button className="pill-dark" onClick={() => onNavigate("/about")}>About Ochre →</button></div>
  </article>;
}
