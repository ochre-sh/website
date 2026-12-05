---
title: Why Ochre? A guide for programmers
section: learn
slug: why-ochre
order: 15
eyebrow: Learn · 15
description: Compare familiar choices in JavaScript, TypeScript, Python, Go, and Rust before choosing where to use Ochre.
status: stable-alpha
---

If you already know another language, most Ochre syntax will look familiar. What changes is how it asks you to express three things: **what can change, what can be absent, and what can fail**. This page is a comparison, not a promise that Ochre has the same guarantees or ecosystem as those languages.

| If you use… | Bring this mental model | Watch for this difference |
| :--- | :--- | :--- |
| JavaScript or TypeScript | Arrow closures; `??` as a fallback | JS `const` prevents rebinding but allows writes through an object reference. Ochre `let` also disallows writes through that binding to nested collections or fields. A map lookup produces an Option, not `undefined`. |
| Python | Short scripts, lists, and dictionaries | List element and function types are checked before execution. A missing map key produces `None` (the empty Option) rather than a `KeyError`. Lists and maps have different indexing behavior: an out-of-bounds list index is a runtime error. |
| Go | Make fallible operations and worker communication visible | Ochre uses a single typed `Result` rather than Go’s familiar value-and-error return pair. `spawn` returns a handle; `join` waits for its result. CLI VM tasks use OS threads, not Go’s goroutine scheduler model. |
| Rust | `Some`/`None`, `Ok`/`Err`, and propagation with `?` | Ochre does not expose Rust's ownership rules and lifetime annotations. Its collection values keep earlier snapshots when updated, and the native compiler supports a smaller subset than the VM. |

## An example: a missing configuration setting

A missing entry is ordinary input, not an unusual crash. Here the program chooses a port in one line while keeping the fact that lookup might fail visible at the point of use.

```ochre runnable {"stdout":"Listening on 127.0.0.1:8080\n"}
fn main() {
    let config = #{"host": "127.0.0.1"}
    let host = config["host"] ?? "localhost"
    let port = config["port"] ?? "8080"
    println("Listening on {host}:{port}")
}
```

Expected output: `Listening on 127.0.0.1:8080`. Use a [match](/docs/learn/pattern-matching) instead when missing and present values need different actions, or when you want to keep a Result's error message rather than replace it with a fallback.

These choices reduce some common surprises, but they do not make every operation statically safe. A conversion like `int("not a number")`, a bad list index, or a failed assertion can still stop a program at runtime. See [Current limitations](/docs/reference/limitations) for alpha.4 caveats and [Internals](/docs/internals/architecture) for implementation details.
