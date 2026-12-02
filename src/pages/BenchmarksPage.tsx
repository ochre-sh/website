import { OchreCode } from "../ochreHighlight";

export default function BenchmarksPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="subpage">
      <div className="subpage-hero">
        <div className="eyebrow">Benchmarks</div>
        <h1 className="subpage-title">
          Instant scripting. Native machine-code speed.
        </h1>
        <p className="subpage-lead">
          Ochre pairs a fast Rust bytecode VM for instant iteration and REPL use
          with a pure-Rust Cranelift AOT compiler for standalone native binaries.
        </p>
      </div>

      <div className="metrics-strip">
        <div className="metric-box">
          <div className="metric-val">166x</div>
          <div className="metric-label">Cranelift AOT speedup on fib(35)</div>
        </div>
        <div className="metric-box">
          <div className="metric-val">0.37s</div>
          <div className="metric-label">Native fib(35) execution time</div>
        </div>
        <div className="metric-box">
          <div className="metric-val">1.32s</div>
          <div className="metric-label">Cranelift compile + link time</div>
        </div>
        <div className="metric-box">
          <div className="metric-val">164 KB</div>
          <div className="metric-label">Full browser WASM runtime (gzip)</div>
        </div>
      </div>

      <div className="bench-panel">
        <div className="eyebrow">Recursive Stress Test</div>
        <h2 className="section-title" style={{ marginBottom: 6 }}>
          fib(35) = 9,227,465 (~30M recursive calls)
        </h2>
        <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
          Measured locally on Linux x86_64 using <code>examples/bench_fib.och</code>.
        </p>

        <div className="bench-row">
          <div className="bench-label">
            <span>
              Ochre Bytecode VM (<code>ochre examples/bench_fib.och</code>)
            </span>
            <span>61.62s (1x)</span>
          </div>
          <div className="bench-track">
            <div className="bench-fill-vm" />
          </div>
        </div>

        <div className="bench-row">
          <div className="bench-label">
            <span>
              <strong>Ochre Native AOT</strong> (
              <code>ochre build examples/bench_fib.och -o fib &amp;&amp; ./fib</code>)
            </span>
            <strong style={{ color: "var(--ochre-bright)" }}>
              0.37s (~166x faster)
            </strong>
          </div>
          <div className="bench-track">
            <div className="bench-fill-aot" />
          </div>
        </div>
      </div>

      <div className="bench-repro">
        <h3>Reproduce locally</h3>
        <OchreCode
          code={`# 1. Run on the Ochre Bytecode VM
time ochre examples/bench_fib.och

# 2. Compile to a standalone native binary via Cranelift & run
ochre build examples/bench_fib.och -o /tmp/fib
time /tmp/fib

# 3. Run the built-in test suite (3 tests in ~1.2ms)
ochre test examples/json_and_tests.och`}
        />
      </div>

      <div className="subpage-cta">
        <div>
          <h3>Want to know how the compiler works?</h3>
          <p>Read the 8-crate Rust architecture and roadmap on the About page.</p>
        </div>
        <button className="pill-dark" onClick={() => onNavigate("/about")}>
          Read About Ochre →
        </button>
      </div>
    </div>
  );
}
