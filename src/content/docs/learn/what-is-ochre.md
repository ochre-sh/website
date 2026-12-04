---
title: What is Ochre?
section: learn
slug: what-is-ochre
order: 1
eyebrow: Learn · 01
description: An introduction to Ochre — a statically typed, general-purpose programming language written in Rust with Copy-on-Write safety, colorless concurrency, and Cranelift native compilation.
status: stable-alpha
---

**Ochre** (`.och`) is a statically typed, general-purpose programming language written in Rust. It is designed to combine the approachable, low-ceremony ergonomics of TypeScript and Go with the compile-time safety guarantees of Rust — packaged inside a single self-contained binary.

> [!NOTE] Current Release Status (`v0.1.0-alpha.4`)
> Ochre is in active developer preview. The bytecode VM, static type checker, formatter, test runner, LSP, and WebAssembly playground are ready for experimentation. Native Cranelift AOT (`ochre build`) currently supports the core typed numeric and control-flow subset; see [VM, AOT and WASM Compatibility](/docs/reference/compatibility-matrix) for exact coverage.

## What Makes Ochre Different

Most languages force an early trade-off between **fast iteration**, **static safety**, and **predictable runtime behavior**:

- **No `null`, no uncaught exceptions:** Optionality is modeled with `T?` (`Some(v)` / `None`), and fallible operations return `T!E` (`Ok(v)` / `Err(e)`). You propagate errors with `?` or provide defaults with `??`.
- **Deep immutability + Copy-on-Write (`let` vs `var`):** Bindings are immutable by default. Mutable `var` collections use thread-safe Copy-on-Write (`Arc`) value semantics, so aliased snapshots never mutate unexpectedly — without needing lifetime annotations.
- **Colorless concurrency:** Spawn parallel work with `spawn { ... }` and exchange typed messages over `Channel<T>` without splitting your codebase into `async` and non-`async` functions.
- **One binary, complete toolchain:** `ochre` ships with the bytecode VM, Cranelift AOT compiler (`ochre build`), formatter (`ochre fmt`), test runner (`ochre test`), project scaffolder (`ochre init`), REPL (`ochre repl`), and Language Server (`ochre lsp`).

## A Quick Taste of Ochre

Run this interactive example right in your browser using Ochre's WebAssembly runtime:

```ochre runnable
struct TaskItem {
    title: Str,
    done: Bool,
}

impl TaskItem {
    fn label(self) -> Str {
        let icon = if self.done { "✓" } else { "○" }
        return "{icon} {self.title}"
    }
}

fn main() {
    let tasks = [
        TaskItem { title: "Learn Ochre syntax", done: true },
        TaskItem { title: "Build a JSON API", done: false },
    ]
    for item in tasks {
        println(item.label())
    }
}
```

### Expected Output

```text
✓ Learn Ochre syntax
○ Build a JSON API
```

## How This Documentation Is Organized

| Area | Best For |
| :--- | :--- |
| **[Learn](/docs/learn/what-is-ochre)** | Reading chapter-by-chapter to build a mental model of Ochre from scratch. |
| **[Guides](/docs/guides/build-a-cli)** | Building complete CLI tools, JSON REST APIs, concurrent workers, and native binaries. |
| **[Reference](/docs/reference/syntax)** | Looking up exact syntax, operators, built-ins, CLI flags, and diagnostics. |
| **[Internals](/docs/internals/architecture)** | Understanding how Ochre's compiler, bytecode VM, CoW memory, and Cranelift backend work. |

## Exercise

Modify the runnable example above to add a third `TaskItem` with `done: true` and print the total number of tasks using `len(tasks)`.

<details>
<summary>Show Solution</summary>

```ochre runnable
struct TaskItem {
    title: Str,
    done: Bool,
}

impl TaskItem {
    fn label(self) -> Str {
        let icon = if self.done { "✓" } else { "○" }
        return "{icon} {self.title}"
    }
}

fn main() {
    let tasks = [
        TaskItem { title: "Learn Ochre syntax", done: true },
        TaskItem { title: "Build a JSON API", done: false },
        TaskItem { title: "Write unit tests", done: true },
    ]
    for item in tasks {
        println(item.label())
    }
    println("Total tasks: {len(tasks)}")
}
```

</details>
