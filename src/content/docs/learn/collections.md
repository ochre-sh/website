---
title: Collections
section: learn
slug: collections
order: 7
eyebrow: Learn · 07
description: Work with typed List<T> and Map<K, V>, higher-order functions (map, filter, reduce), safe map indexing, and nested mutations.
status: stable-alpha
---

Choose a list when position matters, such as each person on a roster. Choose a map when you know the key, such as a team member’s name. `List<T>` names the element type, and `Map<K, V>` names the key and value types.

## Number and transform names

```ochre runnable {"stdout":"1. ama\n2. kofi\n"}
let team = ["Ama", "Kofi"]
let labels = team.map(name => name.lower())
for index, label in labels {
    say("{index + 1}. {label}")
}
```

Positions start at zero. Add one for display.

## Lists (`List<T>`)

Create lists with `[...]`, append with `push(list, elem)` (which returns a new list), and index from zero with `xs[i]`. Keep the index between `0` and `len(xs) - 1`; an out-of-bounds index is a runtime error, not a missing Option.

```ochre runnable {"stdout":"primes=[2, 3, 5, 7] (len=4)\nmore=[2, 3, 5, 7, 11], contains 11? true\n"}
fn main() {
    let primes = [2, 3, 5, 7]
    let more = push(primes, 11)
    say("primes={primes} (len={len(primes)})")
    say("more={more}, contains 11? {contains(more, 11)}")
}
```

### Expected Output

```text
primes=[2, 3, 5, 7] (len=4)
more=[2, 3, 5, 7, 11], contains 11? true
```

## Maps (`Map<K, V>`)

Create maps with `#{ key: value }`. Because a key might not exist, the result of looking up a key is optional. `V?` means either a value of type `V` is present, or it is absent. Start with `??` to use a fallback, then see [Option & Result](/docs/learn/option-and-result) for other ways to handle absence:

```ochre runnable {"stdout":"ada=98, unknown=-1\nkeys=[ada, grace, linus], has grace? true\n"}
fn main() {
    var scores = #{ "ada": 98, "linus": 92 }
    scores["grace"] = 100

    let ada = scores["ada"] ?? 0
    let unknown = scores["guest"] ?? -1

    let has_grace = contains(scores, "grace")
    say("ada={ada}, unknown={unknown}")
    say("keys={keys(scores)}, has grace? {has_grace}")
}
```

### Expected Output

```text
ada=98, unknown=-1
keys=[ada, grace, linus], has grace? true
```

> [!NOTE] Alpha.8 map keys
> In examples that call `keys()`, use a string-keyed map. With integer keys the checker and VM disagree about the element type. See [Current limitations](/docs/reference/limitations).

## Higher-Order Transforms: `map`, `filter`, `reduce`

Transform collections declaratively without mutating state. The type checker automatically infers closure parameter types from the list element type:

```ochre runnable {"stdout":"squares=[1, 4, 9, 16, 25, 36]\nbig=[16, 25, 36], total=77\n"}
fn main() {
    let nums = [1, 2, 3, 4, 5, 6]
    let squares = map(nums, (n) => n * n)
    let big = filter(squares, (n) => n > 10)
    let total = reduce(big, 0, (acc, n) => acc + n)

    say("squares={squares}")
    say("big={big}, total={total}")
}
```

### Expected Output

```text
squares=[1, 4, 9, 16, 25, 36]
big=[16, 25, 36], total=77
```

## Nested Collection Mutation

A nested list can represent rows and columns. With a `var` root, you can replace one cell or add to it without changing a snapshot. Map lookup instead yields an `Option` (`V?`), so compound assignment (`m[key] += n`) is rejected at compile time; use `m[key] = (m[key] ?? 0) + n` for a counter that starts at zero.

```ochre runnable {"stdout":"grid=[[1, 7], [13, 4]]\nbefore=[[1, 2], [3, 4]]\n"}
fn main() {
    var grid = [[1, 2], [3, 4]]
    let before = grid
    grid[0][1] = 7
    grid[1][0] += 10
    say("grid={grid}")
    say("before={before}")
}
```

### Expected Output

```text
grid=[[1, 7], [13, 4]]
before=[[1, 2], [3, 4]]
```

## Common Mistakes & Compiler Diagnostics

### 1. Pushing the wrong element type

```ochre error {"diagnostic":"cannot push `Str` into `List<Int>`"}
fn main() {
    let xs = [1, 2, 3]
    let ys = push(xs, "four")
}
```

The checker points to the string argument. Here `xs` is a `List<Int>`, so append an integer, or use a separate list of strings.

### 2. Returning a non-`Bool` from `filter`

```ochre error {"diagnostic":"`filter` predicate must return `Bool`, found `Int`"}
fn main() {
    let xs = [1, 2, 3]
    let bad = filter(xs, (x) => x + 1)
}
```

A filter callback must answer yes or no. For example, use `(x) => x > 1` instead of returning the adjusted number.

## Exercise

Given `let prices = [12, 5, 25, 8, 30]`, keep only prices `>= 10`, apply a `+2` shipping fee to each, and sum the total using `filter`, `map`, and `reduce`.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"eligible=[12, 25, 30], total=73\n"}
fn main() {
    let prices = [12, 5, 25, 8, 30]
    let eligible = filter(prices, (p) => p >= 10)
    let with_shipping = map(eligible, (p) => p + 2)
    let total = reduce(with_shipping, 0, (acc, p) => acc + p)
    say("eligible={eligible}, total={total}")
}
```

</details>
