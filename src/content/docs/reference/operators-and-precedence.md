---
title: Operators & Precedence
section: reference
slug: operators-and-precedence
order: 3
eyebrow: Reference · 03
description: Complete operator precedence table, associativity, short-circuit rules, and compound assignment semantics in Ochre.
status: stable-alpha
---

Operators are listed from **highest precedence** (tightest binding) to **lowest precedence**. Keep explicit parentheses where they express intent. The formatter preserved the grouping in the examples tested for this release.

## Precedence Table

| Level | Operators | Description | Associativity |
| :---: | :--- | :--- | :--- |
| 1 | `(...)`, `f(...)`, `a.b`, `a[i]`, `e?` | Grouping, call, field access, indexing, try propagation | Left-to-right |
| 2 | `-x`, `!x` | Unary negation (`Int`/`Float`), logical NOT (`Bool`) | Right-to-left |
| 3 | `*`, `/`, `%` | Multiplication, division, remainder | Left-to-right |
| 4 | `+`, `-` | Addition / `String` concatenation, subtraction | Left-to-right |
| 5 | `..` | Exclusive integer range (`start..end`) | Non-associative |
| 6 | `<`, `<=`, `>`, `>=` | Ordering comparison (`Int`, `Float`, `String`) | Left-to-right |
| 7 | `==`, `!=` | Equality / inequality (matching types) | Left-to-right |
| 8 | `&&` | Short-circuit logical AND (`Bool`) | Left-to-right |
| 9 | `\|\|` | Short-circuit logical OR (`Bool`) | Left-to-right |
| 10 | `??` | Fallback coalescing (`Option`/`Result`) | Left-to-right |
| 11 | `=`, `+=`, `-=`, `*=`, `/=` | Assignment & compound assignment (statements) | Statement |

## Operator Rules

- **No implicit numeric coercion:** `Int + Float` is a compile-time error. Use `float(a) + b` or `a + int(b)`.
- **String concatenation:** `+` concatenates `String + String`, returning `String`.
- **Short-circuit behavior:** The right-hand operand is skipped when the left-hand side determines the result across VM, Cranelift AOT, and WASM.
- **Compound assignments (`+=`, `-=`, `*=`, `/=`):** Valid on `Int` and `Float` targets (including nested `var` indices/fields like `rows[i][j] += 5`). Tested nested list/field writes evaluate each object and index expression on the left-hand side once. Compound assignment on `Map` indexing (`m[k] += n`) is rejected at compile time because map lookup yields an `Option` (`V?`); update explicitly with `m[k] = (m[k] ?? default) + n`.

```ochre runnable {"stdout":"a=9, b=7, c=7\n"}
fn main() {
    let a = (1 + 2) * 3
    let b = 1 + 2 * 3
    let c = 10 - (4 - 1)
    say("a={a}, b={b}, c={c}")
}
```

When chaining fallbacks, use `primary ?? (backup ?? default)` if both `primary` and `backup` are optional. Without the parentheses, the second `??` can operate on an already unwrapped value.

### Expected Output

```text
a=9, b=7, c=7
```
