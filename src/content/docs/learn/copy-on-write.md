---
title: Copies, edits, and snapshots
section: learn
slug: copy-on-write
order: 11
eyebrow: Learn · 11
description: Save an earlier value and update a mutable collection without changing the snapshot.
status: stable-alpha
---

You want to show the stock count before and after an order. In JavaScript or Python, assigning one variable to another can leave both pointing at the same mutable list. In Ochre, an update through one binding preserves the other list's old contents. This behavior also applies to maps and structs in the VM.

## Save the value before changing it

```ochre runnable {"stdout":"Before: [8, 6]\nAfter:  [5, 6]\n"}
fn main() {
    var counts = [8, 6]
    let before = counts
    counts[0] -= 3
    println("Before: {before}")
    println("After:  {counts}")
}
```

The first list prints `[8, 6]`; the second prints `[5, 6]`. **Copy-on-Write** describes how the runtime makes separate values without eagerly copying all their contents. You do not need to know the implementation to use a snapshot. See the [memory model internals](/docs/internals/cow-memory-model) if you're interested.

## Update one part of a nested value

An inventory might have one list per shelf. Changing one slot in one shelf keeps the earlier view intact.

```ochre runnable {"stdout":"Before: [[8, 6], [4, 10]]\nAfter:  [[8, 6], [1, 10]]\n"}
fn main() {
    var shelves = [[8, 6], [4, 10]]
    let before = shelves
    shelves[1][0] = 1
    println("Before: {before}")
    println("After:  {shelves}")
}
```

Expected output:

```text
Before: [[8, 6], [4, 10]]
After:  [[8, 6], [1, 10]]
```

## Choose what should change

Use `var shelves` for the shelf data you plan to edit. Keep `let before` for the snapshot. A `let` prevents changes through that binding even when the assignment targets a nested value:

```ochre error {"diagnostic":"cannot mutate immutable variable `shelves`"}
fn main() {
    let shelves = [[8, 6], [4, 10]]
    shelves[1][0] = 1
}
```

The checker reports that `shelves` is immutable. If the edit was intentional, use a `var` or create a separate mutable value. If a list index is out of bounds, the error instead occurs when the program runs.

**Try it:** In the nested example, set `shelves[0][1]` to `2` and verify that only the `After` line changes.
