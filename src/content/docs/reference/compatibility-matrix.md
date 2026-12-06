---
title: VM, AOT & WASM Feature Compatibility
section: reference
slug: compatibility-matrix
order: 7
eyebrow: Reference · 07
description: Feature support across the Bytecode VM, Cranelift Native AOT, and WebAssembly Playground for this Ochre release.
status: stable-alpha
---

Ochre has three execution paths: the CLI bytecode VM used by `ochre run`, the subset compiled to a native binary by `ochre build`, and a browser VM compiled to WebAssembly. “Not supported” describes the documented release, not a roadmap promise. Supported features can still have [known issues](/docs/reference/known-issues).

## Feature Matrix

| Feature | Bytecode VM (`ochre run`) | Cranelift AOT (`ochre build`) | WASM Playground (`ochre-wasm`) |
| :--- | :---: | :---: | :---: |
| `Int`, `Float`, `Bool`, `Str` literals | Supported | Supported | Supported |
| Raw strings (`'...'`) | Supported | Supported | Supported |
| String interpolation (`"{expr}"`) | Supported | Not supported | Supported |
| `let` / `var` | Supported | For supported values | Supported |
| Functions & recursion | Supported | Supported | Supported |
| `if` / `else`, `while`, `for i in a..b` | Supported | Supported | Supported |
| Short-circuit `&&` / `\|\|` | Supported | Supported | Supported |
| `print` / `println` | Supported | For supported primitive values | Supported |
| `List<T>`, `Map<K, V>` & nested CoW | Supported | Not supported | Supported |
| `struct`, `enum`, `impl`, `match` | Supported | Not supported | Supported |
| Closures & `map` / `filter` / `reduce` | Supported | Not supported | Supported |
| `Option` (`T?`), `Result` (`T!E`), `?`, `??` | Supported | Not supported | Supported |
| `json_parse` / `json_stringify` | Supported | Not supported | Supported |
| `import "./file.och"` | Supported | Supported (merged AST) | Single-file only |
| `args()`, `env()`, `input()` | Supported | Not supported | Not supported (browser) |
| `read_file` / `write_file` | Supported | Not supported | Not supported (browser) |
| `spawn`, `join`, `channel`, `send`, `recv`, `sleep`, `clock` | Supported | Not supported | Not supported (no CLI task runtime) |
| `http_serve` (HTTP/1.1 server) | Supported | Not supported | Not supported (no raw sockets) |

## Entrypoint & Arithmetic Semantics Across Targets

- **Execution order:** Top-level statements always execute in source order first, followed by `fn main()` if defined (across VM, native AOT, and WASM).
- **Entrypoint signature:** `fn main()` takes zero parameters across all targets. `fn main() -> T!E` is supported in the CLI VM and WASM (`Err(e)` prints `Error: <e>` to stderr and exits with status `1`); native AOT explicitly rejects fallible `main()` with a target diagnostic.
- **Integer division & overflow:** Integer `/` and `%` by `0`, as well as `i64::MIN / -1` and `i64::MIN % -1`, produce controlled runtime errors (stderr diagnostic + exit code `1`) on both the VM and native AOT.
- **Floating-point arithmetic:** `Float` `/` and `%` follow IEEE 754 semantics (`inf`, `-inf`, `NaN`) consistently across the VM, native AOT, and WASM.
- **Linking notes for `ochre build`:** `ochre build` compiles via `cranelift-object` and links a tiny C runtime shim (`ochre_print_*`, `-lm`) using your system `cc` compiler (`gcc` or `clang`). Output binaries link dynamically against system `libc` and `libm`. Pass `--emit-obj` to emit a standalone `.o` object file without invoking `cc`.
