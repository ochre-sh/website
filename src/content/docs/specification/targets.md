---
title: Target capabilities
section: specification
slug: targets
order: 14
eyebrow: Specification
description: "What the CLI VM, native AOT subset, and browser WASM can run."
status: working-draft
---

## Target capabilities

### SPEC-TARGET-001 — Select a target by capability

**Defined.** A source file can pass language checking without being supported by a particular execution target. Running through the installed CLI is not the same operation as compiling with `ochre build`. The Playground executes through a WebAssembly VM; it is not native AOT in the browser.

| Target | Documented α.8 scope | Important boundary |
| --- | --- | --- |
| CLI VM (`ochre run`) | Full alpha.8 language including collections, method chains, closures, checked JSON, error propagation, Edition 2026 packages (`ochre add`/`publish`), CLI I/O, files, tasks, named tests, and loopback HTTP | Host-dependent operations can fail at runtime |
| Native AOT (`ochre build`) | Primitive computation (`Int`, `Float`, `Bool`, `String` literals), `say`/`println`, expression functions, indexed ranges, and supported control flow; file imports resolved at build time | Not a compiler for every VM program: no general struct, collection, closure, Option/Result, or task support |
| Playground WASM | Single-file alpha.8 VM with collections, method chains, checked JSON, error propagation, and isolated per-run temporary files (`read_file`/`write_file`/`read_lines`/`append_file`) | No local or registry imports, process arguments, native stdin, tasks, or loopback HTTP server |

**Alpha.8 implementation:** For detailed support and exceptions, consult the [target matrix](/docs/reference/compatibility-matrix) and [Known Issues](/docs/reference/known-issues). AOT's subset is **Experimental**; do not infer support from one successful example. **Unspecified:** identical error layout, stack traces or resource limits across targets. Compare a supported program's observable result only under equivalent inputs and capabilities.
