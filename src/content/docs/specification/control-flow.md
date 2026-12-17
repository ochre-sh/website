---
title: Control flow
section: specification
slug: control-flow
order: 8
eyebrow: Specification
description: "How branches, loops, and early transfer affect the path a program takes."
status: working-draft
---

## SPEC-FLOW-001 — Branch selection

**Defined.** An `if` selects a branch using a `Bool` condition. It evaluates the selected branch, not the untaken branch. When used to produce a value, its value-producing alternatives must have compatible types. A branch that returns from the function does not produce a value for the surrounding expression.

```ochre runnable {"stdout":"9\n"}
fn choose(skip: Bool) -> Int {
    let value = if skip { return 0 } else { 9 }
    return value
}
say(choose(false))
```

For example, `if true { 10 } else { "ten" }` is not a well-typed value expression.

## SPEC-FLOW-002 — Loops and exits

**Defined.** `while` checks its Boolean condition before each iteration. `for item in list` visits the list's elements in order; `for index, item in list` binds both the zero-based `Int` position and the element (both immutable and loop-scoped). For an ascending integer range `start..end`, the end is excluded and indexed iteration starts at `0`. An unlabeled `break` exits the innermost enclosing loop; `continue` proceeds to its next iteration. Neither can target a loop outside the current spawned block.

```ochre runnable {"stdout":"8\n"}
var total = 0
for n in 1..5 {
    if n == 2 { continue }
    total += n
}
say(total)
```

**Alpha.8 verification:** Both examples run on the published CLI and WASM. A literal-`true` loop containing an unconditional `return`, as well as indexed integer ranges, were verified on the VM and AOT ([compiler issue #2](https://github.com/ochre-sh/ochre/issues/2)). This is not a claim that every form of control flow is supported by every target.
