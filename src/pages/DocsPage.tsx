import { useState } from "react";
import { OchreCode } from "../ochreHighlight";

interface DocSection {
  id: string;
  title: string;
  eyebrow: string;
  lead: string;
  blocks: Array<{
    heading: string;
    body: string;
    code?: string;
    runnable?: boolean;
  }>;
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    eyebrow: "01 · Guide",
    lead: "Install Ochre in seconds and run your first program on the fast Rust VM or compile it to a standalone native binary.",
    blocks: [
      {
        heading: "Install Ochre",
        body: "Use the one-line installer for your OS, or build directly from source with Cargo.",
        code: `# Linux & macOS
curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/main/install.sh | sh

# Windows (PowerShell)
irm https://raw.githubusercontent.com/ochre-sh/ochre/main/install.ps1 | iex

# From source (requires Rust)
cargo install --git https://github.com/ochre-sh/ochre ochre-cli`,
      },
      {
        heading: "Your first program",
        body: "Create a file named hello.och with a main() function. Semicolons are optional — newlines end statements cleanly.",
        code: `fn main() {
    let name = "Ochre"
    println("Hello from {name}!")
}`,
        runnable: true,
      },
      {
        heading: "Reading user input & CLI arguments",
        body: "Use input(prompt) to read a line from the terminal (combine with int() or float() for numbers), and args() to inspect command-line arguments.",
        code: `fn main() {
    let name = input("What is your name? ")
    let age = int(input("How old are you? "))

    println("Hello, {name}!")
    println("In 10 years you will be {age + 10}.")

    let cli_args = args()
    println("CLI args: {cli_args}")
}`,
      },
      {
        heading: "Run, check, or scaffold a project",
        body: "Pass any .och file directly to ochre, or initialize a new project with ochre.toml and src/main.och.",
        code: `ochre hello.och          # Run immediately on the VM
ochre check hello.och    # Syntax & type-check without running
ochre init my-app        # Create ochre.toml + src/main.och
ochre repl               # Start the interactive REPL`,
      },
    ],
  },
  {
    id: "variables-types",
    title: "Variables & Types",
    eyebrow: "02 · Fundamentals",
    lead: "Ochre is statically typed with local type inference. Variables are immutable by default so accidental mutations are caught at compile time.",
    blocks: [
      {
        heading: "let (immutable) vs var (mutable)",
        body: "Use let for values that never change, and var when you explicitly need reassignment. Reassigning a let binding is a compile-time error.",
        code: `fn main() {
    let count = 10        // inferred as Int (immutable)
    let pi: Float = 3.14  // explicit type annotation
    let active = true     // Bool

    var score = 0         // mutable binding
    score += 25
    println("count={count}, pi={pi}, active={active}, score={score}")
}`,
        runnable: true,
      },
      {
        heading: "Strings: interpolation & raw strings",
        body: "Double-quoted strings support {expr} interpolation. Single-quoted strings are raw — zero escaping and zero interpolation, ideal for JSON, SQL, and regexes.",
        code: `fn main() {
    let user = "Ada"
    let age = 28
    println("Hi {user}, next year you will be {age + 1}.")

    let raw_json = '{"user": "Ada", "active": true}'
    println(raw_json)
}`,
        runnable: true,
      },
    ],
  },
  {
    id: "collections",
    title: "Collections & Copy-on-Write",
    eyebrow: "03 · Memory Model",
    lead: "Lists and Maps use thread-safe Copy-on-Write value semantics — you get local reasoning without a borrow checker or GC pause spikes.",
    blocks: [
      {
        heading: "Lists and Copy-on-Write safety",
        body: "Assigning a list shares memory cheaply until you mutate one of them. Mutating nums automatically clones only when shared, so snapshot stays untouched.",
        code: `fn main() {
    var nums = [10, 20, 30]
    let snapshot = nums

    nums[1] = 99
    let grown = push(nums, 40)

    println("nums     = {nums}")
    println("snapshot = {snapshot}")
    println("grown    = {grown}")
}`,
        runnable: true,
      },
      {
        heading: "Maps (#{ ... })",
        body: "Map literals use #{ key: value }. Indexing a map safely returns an Option (V?) so missing keys never crash at runtime.",
        code: `fn main() {
    let ports = #{"dev": 3000, "prod": 8080}
    let dev = ports["dev"] ?? 8000
    let staging = ports["staging"] ?? 8000

    println("dev={dev}, staging={staging}")
    println("keys={keys(ports)}")
}`,
        runnable: true,
      },
    ],
  },
  {
    id: "control-flow",
    title: "Control Flow",
    eyebrow: "04 · Flow",
    lead: "Curly-brace control flow with expression-oriented if/else, while loops, and for loops over ranges or lists.",
    blocks: [
      {
        heading: "if / else expressions",
        body: "if/else can be used as a statement or as an expression that evaluates to a value.",
        code: `fn classify(n: Int) -> Str {
    return if n > 0 {
        "positive"
    } else if n < 0 {
        "negative"
    } else {
        "zero"
    }
}

fn main() {
    println(classify(7))
    println(classify(-2))
    println(classify(0))
}`,
        runnable: true,
      },
      {
        heading: "for ranges, lists, and while loops",
        body: "Use start..end for half-open integer ranges, or iterate directly over any List<T>.",
        code: `fn main() {
    var sum = 0
    for i in 1..6 {
        sum += i
    }
    println("1..6 sum = {sum}")

    let langs = ["Ochre", "Rust", "Go"]
    for lang in langs {
        println("- {lang}")
    }
}`,
        runnable: true,
      },
    ],
  },
  {
    id: "functions-closures",
    title: "Functions, Closures & Modules",
    eyebrow: "05 · Composition",
    lead: "First-class functions, TypeScript-style arrow closures with variable capture, higher-order collection helpers, and multi-file imports.",
    blocks: [
      {
        heading: "TypeScript-style closures & HOFs",
        body: "Closures use (params) => expr or (params) => { ... } and automatically capture outer variables by value. Pair them with map, filter, and reduce.",
        code: `fn main() {
    let factor = 3
    let nums = [1, 2, 3, 4, 5, 6]

    let scaled = map(nums, (n: Int) => n * factor)
    let evens = filter(scaled, (n: Int) => n % 2 == 0)
    let total = reduce(evens, 0, (acc: Int, n: Int) => acc + n)

    println("scaled = {scaled}")
    println("evens  = {evens}")
    println("total  = {total}")
}`,
        runnable: true,
      },
      {
        heading: "Multi-file imports",
        body: "Split your code across files using relative import statements. Ochre resolves imports recursively and guards against circular imports.",
        code: `// math_lib.och
fn square(x: Int) -> Int {
    return x * x
}

// main.och
import "./math_lib.och"

fn main() {
    println(square(9)) // 81
}`,
      },
    ],
  },
  {
    id: "structs-enums",
    title: "Structs, Enums & Match",
    eyebrow: "06 · Data Modeling",
    lead: "Model your domain cleanly with structs, impl methods, tagged enums with data payloads, and compiler-checked exhaustive match.",
    blocks: [
      {
        heading: "Structs, impl methods & exhaustive match",
        body: "Attach methods to structs with impl. Every match on an enum, Option, or Result must handle all variants (or include a _ wildcard) — missing cases are caught before your code runs.",
        code: `struct User {
    name: Str,
    age: Int,
}

enum Role {
    Admin,
    Member(Int),
    Guest,
}

impl User {
    fn greet(self, role: Role) -> Str {
        let badge = match role {
            Role.Admin => "admin",
            Role.Member(lvl) => "member(lv.{lvl})",
            Role.Guest => "guest",
        }
        return "Hello, {self.name} [{badge}]!"
    }
}

fn main() {
    let ada = User { name: "Ada", age: 28 }
    println(ada.greet(Role.Member(3)))
    println(ada.greet(Role.Admin))
}`,
        runnable: true,
      },
    ],
  },
  {
    id: "error-handling",
    title: "Error Handling (T? & T!E)",
    eyebrow: "07 · Safety",
    lead: "Ochre has no null and no hidden exceptions. Optionality and failure are explicit in the type system, with concise ? and ?? operators.",
    blocks: [
      {
        heading: "Result (T!E), ? propagation, and ?? coalescing",
        body: "Return Ok(val) or Err(err) from functions returning T!E. Use ? to propagate errors upward cleanly, or ?? to unwrap with a default value.",
        code: `fn divide(a: Float, b: Float) -> Float!Str {
    if b == 0.0 {
        return Err("division by zero")
    }
    return Ok(a / b)
}

fn ratio_plus_one(a: Float, b: Float) -> Float!Str {
    let q = divide(a, b)?
    return Ok(q + 1.0)
}

fn main() {
    println(ratio_plus_one(10.0, 2.0) ?? 0.0)
    println(ratio_plus_one(10.0, 0.0) ?? -1.0)

    let msg = match ratio_plus_one(10.0, 0.0) {
        Ok(v) => "value: {v}",
        Err(e) => "caught: {e}",
    }
    println(msg)
}`,
        runnable: true,
      },
    ],
  },
  {
    id: "concurrency-backend",
    title: "Concurrency & Backend",
    eyebrow: "08 · Systems & Web",
    lead: "Run real parallel tasks without async/await coloring, parse/encode JSON natively, and serve concurrent HTTP/1.1 APIs out of the box.",
    blocks: [
      {
        heading: "Colorless spawn, join & typed channels",
        body: "spawn { ... } runs on a real OS thread and returns a Task handle. Pass values safely between threads with channel(), send(), recv(), and close(). (Requires native CLI.)",
        code: `fn main() {
    let ch = channel()

    let worker = spawn {
        sleep(20)
        send(ch, 42)
        close(ch)
        return "done"
    }

    let value = recv(ch) ?? 0
    let status = join(worker)
    println("got {value}, worker={status}")
}`,
      },
      {
        heading: "Concurrent HTTP/1.1 JSON server",
        body: "http_serve(port, handler) listens on localhost and runs your handler concurrently for every incoming request.",
        code: `fn handle(req: Map<Str, Str>) -> Map<Str, Str> {
    let path = req["path"] ?? "/"
    if path == "/health" {
        return #{
            "content_type": "application/json",
            "body": json_stringify(#{"status": "ok", "lang": "Ochre"}),
        }
    }
    return #{
        "content_type": "application/json",
        "body": json_stringify(#{"error": "not found", "path": path}),
    }
}

fn main() {
    println("Listening on http://127.0.0.1:8080")
    http_serve(8080, handle)
}`,
      },
    ],
  },
  {
    id: "cli-tooling",
    title: "CLI, Testing & Native Builds",
    eyebrow: "09 · Toolchain",
    lead: "Everything ships in one Rust binary: runner, Cranelift native AOT compiler, test runner, formatter, REPL, and Language Server.",
    blocks: [
      {
        heading: "Built-in test runner (ochre test)",
        body: "Any zero-argument function starting with test_ is automatically discovered and executed by ochre test.",
        code: `fn add(a: Int, b: Int) -> Int {
    return a + b
}

fn test_addition() {
    assert(add(2, 3) == 5)
    assert(add(-1, 1) == 0)
}`,
      },
      {
        heading: "Compile to native machine code (ochre build)",
        body: "Use ochre build to compile typed numeric/control-flow programs via Cranelift into a standalone native executable (~166x faster on fib(35)).",
        code: `ochre build examples/bench_fib.och -o fib
./fib

# Full CLI reference
ochre <file.och>             # Run on bytecode VM
ochre build <file> [-o out]  # Native Cranelift executable
ochre test [path]            # Run all fn test_*() suites
ochre fmt <file> [-w]        # Canonical code formatter
ochre check <file>           # Type-check only
ochre init [name]            # Scaffold ochre.toml project
ochre disasm <file>          # Inspect bytecode
ochre lsp                    # Language Server over stdio
ochre repl                   # Interactive REPL
ochre upgrade                # Upgrade to the latest release`,
      },
      {
        heading: "Editor support (Zed & VS Code)",
        body: "Ochre ships with a native Tree-sitter grammar, custom Forged Ribbon 'O' file icons, and an LSP server (ochre lsp) for live type errors, hover signatures, completions, and formatting.",
        code: `# Zed (Dev Extension)
# 1. Open Extensions (Ctrl+Shift+X) -> Install Dev Extension -> editors/zed
# 2. Command Palette -> "icon theme: select" -> Ochre Icons Dark

# VS Code
# Copy editors/vscode into ~/.vscode/extensions/ochre-lang`,
      },
    ],
  },
];

interface DocsPageProps {
  onTryInPlayground: (code: string) => void;
}

export default function DocsPage({ onTryInPlayground }: DocsPageProps) {
  const [activeSection, setActiveSection] = useState(DOC_SECTIONS[0].id);

  const current =
    DOC_SECTIONS.find((s) => s.id === activeSection) ?? DOC_SECTIONS[0];
  const currentIdx = DOC_SECTIONS.findIndex((s) => s.id === current.id);
  const prevSec = currentIdx > 0 ? DOC_SECTIONS[currentIdx - 1] : null;
  const nextSec =
    currentIdx + 1 < DOC_SECTIONS.length ? DOC_SECTIONS[currentIdx + 1] : null;

  const selectSection = (id: string) => {
    setActiveSection(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="docs-layout">
      <aside className="docs-sidebar">
        <div className="docs-sidebar-title">Learn Ochre</div>
        <nav className="docs-nav">
          {DOC_SECTIONS.map((sec, idx) => (
            <button
              key={sec.id}
              className={`docs-nav-item ${
                sec.id === current.id ? "active" : ""
              }`}
              onClick={() => selectSection(sec.id)}
            >
              <span className="docs-nav-num">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span>{sec.title}</span>
            </button>
          ))}
        </nav>
      </aside>

      <article className="docs-content">
        <div className="eyebrow">{current.eyebrow}</div>
        <h1 className="subpage-title">{current.title}</h1>
        <p className="subpage-lead">{current.lead}</p>

        <div className="docs-blocks">
          {current.blocks.map((block) => (
            <section key={block.heading} className="docs-block">
              <div className="docs-block-head">
                <h2>{block.heading}</h2>
                {block.runnable && block.code && (
                  <button
                    className="try-chip"
                    onClick={() => onTryInPlayground(block.code!)}
                  >
                    ▶ Try in Playground
                  </button>
                )}
              </div>
              <p>{block.body}</p>
              {block.code && <OchreCode code={block.code} />}
            </section>
          ))}
        </div>

        <div className="docs-pager">
          {prevSec ? (
            <button
              className="pager-btn"
              onClick={() => selectSection(prevSec.id)}
            >
              <span className="pager-dir">← Previous</span>
              <span className="pager-name">{prevSec.title}</span>
            </button>
          ) : (
            <div />
          )}
          {nextSec && (
            <button
              className="pager-btn right"
              onClick={() => selectSection(nextSec.id)}
            >
              <span className="pager-dir">Next →</span>
              <span className="pager-name">{nextSec.title}</span>
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
