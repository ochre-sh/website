---
title: Five-minute interactive tour
section: learn
slug: five-minute-tour
order: 2
eyebrow: Learn · 02
description: Run and edit four short programs that build toward a juice order quote. No installation required.
status: stable-alpha
---

You run a juice stand and want to quote a bottle order. Start with one number, then add a discount, a menu lookup and a stock snapshot. Each example runs on its own: **Run** it first, then try the small edit and run it again. **Reset** restores the original example.

## 1. Print a price

A script can start with a single line. `println` writes a line of output. Use `let` to give a value a name. Put `{name}` inside a double-quoted string to insert that value. This keeps the calculation separate from its display.

```ochre runnable {"stdout":"One bottle: GHS 12\n"}
let bottle_price = 12
println("One bottle: GHS {bottle_price}")
```

**Try it:** Change `12` to `15`. The output should change from `One bottle: GHS 12` to `One bottle: GHS 15`.

## 2. Calculate a quantity discount

The remaining examples group the steps inside `fn main()`. Ochre calls this function automatically.

`var` is for a value you need to change. `if` runs a block only when its condition is true. Here the discount is subtracted from the total, not from the price of each bottle.

```ochre runnable {"stdout":"Pay GHS 33\n"}
fn main() {
    let quantity = 3
    var total = quantity * 12
    if quantity >= 3 {
        total -= 3
    }
    println("Pay GHS {total}")
}
```

**Try it:** Change the quantity to `2`. The initial output is `Pay GHS 33`; it should become `Pay GHS 24`. Try changing `var total` to `let total` and reading the diagnostic. Change it back before moving on.

## 3. Look up an item that may be missing

A map stores values by key. Looking up a key returns something that can hold a value or be empty; the [Option chapter](/docs/learn/option-and-result) calls that `T?`. Read `a ?? b` as “use what is inside `a`, or use `b` if nothing is there.”

```ochre runnable {"stdout":"Not on today's menu\n"}
fn main() {
    let prices = #{"mango": 12, "lime": 10}
    let flavor = "pineapple"
    let price = prices[flavor] ?? -1
    if price == -1 {
        println("Not on today's menu")
    } else {
        println("{flavor}: GHS {price}")
    }
}
```

**Try it:** Change `"pineapple"` to `"lime"`. The output should change from `Not on today's menu` to `lime: GHS 10`. This example uses `-1` as a marker because the menu never has negative prices. Later, use [`match`](/docs/learn/pattern-matching) to handle missing values without a marker.

## 4. Keep yesterday's stock intact

A list holds values in order. Index `0` selects the first item. When you update the current list, the saved value keeps its old contents. You don't need to make a manual copy.

```ochre runnable {"stdout":"Before: [8, 6]\nAfter:  [5, 6]\n"}
fn main() {
    var current = [8, 6]
    let before_order = current
    current[0] -= 3
    println("Before: {before_order}")
    println("After:  {current}")
}
```

**Try it:** Change index `0` to `1`. The `Before` line stays `[8, 6]`. The `After` line changes from `[5, 6]` to `[8, 3]`.

## Keep going

[Install Ochre and run a local file](/docs/learn/installation-and-first-program), or stay in the browser and learn [variables and types](/docs/learn/variables-mutability-and-types). If a Run button stays on **Loading…**, you can still copy the example into the CLI and run it there.
