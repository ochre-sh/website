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

## Linking Notes for `ochre build`

- `ochre build` compiles via `cranelift-object` and links a tiny C runtime shim (`ochre_print_*`) using your system `cc` compiler (`gcc` or `clang`).
- Output binaries link dynamically against system `libc` (not static musl binaries by default).
- Pass `--emit-obj` to emit a standalone `.o` object file without invoking `cc`.

Native and VM output are not interchangeable for all values. In this release, [Float division by zero](/docs/reference/known-issues#floating-point-behavior-differs-between-vm-and-native-aot) and Float display differ. For files, OS threads, or the local HTTP server, use the CLI VM.
