---
title: Variables, Mutability & Types
section: learn
slug: variables-mutability-and-types
order: 4
eyebrow: Learn · 04
description: Learn let vs var, local type inference, explicit type annotations, primitive types, and type conversions in Ochre.
status: stable-alpha
---

Say a retry counter should increase, but its maximum should never change during a run. Give both names, then mark only the counter as mutable. Ochre often infers a binding’s type from its first value, so write `let max_retries = 3` instead of repeating `: Int`.

## `let` (Immutable) vs `var` (Mutable)

Bindings are immutable by default using `let`. When you genuinely need to update a variable over time (such as a counter or accumulator), declare it with `var`:

```ochre runnable {"stdout":"max=3, rate=0.75, enabled=true, attempts=2\n"}
fn main() {
    let max_retries = 3          // inferred as Int (immutable)
    let rate: Float = 0.75       // explicit type annotation
    let enabled = true           // inferred as Bool

    var attempts = 0             // mutable Int
    attempts += 1
    attempts += 1

    println("max={max_retries}, rate={rate}, enabled={enabled}, attempts={attempts}")
}
```

### Expected Output

```text
max=3, rate=0.75, enabled=true, attempts=2
```

Start with `let`, then use `var` only for data you need to update. If you know JavaScript, `let` here is closer to `const` for a number, but stricter for a list: writes through an Ochre `let` binding to nested elements or fields are also rejected.

## Primitive Types

| Type | Examples | Notes |
| :--- | :--- | :--- |
| `Int` | `0`, `-42`, `1_000_000` | 64-bit signed integer; underscores allowed for readability |
| `Float` | `3.14`, `-0.5`, `1_000.25` | 64-bit IEEE-754 floating point |
| `Bool` | `true`, `false` | Boolean truth values |
| `Str` | `"hi"`, `'raw'` | UTF-8 strings (interpolated or raw) |
| `Void` | — | Returned by statements/functions with no value |

## Explicit Type Conversions

Ochre does **not** perform implicit numeric coercion between `Int` and `Float`, or between `Str` and `Int`. Choose the conversion explicitly so the reader can see it. Use `int()`, `float()`, or `str()`. In alpha.4, malformed text passed to `int()` or `float()` is a runtime error, not an `Err` value:

```ochre runnable {"stdout":"ratio=3.5, parsed=50, label=Result: 50\ntypes: Int, Float, Str\n"}
fn main() {
    let whole = 7
    let ratio = float(whole) / 2.0
    let parsed = int("42") + 8
    let label = "Result: " + str(parsed)

    println("ratio={ratio}, parsed={parsed}, label={label}")
    println("types: {type_of(whole)}, {type_of(ratio)}, {type_of(label)}")
}
```

### Expected Output

```text
ratio=3.5, parsed=50, label=Result: 50
types: Int, Float, Str
```

Try this invalid input in a terminal. `ochre check` accepts the call because the argument is a string, but `ochre run` cannot turn the string into a number. Use validated numeric input in this release.

```ochre runtime-error {"diagnostic":"cannot parse `many` as Int"}
fn main() {
    println(int("many"))
}
```

## Type Annotations for Empty Collections

When initializing an empty list `[]` or channel `channel()`, add a type annotation to make the intended element type explicit:

```ochre runnable {"stdout":"ids=[], more=[101, 102]\n"}
fn main() {
    let ids: List<Int> = []
    let updated = push(ids, 101)
    let more = push(updated, 102)
    println("ids={ids}, more={more}")
}
```

### Expected Output

```text
ids=[], more=[101, 102]
```

## Common Mistakes & Compiler Diagnostics

### 1. Reassigning a `let` binding

```ochre error {"diagnostic":"cannot assign to immutable variable `count`"}
fn main() {
    let count = 10
    count = 20
}
```

The compiler reports: `cannot assign to immutable variable 'count'` and advises declaring `count` with `var`.

### 2. Mixing `Int` and `Float` without conversion

```ochre error {"diagnostic":"cannot apply `+` to `Int` and `Float`"}
fn main() {
    let x: Int = 5
    let y: Float = 2.5
    let z = x + y
}
```

The compiler reports: `cannot apply '+' to 'Int' and 'Float'`. Convert explicitly with `float(x) + y`.

## Practical Use Case: Unit Conversion

Explicit numeric types shine in billing, physics, and metrics calculations where integer cents and floating-point percentages must never be accidentally mixed.

## Exercise

Create an immutable `price_cents: Int = 1999` and `tax_rate: Float = 0.08`. Compute the floating-point total in dollars (`(float(price_cents) / 100.0) * (1.0 + tax_rate)`) and print it.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"Subtotal: $19.99, Total: $21.589199999999998\n"}
fn main() {
    let price_cents: Int = 1999
    let tax_rate: Float = 0.08
    let dollars = float(price_cents) / 100.0
    let total = dollars * (1.0 + tax_rate)
    println("Subtotal: ${dollars}, Total: ${total}")
}
```

</details>
