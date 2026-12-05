---
title: Strings & Operators
section: learn
slug: strings-and-operators
order: 5
eyebrow: Learn · 05
description: Master interpolated double-quoted strings, raw single-quoted strings, string utilities, arithmetic, comparisons, and short-circuit boolean operators.
status: stable-alpha
---

A receipt needs the current price in a message, while a JSON test fixture needs every brace left alone. Use double quotes for interpolation and single quotes for raw text.

## Double-Quoted Interpolated Strings

Any `{expr}` inside `"..."` is parsed as a full Ochre expression and formatted automatically. Escape literal braces with `\{` and `\}`:

```ochre runnable {"stdout":"Ochre: 6 * 7 = 42\nEscaped braces: {not interpolated}\n"}
fn main() {
    let name = "Ochre"
    let a = 6
    let b = 7
    println("{name}: {a} * {b} = {a * b}")
    println("Escaped braces: \{not interpolated\}")
}
```

### Expected Output

```text
Ochre: 6 * 7 = 42
Escaped braces: {not interpolated}
```

Supported escape sequences inside `"..."`: `\n`, `\r`, `\t`, `\\`, `\"`, `\{`, `\}`.

## Single-Quoted Raw Strings

Single-quoted strings `'...'` leave backslashes and braces as typed. That helps with JSON, paths, and patterns:

```ochre runnable {"stdout":"{\"service\": \"billing\", \"port\": 8080}\nC:\\Users\\ada\\ochre\n"}
fn main() {
    let payload = '{"service": "billing", "port": 8080}'
    let windows_path = 'C:\Users\ada\ochre'
    println(payload)
    println(windows_path)
}
```

### Expected Output

```text
{"service": "billing", "port": 8080}
C:\Users\ada\ochre
```

## Built-in String Utilities

Ochre includes `len`, `trim`, `split`, `contains`, and `+` concatenation out of the box:

```ochre runnable {"stdout":"count=3, has_ochre=true\nfirst=rust\n"}
fn main() {
    let raw = "  rust, ochre, cranelift  "
    let cleaned = trim(raw)
    let parts = split(cleaned, ", ")
    let has_ochre = contains(cleaned, "ochre")
    println("count={len(parts)}, has_ochre={has_ochre}")
    println("first=" + parts[0])
}
```

### Expected Output

```text
count=3, has_ochre=true
first=rust
```

## Short-Circuit Logical Operators (`&&` and `||`)

Both the bytecode VM and Cranelift native AOT backend evaluate `&&` and `||` with **short-circuit semantics**: the right-hand side is never evaluated when the left-hand side already determines the result.

```ochre runnable {"stdout":"evaluated C\na=false, b=true, c=true\n"}
fn check_expensive(tag: Str) -> Bool {
    println("evaluated {tag}")
    return true
}

fn main() {
    let a = false && check_expensive("A")
    let b = true || check_expensive("B")
    let c = true && check_expensive("C")
    println("a={a}, b={b}, c={c}")
}
```

### Expected Output

```text
evaluated C
a=false, b=true, c=true
```

## Common Mistake: Using `len()` on a Non-Collection

`len()` only accepts `Str`, `List<T>`, or `Map<K, V>`. Calling `len()` on an `Int` is caught at compile time:

```ochre error {"diagnostic":"`len` expects `Str`, `List`, or `Map`, found `Int`"}
fn main() {
    let n = len(12345)
}
```

The compiler reports: `'len' expects 'Str', 'List', or 'Map', found 'Int'`. Convert with `len(str(12345))` if you want the digit count.

## Exercise

Take the string `"  alpha:beta:gamma  "`, trim whitespace, split on `":"`, and print the number of segments and the second segment.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"count=3, second=beta\n"}
fn main() {
    let input = "  alpha:beta:gamma  "
    let parts = split(trim(input), ":")
    println("count={len(parts)}, second={parts[1]}")
}
```

</details>
