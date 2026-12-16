---
title: Functions & Control Flow
section: learn
slug: functions-and-control-flow
order: 6
eyebrow: Learn · 06
description: Write typed functions, TypeScript-style closures, expression-oriented if/else, while loops, for..in ranges, and break/continue.
status: stable-alpha
---

When the same calculation appears in more than one place, put it in a function and give its inputs and output a type. Start with a named function, then choose different results with `if`, repeat work with loops, and finally pass a small function as a value.

## Return one expression

Use `=>` for a short calculation. Ochre infers the result type. Keep explicit parameter types.

```ochre runnable {"stdout":"6\n"}
fn double(n: Int) => n * 2
say(double(3))
```

## Named Functions

Declare functions with `fn`. Omit `-> ReturnType` for `Void` functions. Use explicit `return` for early exits. A final expression can also return a value when you do not need an early return:

```ochre runnable {"stdout":"0\n42\n100\n"}
fn clamp(val: Int, lo: Int, hi: Int) -> Int {
    if val < lo {
        return lo
    }
    if val > hi {
        return hi
    }
    return val
}

fn main() {
    say(clamp(-5, 0, 100))
    say(clamp(42, 0, 100))
    say(clamp(250, 0, 100))
}
```

### Expected Output

```text
0
42
100
```

## `if` / `else` as an Expression

Because `if`/`else` is an expression, you can assign its result directly to a `let` binding without declaring a temporary `var`. Both branches must produce compatible types:

```ochre runnable {"stdout":"freezing\ncool\nwarm\n"}
fn classify(temp_c: Int) -> String {
    let label = if temp_c < 0 {
        "freezing"
    } else if temp_c < 22 {
        "cool"
    } else {
        "warm"
    }
    return label
}

fn main() {
    say(classify(-3))
    say(classify(18))
    say(classify(30))
}
```

### Expected Output

```text
freezing
cool
warm
```

## Loops: `for .. in` and `while`

Iterate over exclusive integer ranges `start..end` or over `List<T>` elements with `for`, or loop conditionally with `while`. Both `break` and `continue` are supported:

```ochre runnable {"stdout":"sum=15, stopped_at=32\n"}
fn main() {
    var sum = 0
    for i in 1..6 {
        sum += i
    }

    var n = 1
    while n < 100 {
        n *= 2
        if n == 32 {
            break
        }
    }
    say("sum={sum}, stopped_at={n}")
}
```

### Expected Output

```text
sum=15, stopped_at=32
```

## TypeScript-Style Closures

Ochre supports concise arrow closures `(params) => expr` or `(params) => { ... }` that capture variables from their enclosing scope by value:

```ochre runnable {"stdout":"scaled=[3, 6, 9, 12]\n"}
fn main() {
    let factor = 3
    let scale = (x: Int) -> Int => x * factor
    let nums = [1, 2, 3, 4]
    let scaled = map(nums, (n) => scale(n))
    say("scaled={scaled}")
}
```

### Expected Output

```text
scaled=[3, 6, 9, 12]
```

## Common Mistake: Incompatible `if`/`else` Branches

```ochre error {"diagnostic":"`if` branches have incompatible types: `Int` vs `Str`"}
fn main() {
    let x = if true { 10 } else { "ten" }
}
```

The compiler reports: `'if' branches have incompatible types: 'Int' vs 'String'`.

## Practical Use Case: Guard Clauses

Early `return` guard clauses keep validation logic flat and readable instead of deeply nested `if` blocks.

## Exercise

Write a recursive function `factorial(n: Int) -> Int` and print `factorial(6)` (expected: `720`).

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"720\n"}
fn factorial(n: Int) -> Int {
    if n <= 1 {
        return 1
    }
    return n * factorial(n - 1)
}

fn main() {
    say(factorial(6))
}
```

</details>
