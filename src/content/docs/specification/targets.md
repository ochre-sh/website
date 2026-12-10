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

| Target | Documented α.7 scope | Important boundary |
| --- | --- | --- |
| CLI VM (`ochre run`) | Language features including collections, closures, checked JSON and error propagation; CLI I/O, files, tasks and loopback HTTP | Host-dependent operations can fail at runtime |
| Native AOT (`ochre build`) | A subset including primitive computation, functions, and supported control flow; file imports are resolved at build time | Not a compiler for every VM program: no general collection, Option/Result, or task support |
| Playground WASM | Single-file VM with collections, checked JSON, and error propagation | No local filesystem imports, process arguments, native stdin, or loopback HTTP server |

**Alpha.7 implementation:** For detailed support and exceptions, consult the [target matrix](/docs/reference/compatibility-matrix) and [Known Issues](/docs/reference/known-issues). AOT's subset is **Experimental**; do not infer support from one successful example. **Unspecified:** identical error layout, stack traces or resource limits across targets. Compare a supported program's observable result only under equivalent inputs and capabilities.
