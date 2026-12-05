---
title: Language Architecture
section: internals
slug: architecture
order: 1
eyebrow: Internals · 01
description: Overview of Ochre's 8-crate Rust compiler workspace, compilation pipeline from source text to VM bytecode, Cranelift machine code, LSP, and WebAssembly.
status: stable-alpha
---

Ochre is organized as a modular **8-crate Rust Cargo workspace**. The crates separate responsibilities and share a frontend (`ochre-syntax` + `ochre-types`) across the CLI, Bytecode VM, Cranelift AOT compiler, Language Server, and WebAssembly browser playground.

## Compilation Pipeline

```text
Source (.och)
   │
   ▼
ochre-syntax   ──► Lexer (tokens + comments) ──► Pratt Parser (AST) ──► Formatter
   │
   ▼
ochre-types    ──► 3-Pass Static Type Checker + Exhaustiveness + SymbolTable
   │
   ├──► ochre-vm       ──► Bytecode Compiler ──► Stack VM (CoW Arc + OS Threads)
   ├──► ochre-codegen  ──► Cranelift IR ──► Native .o Object ──► cc Linker
   ├──► ochre-lsp      ──► stdio LSP Server (Diagnostics, Hover, Completion, Format)
   └──► ochre-wasm     ──► wasm-bindgen Playground Bundle (VM + Formatter)
```

## Workspace Crate Map

| Crate | Responsibility |
| :--- | :--- |
| `ochre-diagnostics` | Byte `Span`s, `Diagnostic` builder, and `ariadne` terminal rendering |
| `ochre-syntax` | Hand-written lexer, comment collector, Pratt parser, AST, and formatter |
| `ochre-types` | 3-pass static type checker, polymorphic built-ins, `Task<T>` inference, exhaustiveness, `SymbolTable` |
| `ochre-vm` | Stack-based bytecode compiler, VM execution loop, `Arc` CoW `Value`, stdlib, HTTP/1.1 server |
| `ochre-codegen` | Cranelift `0.116` IR lowering, `cranelift-object` emission, and C runtime shim linking |
| `ochre-lsp` | `lsp-server` + `lsp-types` stdio Language Server |
| `ochre-wasm` | `wasm-bindgen` wrapper exposing `run_ochre` and `format_ochre` to browsers |
| `ochre-cli` | Single user-facing `ochre` binary integrating all subcommands and REPL |

## Design Trade-offs

- **Cranelift rather than LLVM:** Cranelift supplies native code generation in Rust. Linking the current native executable still requires system `cc`.
- **Shared frontend:** Parser or checker fixes can be reused across tools, but the published browser bundle must be rebuilt, and a shared frontend does not imply runtime parity. See [backend compatibility](/docs/reference/compatibility-matrix).
