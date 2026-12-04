import { OchreCode } from "../ochreHighlight";

interface RefRow {
  sig: string;
  ret: string;
  desc: string;
}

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
    table?: RefRow[];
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
    id: "variables",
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
    id: "functions",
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
    id: "errors",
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
    id: "concurrency",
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
    id: "toolchain",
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
        body: "Use ochre build to compile typed numeric/control-flow programs (Int, Float, Bool, Str literals, functions, recursion, loops, short-circuit &&/||, print/println) via Cranelift into a native executable linked against system libc (requires cc). Structs, collections, closures, channels, and http_serve run on the bytecode VM.",
        code: `ochre build examples/bench_fib.och -o fib
./fib

# Full CLI reference
ochre <file.och> [args...]          # Run on bytecode VM with script args
ochre run <file> [-- args...]       # Explicit run subcommand with script args
ochre build <file> [-o out]         # Native Cranelift executable (requires cc)
ochre test [path]                   # Run all fn test_*() suites
ochre fmt <file> [-w]               # Canonical formatter (preserves comments & raw strings)
ochre check <file>                  # Type-check only
ochre init [name]                   # Scaffold ochre.toml project
ochre disasm <file>                 # Inspect bytecode
ochre lsp                           # Language Server over stdio
ochre repl                          # Interactive REPL
ochre upgrade                       # Upgrade to the latest SHA-256 verified release`,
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
  {
    id: "reference",
    title: "Built-ins & Stdlib Reference",
    eyebrow: "10 · Reference",
    lead: "Every built-in type and standard library function available out of the box in Ochre — no imports required.",
    blocks: [
      {
        heading: "Built-in Types",
        body: "Core value and container types built directly into Ochre's type checker and runtime.",
        table: [
          { sig: "Int", ret: "64-bit signed", desc: "Whole numbers like 42, -7, or 1_000_000." },
          { sig: "Float", ret: "64-bit IEEE", desc: "Floating-point numbers like 3.14 or 0.5." },
          { sig: "Bool", ret: "true | false", desc: "Boolean truth values used in if, while, and assert." },
          { sig: "Str", ret: "UTF-8", desc: "Interpolated double-quoted \"...\" or raw single-quoted '...' strings." },
          { sig: "Void", ret: "()", desc: "Returned by functions that produce no value (e.g., println)." },
          { sig: "List<T>", ret: "[a, b, ...]", desc: "Ordered Copy-on-Write dynamic array." },
          { sig: "Map<K, V>", ret: "#{k: v}", desc: "Ordered Copy-on-Write key-value map. Indexing returns V?." },
          { sig: "T? (Option)", ret: "Some(v) | None", desc: "Explicit optional value — replaces null." },
          { sig: "T!E (Result)", ret: "Ok(v) | Err(e)", desc: "Explicit fallible return type — works with ? and ??." },
          { sig: "Task<T>", ret: "spawn { ... }", desc: "Handle to a parallel background task; await result with join(task)." },
          { sig: "Channel<T>", ret: "channel()", desc: "Thread-safe message queue for send / recv / close." },
        ],
      },
      {
        heading: "I/O, Terminal & Environment",
        body: "Print output, prompt for user input, read CLI arguments, and access environment variables.",
        table: [
          { sig: "print(val)", ret: "Void", desc: "Print any value to stdout without a trailing newline." },
          { sig: "println(val)", ret: "Void", desc: "Print any value to stdout followed by a newline." },
          { sig: "input(prompt: Str)", ret: "Str", desc: "Display prompt and read a line of text from stdin (CLI)." },
          { sig: "args()", ret: "List<Str>", desc: "Return command-line arguments passed after the script name." },
          { sig: "env(key: Str)", ret: "Str?", desc: "Read an environment variable (Some(val) or None)." },
        ],
        code: `fn main() {
    let name = input("Name: ")
    let port = env("PORT") ?? "8080"
    println("Hello {name}! Running on port {port} with args {args()}")
}`,
      },
      {
        heading: "Conversions, Inspection & Testing",
        body: "Convert between core types, check lengths/runtime types, and write assertions.",
        table: [
          { sig: "int(val)", ret: "Int", desc: "Convert Float, Str, or Bool into an Int." },
          { sig: "float(val)", ret: "Float", desc: "Convert Int or Str into a Float." },
          { sig: "str(val)", ret: "Str", desc: "Format any Ochre value as a Str." },
          { sig: "len(val)", ret: "Int", desc: "Length of a Str (characters), List, or Map." },
          { sig: "type_of(val)", ret: "Str", desc: "Return the runtime type name (e.g., \"Int\", \"List\", \"Struct\")." },
          { sig: "assert(cond: Bool)", ret: "Void", desc: "Fail immediately if cond is false (used in ochre test)." },
        ],
        code: `fn main() {
    let n = int('42') + 8
    let ratio = float(7) / 2.0
    assert(n == 50)
    println("n={n} ({type_of(n)}), ratio={ratio}, len={len(str(n))}")
}`,
        runnable: true,
      },
      {
        heading: "Collections, Strings & Files",
        body: "Copy-on-Write collection operations, higher-order transforms, string utilities, and file I/O.",
        table: [
          { sig: "push(list, val)", ret: "List<T>", desc: "Return a new list with val appended (Copy-on-Write)." },
          { sig: "keys(map)", ret: "List<Str>", desc: "Return all keys of a Map as a List<Str>." },
          { sig: "contains(col, item)", ret: "Bool", desc: "Check if a Str, List, or Map contains item/key." },
          { sig: "map(list, fn)", ret: "List<U>", desc: "Transform every element using a function or closure." },
          { sig: "filter(list, fn)", ret: "List<T>", desc: "Keep elements where predicate fn(x) returns true." },
          { sig: "reduce(list, init, fn)", ret: "U", desc: "Fold a list into a single value using fn(acc, x)." },
          { sig: "split(s: Str, sep: Str)", ret: "List<Str>", desc: "Split a string by delimiter sep." },
          { sig: "trim(s: Str)", ret: "Str", desc: "Strip leading and trailing whitespace." },
          { sig: "read_file(path: Str)", ret: "Str!Str", desc: "Read a UTF-8 file from disk as a Result." },
          { sig: "write_file(path, text)", ret: "Void!Str", desc: "Write text to a file on disk as a Result." },
        ],
        code: `fn main() {
    let tags = push(split(trim("  ochre,rust  "), ","), "cranelift")
    println("tags={tags}, has rust={contains(tags, "rust")}")

    // File I/O (CLI)
    write_file("notes.txt", "Forged in Ochre")
    let content = read_file("notes.txt") ?? "missing"
    println("file: {content}")
}`,
      },
      {
        heading: "Concurrency, Time, JSON & HTTP",
        body: "Parallel tasks, typed channels, timing, JSON encoding/decoding, and the built-in HTTP/1.1 server.",
        table: [
          { sig: "join(task)", ret: "T", desc: "Wait for a spawned Task to finish and return its value." },
          { sig: "channel()", ret: "Channel<T>", desc: "Create a new thread-safe message channel." },
          { sig: "send(ch, val)", ret: "Void", desc: "Send val into a channel." },
          { sig: "recv(ch)", ret: "T?", desc: "Block until a value arrives (Some(v)), or None if closed." },
          { sig: "close(ch)", ret: "Void", desc: "Close a channel so receivers stop waiting." },
          { sig: "sleep(ms: Int)", ret: "Void", desc: "Pause the current task/thread for ms milliseconds." },
          { sig: "clock()", ret: "Float", desc: "Current Unix timestamp in seconds." },
          { sig: "json_parse(raw: Str)", ret: "Any!Str", desc: "Parse a JSON string into Ochre Maps, Lists, and primitives." },
          { sig: "json_stringify(val)", ret: "Str", desc: "Serialize any Ochre value or struct into a JSON string." },
          { sig: "http_serve(port, fn)", ret: "Void!Str", desc: "Start a concurrent HTTP/1.1 server on 127.0.0.1:port." },
        ],
        code: `// Example: Concurrent HTTP/1.1 JSON Web Server (ochre server.och)
fn handle(req: Map<Str, Str>) -> Map<Str, Str> {
    let method = req["method"] ?? "GET"
    let path = req["path"] ?? "/"
    let body = req["body"] ?? ""

    if method == "GET" && path == "/health" {
        return #{
            "content_type": "application/json",
            "body": json_stringify(#{"status": "ok", "lang": "Ochre"}),
        }
    }

    if method == "POST" && path == "/echo" {
        let data = json_parse(body) ?? #{"raw": body}
        return #{
            "content_type": "application/json",
            "body": json_stringify(#{"received": data}),
        }
    }

    return #{
        "status": "404",
        "content_type": "application/json",
        "body": json_stringify(#{"error": "not found", "path": path}),
    }
}

fn main() {
    println("Server running at http://127.0.0.1:8080")
    // Handler must take 1 argument (req). Response "status" accepts Int (200..=599)
    // or numeric Str ("200".."599"); 204/304 responses are sent body-less.
    http_serve(8080, handle)
}`,
      },
      {
        heading: "Concurrency snippet (spawn + channel + sleep)",
        body: "Run parallel background tasks and collect results over a typed channel without async/await.",
        code: `fn main() {
    let ch = channel()
    let start = clock()

    let job = spawn {
        sleep(25)
        send(ch, "forged in parallel")
        close(ch)
        return 200
    }

    let msg = recv(ch) ?? "empty"
    let code = join(job)
    println("{msg} (status={code}, elapsed={clock() - start}s)")
}`,
      },
      {
        heading: "Try the standard library live",
        body: "Experiment with Ochre's core built-ins directly in the browser playground.",
        code: `fn main() {
    let raw = "  ochre,rust,cranelift  "
    let tags = split(trim(raw), ",")
    let all = push(tags, "wasm")

    println("type_of(all) = {type_of(all)}")
    println("len(all)     = {len(all)}")
    println("has rust?    = {contains(all, \"rust\")}")
    println("int('42')    = {int('42') + 8}")
    println("float(7)     = {float(7) / 2.0}")
    println("json         = {json_stringify(#{\"tags\": all})}")
}`,
        runnable: true,
      },
    ],
  },
];

interface DocsPageProps {
  sectionSlug?: string;
  onNavigate: (path: string) => void;
  onTryInPlayground: (code: string) => void;
}

export default function DocsPage({
  sectionSlug,
  onNavigate,
  onTryInPlayground,
}: DocsPageProps) {
  const current =
    DOC_SECTIONS.find((s) => s.id === sectionSlug) ?? DOC_SECTIONS[0];
  const currentIdx = DOC_SECTIONS.findIndex((s) => s.id === current.id);
  const prevSec = currentIdx > 0 ? DOC_SECTIONS[currentIdx - 1] : null;
  const nextSec =
    currentIdx + 1 < DOC_SECTIONS.length ? DOC_SECTIONS[currentIdx + 1] : null;

  const selectSection = (id: string) => {
    onNavigate(`/docs/${id}`);
  };

  return (
    <div className="docs-layout">
      <aside className="docs-sidebar">
        <div className="docs-sidebar-title">Learn Ochre</div>
        <nav className="docs-nav">
          {DOC_SECTIONS.map((sec, idx) => (
            <a
              key={sec.id}
              href={`/docs/${sec.id}`}
              className={`docs-nav-item ${
                sec.id === current.id ? "active" : ""
              }`}
              onClick={(e) => {
                e.preventDefault();
                selectSection(sec.id);
              }}
            >
              <span className="docs-nav-num">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span>{sec.title}</span>
            </a>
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
              {block.table && (
                <div className="ref-table">
                  <div className="ref-row ref-head">
                    <span>Built-in</span>
                    <span>Returns</span>
                    <span>Description</span>
                  </div>
                  {block.table.map((row) => (
                    <div key={row.sig} className="ref-row">
                      <code className="ref-sig">{row.sig}</code>
                      <code className="ref-ret">{row.ret}</code>
                      <span className="ref-desc">{row.desc}</span>
                    </div>
                  ))}
                </div>
              )}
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
