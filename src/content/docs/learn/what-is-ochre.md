---
title: What is Ochre?
section: learn
slug: what-is-ochre
order: 1
eyebrow: Learn · 01
description: See where Ochre fits, run a tiny program, and choose what to learn next.
status: stable-alpha
---

You can write Ochre yourself or [give your coding agent a task](/docs/learn/alpha-9#delegate-the-task). Either way, start with an example of the result you expect.

Suppose you want to write a small command-line tool. A missing setting should have a sensible default, a typo should be caught before you ship, and changing the current settings shouldn't rewrite a saved copy. Ochre gives you tools to express those choices in the program rather than relying on conventions.

Ochre is a statically typed language written in Rust. Its source files end in `.och`. Use the browser playground to try small programs, or use the `ochre` CLI to check and run files on the virtual machine (VM).

## Run one line

Press **Run**. Then press **Edit**, change the word `Ochre`, and run it again. You don't need to install anything for this example.

```ochre runnable {"stdout":"Hello, Ochre!\n"}
fn main() {
    say("Hello, Ochre!")
}
```

Expected output: `Hello, Ochre!`. `main` is where this program starts; `say` prints a line and moves to the next one.

## What to learn next

- **[Five-minute tour](/docs/learn/five-minute-tour)**: Edit and run four short programs. See the difference between changing a variable, looking up a value that might not exist, and editing a copy.
- **[Installation & first program](/docs/learn/installation-and-first-program)**: Get a working CLI and learn the commands you will actually use.
- Already use JavaScript, TypeScript, Python, Go, or Rust? Read **[How Ochre compares](/docs/learn/why-ochre)**.
- **[Guides](/docs/guides/build-a-cli)**: Build a CLI, API, or concurrent worker. Start here after you can run a file.
- **[Reference](/docs/reference/syntax)**: Look up syntax and standard-library APIs.
- **[Specification](/docs/specification)**: Read the working draft of the language's intended behavior.
- **[Internals](/docs/internals/architecture)**: Explore how the runtime and compiler implement it.

> [!NOTE] Ochre is an alpha
> The browser playground is not the full CLI. For example, local files, HTTP servers and worker threads need the CLI VM. The native AOT compiler currently covers a smaller numeric and control-flow subset. See the [compatibility matrix](/docs/reference/compatibility-matrix) before choosing a runtime for a project.
