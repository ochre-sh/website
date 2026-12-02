interface FeatureBlock {
  num: string;
  title: string;
  summary: string;
  code: string;
}

const FEATURES: FeatureBlock[] = [
  {
    num: "01",
    title: "No null. Explicit error handling.",
    summary:
      "Ochre eliminates null-pointer crashes at the type level. Optional values use T?, fallible operations return T!E, errors propagate cleanly with ?, fallbacks resolve with ??, and match enforces exhaustiveness at compile time.",
    code: `fn divide(a: Float, b: Float) -> Float!Str {
    if b == 0.0 { return Err("division by zero") }
    return Ok(a / b)
}

fn compute(a: Float, b: Float) -> Float!Str {
    let q = divide(a, b)?
    return Ok(q + 1.0)
}

let val = compute(10.0, 0.0) ?? -1.0`,
  },
  {
    num: "02",
    title: "Safe memory without lifetime friction",
    summary:
      "Bindings are immutable by default (let) and explicitly mutable with var. Collections and structs use thread-safe Copy-on-Write value semantics — you get local reasoning and zero GC pause spikes without fighting a borrow checker.",
    code: `var nums = [10, 20, 30]
let snapshot = nums

// Mutating nums never corrupts snapshot
nums[1] = 99
println(nums)     // [10, 99, 30]
println(snapshot) // [10, 20, 30]`,
  },
  {
    num: "03",
    title: "Colorless parallel concurrency",
    summary:
      "No async/await function coloring and no split sync/async ecosystems. Write normal synchronous-looking code — spawn runs tasks in parallel on real OS threads and typed channels pass messages safely.",
    code: `let ch = channel()

let worker = spawn {
    send(ch, 42)
    return "done"
}

let msg = recv(ch) ?? 0
let status = join(worker)`,
  },
  {
    num: "04",
    title: "Modern ergonomics: impl, closures & raw strings",
    summary:
      "Organize code across files with import, attach behavior to structs with impl, transform collections with TypeScript-style closures (x: Int) => x * 2, and write JSON or regexes cleanly in single-quoted raw strings.",
    code: `import "./math_lib.och"

let factor = 3
let nums = [1, 2, 3, 4, 5, 6]
let evens = filter(
    map(nums, (n: Int) => n * factor),
    (n: Int) => n % 2 == 0,
)
let raw_json = '{"lang": "Ochre", "fast": true}'`,
  },
  {
    num: "05",
    title: "One single Rust binary for everything",
    summary:
      "Skip configuring bundlers, linters, formatters, and test runners. Installing Ochre gives you the interpreter, Cranelift native AOT compiler, formatter, test runner, project scaffolder, REPL, and Language Server.",
    code: `ochre app.och                 # Run on fast Rust VM
ochre build app.och -o app    # Compile native binary
ochre test                    # Run fn test_*() suites
ochre fmt -w app.och          # Format in place
ochre check app.och           # Type-check only
ochre lsp                     # Language Server (IDE)`,
  },
];

export default function FeaturesPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="subpage">
      <div className="subpage-hero">
        <div className="eyebrow">Features</div>
        <h1 className="subpage-title">
          Built to remove everyday language friction.
        </h1>
        <p className="subpage-lead">
          Every feature in Ochre is chosen to maximize clarity, safety, and
          execution speed — with zero configuration boilerplate.
        </p>
      </div>

      <div className="feature-showcase-list">
        {FEATURES.map((f) => (
          <article key={f.num} className="feature-showcase-row">
            <div className="feature-showcase-text">
              <div className="feature-num">{f.num}</div>
              <h2>{f.title}</h2>
              <p>{f.summary}</p>
            </div>
            <pre className="feature-code-box">
              <code>{f.code}</code>
            </pre>
          </article>
        ))}
      </div>

      <div className="subpage-cta">
        <div>
          <h3>Try these features live right now</h3>
          <p>Ochre compiles to 164 KB of WebAssembly and runs directly in your browser.</p>
        </div>
        <button className="pill-white" onClick={() => onNavigate("/")}>
          Open Playground →
        </button>
      </div>
    </div>
  );
}
