import ControlIcon from "../components/ControlIcon";
import "./ecosystem.css";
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
      "Optional values use T?, and APIs that model failure return T!E. Use ? to propagate errors, ?? for a fallback, and match to handle every branch exhaustively.",
    code: `fn divide(a: Float, b: Float) -> Float!String {
    if b == 0.0 { return Err("division by zero") }
    return Ok(a / b)
}

fn compute(a: Float, b: Float) -> Float!String {
    let q = divide(a, b)?
    return Ok(q + 1.0)
}

let val = compute(10.0, 0.0) ?? -1.0
say(val)`,
  },
  {
    num: "02",
    title: "Copy-on-write value semantics",
    summary:
      "Use let for deeply immutable bindings and var for writable values. Editing a list or struct leaves earlier snapshots unchanged without lifetime annotations.",
    code: `var nums = [10, 20, 30]
let snapshot = nums

// Editing nums leaves snapshot intact
nums[1] = 99
say(nums)     // [10, 99, 30]
say(snapshot) // [10, 20, 30]`,
  },
  {
    num: "03",
    title: "Colorless parallel concurrency",
    summary:
      "In the CLI VM, spawn runs a task on an OS thread with no async/await coloring. Use a typed channel to exchange messages and join to collect a result.",
    code: `let ch: Channel<Int> = channel()

let worker = spawn {
    send(ch, 42)
    close(ch)
    return "done"
}

let msg = recv(ch) ?? 0
let status = join(worker)
say("{status}: {msg}")`,
  },
  {
    num: "04",
    title: "Approachable alpha.9 ergonomics & Edition 2026 packages",
    summary:
      "Write expression functions, struct defaults, leading-dot method chains with single-parameter callbacks, single-quoted raw strings, and explicit Edition 2026 imports from local modules or packages.ochrelang.org.",
    code: `import "@slug"

struct Member {
    name: String,
    role: String = "Member",
}

let factor = 3
let evens = [1, 2, 3, 4, 5, 6]
    .map(n => n * factor)
    .filter(n => n % 2 == 0)

let raw_json = '{"lang": "Ochre", "slug": "hello-ochre-8"}'
say(slug.make("Hello, Ochre 8!"))`,
  },
  {
    num: "05",
    title: "Integrated CLI tooling",
    summary:
      "Installing Ochre gives you the bytecode VM, Cranelift native AOT compiler, package manager, formatter, named test runner, REPL, and Language Server.",
    code: `ochre init my-app             # Scaffold Edition 2026 project
ochre add slug                # Install verified package from registry
ochre run                     # Type-check and run on the Rust VM
ochre build app.och -o app    # Compile native binary
ochre test                    # Run named test "..." blocks
ochre fmt -w src/main.och     # Format in place
ochre lsp                     # Language Server (IDE)`,
  },
];

export default function FeaturesPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="subpage ecosystem-page">
      <div className="subpage-hero">
        <div className="eyebrow">Features</div>
        <h1 className="subpage-title">
          Tools you and your agent can share.
        </h1>
        <p className="subpage-lead">
          Look up an API with ochre guide, explore a project with ochre map and check a change with ochre verify. The same commands work in your terminal and in an agent’s workspace.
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
          <p>Try the browser-compatible examples in WebAssembly. OS threads, persistent operating-system file I/O, and HTTP serving require the CLI VM. The browser supports temporary in-memory files.</p>
        </div>
        <button className="pill-white" onClick={() => onNavigate("/playground#playground")}>
          Open Playground <ControlIcon name="right"/>
        </button>
      </div>
    </div>
  );
}
