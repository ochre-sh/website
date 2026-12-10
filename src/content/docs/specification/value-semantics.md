---
title: Value semantics and mutation
section: specification
slug: value-semantics
order: 6
eyebrow: Specification
description: "What bindings, assignment, and collection snapshots mean for observable mutation."
status: working-draft
---

## SPEC-VALUE-001 — Mutability follows the binding

**Defined.** `let` does not permit reassignment or writes through that binding into a field or index, including a nested one. `var` permits reassignment and supported field and index writes, subject to type checking. A temporary expression is not a mutable binding. This rule describes writes to language values, not the effect of operating a channel or another external resource.

```ochre error {"diagnostic":"cannot mutate immutable variable `rows`"}
fn main() {
    let rows = [[1]]
    rows[0][0] = 2
}
```

## SPEC-VALUE-002 — Collection snapshots

**Defined.** Assigning a list or map to a second binding gives that binding its own observable value. A later write through the mutable binding does not change the earlier snapshot. Collection operations that return a changed value, such as `push`, leave their input unchanged. Copy-on-write is an implementation technique, not a promise to copy at any particular point.

```ochre runnable {"stdout":"1\n2\n1\n2\n"}
fn main() {
    var rows = [[1]]
    let snapshot = rows
    rows[0][0] = 2
    println(snapshot[0][0])
    println(rows[0][0])

    let initial = [8]
    let extended = push(initial, 13)
    println(len(initial))
    println(len(extended))
}
```

**Alpha.7 verification.** The VM and deployed Playground WASM agree on the snapshot example. Native AOT does not provide general support for these collection operations.
