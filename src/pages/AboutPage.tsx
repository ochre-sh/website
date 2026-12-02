const CRATES = [
  {
    name: "ochre-diagnostics",
    role: "Byte-offset source spans and Rust-grade colorized error reporting via ariadne.",
  },
  {
    name: "ochre-syntax",
    role: "Hand-written lexer (string interpolation, raw strings, optional semicolons), Pratt parser, AST, and ochre fmt.",
  },
  {
    name: "ochre-types",
    role: "Static type checker, local type inference, immutability checks, exhaustive match, and LSP symbol table.",
  },
  {
    name: "ochre-vm",
    role: "Bytecode compiler and Copy-on-Write (Arc) stack VM with parallel spawn/channels, JSON, and HTTP/1.1 server.",
  },
  {
    name: "ochre-codegen",
    role: "Pure-Rust Cranelift AOT backend compiling typed Ochre functions to native ELF/Mach-O executables.",
  },
  {
    name: "ochre-lsp",
    role: "Language Server Protocol implementation over stdio for live diagnostics, hover types, completions, and formatting.",
  },
  {
    name: "ochre-wasm",
    role: "WebAssembly bridge compiling the Ochre frontend and VM to a 164 KB gzipped browser runtime.",
  },
  {
    name: "ochre-cli",
    role: "Unified single-binary CLI: run, build, test, fmt, check, init, disasm, lsp, and interactive repl.",
  },
];

export default function AboutPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="subpage">
      <div className="subpage-hero">
        <div className="eyebrow">About Ochre</div>
        <h1 className="subpage-title">
          The speed of native code. The clarity of a scripting language.
        </h1>
        <p className="subpage-lead">
          Ochre is an open-source, MIT-licensed programming language written in
          Rust. It exists to close the gap between pleasant high-level languages
          and fast, safe systems toolchains.
        </p>
      </div>

      <div className="about-prose">
        <div className="about-card">
          <h3>What Ochre is</h3>
          <p>
            Ochre (<code>.och</code>) is a statically typed, curly-brace
            programming language designed for everyday scripts, CLI tools, and
            backend services. Its syntax feels immediately familiar if you have
            written TypeScript, Go, or Rust — with optional semicolons, local
            type inference, string interpolation, and first-class error handling.
          </p>
        </div>

        <div className="about-card">
          <h3>Why we built it</h3>
          <p>
            Modern languages force an uncomfortable trade-off: Python and
            JavaScript are quick to write but fragile and slow; Go is simple but
            lacks sum types and repeats <code>if err != nil</code>; Rust is fast
            and safe but makes everyday application code fight explicit lifetimes
            and split <code>async</code> runtimes. Ochre combines proven PL
            ideas — Copy-on-Write value semantics, colorless parallel tasks,
            explicit <code>T?</code>/<code>T!E</code> types, and a pure-Rust
            Cranelift backend — into one cohesive tool.
          </p>
        </div>
      </div>

      <div className="arch-section">
        <div className="eyebrow">Compiler Architecture</div>
        <h2 className="section-title" style={{ marginBottom: 20 }}>
          8 modular Rust crates
        </h2>
        <div className="arch-table">
          {CRATES.map((c) => (
            <div key={c.name} className="arch-row">
              <code>{c.name}</code>
              <span>{c.role}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="arch-section">
        <div className="eyebrow">Roadmap</div>
        <h2 className="section-title" style={{ marginBottom: 20 }}>
          Where Ochre is headed
        </h2>
        <div className="roadmap-grid">
          <div className="roadmap-item done">
            <span className="roadmap-tag">Shipped · v0.1-alpha</span>
            <h4>Core Language &amp; Toolchain</h4>
            <p>
              Lexer, parser, type checker, Copy-on-Write VM, colorless spawn +
              channels, JSON, HTTP server, imports, impl methods, closures,
              Cranelift AOT, LSP, VS Code grammar, and WASM playground.
            </p>
          </div>
          <div className="roadmap-item">
            <span className="roadmap-tag next">Next · v0.2-beta</span>
            <h4>Full Native AOT &amp; Package Registry</h4>
            <p>
              Lowering structs, lists, closures, and Option/Result to Cranelift
              native binaries, user-defined generics, HTTP client + SQLite
              driver, and remote dependency resolution in <code>ochre.toml</code>.
            </p>
          </div>
        </div>
      </div>

      <div className="subpage-cta">
        <div>
          <h3>Ochre is open source under MIT</h3>
          <p>Explore the compiler source, file issues, or try it in the browser.</p>
        </div>
        <div className="hero-ctas">
          <button className="pill-white" onClick={() => onNavigate("/")}>
            Try Playground
          </button>
          <a
            href="https://github.com/ochre-sh/ochre"
            target="_blank"
            rel="noreferrer"
            className="pill-dark"
          >
            View on GitHub ↗
          </a>
        </div>
      </div>
    </div>
  );
}
