import { OchreCode } from "../ochreHighlight";

interface FeatureBlock {
  num: string;
  title: string;
  summary: string;
  code: string;
}

const FEATURES: FeatureBlock[] = [
  {
    num: "01",
    title: "Model absence and errors explicitly.",
    summary:
      "Optional values use T?, and APIs that model failure can return T!E. Use ? to propagate those values, ?? for a fallback, and match to handle alternatives. Some operations still report runtime errors.",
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
    title: "Copy-on-write value semantics",
    summary:
      "Use let for immutable bindings and var for writable values. In this example, editing a list leaves its earlier snapshot unchanged. See the compatibility matrix for where this works.",
    code: `var nums = [10, 20, 30]
let snapshot = nums

// This index assignment changes nums, not snapshot
nums[1] = 99
println(nums)     // [10, 99, 30]
println(snapshot) // [10, 20, 30]`,
  },
  {
    num: "03",
    title: "Colorless parallel concurrency",
    summary:
      "In the native CLI’s VM, spawn runs a task on an OS thread. Use a channel to exchange messages and join to collect a result. Give channels an explicit type at creation; alpha.4 has a known aliasing limitation.",
    code: `let ch: Channel<Int> = channel()

let worker = spawn {
    send(ch, 42)
    close(ch)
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
          Ochre is an alpha language. These examples show what works today; the documentation lists runtime support and known issues.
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
            <OchreCode code={f.code} />
          </article>
        ))}
      </div>

      <div className="subpage-cta">
        <div>
          <h3>Try these features live right now</h3>
          <p>Try the browser-compatible examples in WebAssembly. OS threads, file I/O, and HTTP serving require the native CLI.</p>
        </div>
        <button className="pill-white" onClick={() => onNavigate("/playground#playground")}>
          Open Playground →
        </button>
      </div>
    </div>
  );
}
