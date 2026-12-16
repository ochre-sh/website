---
title: Language Syntax
section: reference
slug: syntax
order: 1
eyebrow: Reference · 01
description: Syntax reference for this Ochre release — keywords, comments, literals, declarations, statements, expressions, and patterns.
status: stable-alpha
---

This page summarizes the lexical and syntactic forms in the documented release.

## Comments & Whitespace

- Single-line comments: `// comment to end of line`
- Block comments (nesting supported): `/* outer /* inner */ outer */`
- Semicolons (`;`) are optional when statements are separated by a newline, and **required** when placing multiple statements on the same line. Function calls always require parentheses (e.g., `float(input("..."))`, not `float input("...")`). `ochre fmt` preserves `//` and inline `/* */` comments, grouping parentheses, and raw strings.

## Reserved Keywords

| Category | Keywords |
| :--- | :--- |
| Declarations | `fn`, `let`, `var`, `struct`, `enum`, `impl`, `import` |
| Control Flow | `if`, `else`, `match`, `while`, `for`, `in`, `return`, `break`, `continue` |
| Concurrency | `spawn` |
| Literals & Constructors | `true`, `false`, `Some`, `None`, `Ok`, `Err` |

## Literals

| Kind | Syntax Examples |
| :--- | :--- |
| Integer | `0`, `42`, `1_000_000`, `-9223372036854775808` (64-bit signed) |
| Float | `3.14`, `0.5`, `1_000.25` (leading digit required; no exponent literal syntax yet) |
| Boolean | `true`, `false` |
| Interpolated String | `"hello {name}"`, `"escaped \{brace\} \n \t \\ \""` |
| Raw String | `'{"a": 1}'`, `'C:\path\no\escapes'` |
| List | `[]`, `[1, 2, 3]` |
| Map | `#{}`, `#{ "k": 1, "m": 2 }` |
| Struct Literal | `Point { x: 1, y: 2 }` |
| Enum Variant | `Color.Red`, `Role.Member(3)` |

## Top-Level Items

```text
import "<relative-path.och>"
import "@dependency"
import "team" as staff
from "team" import Member, create
export fn size() => 3

struct Name {
    field: Type,
    role: String = "Member",
}

enum Name {
    UnitVariant,
    TupleVariant(Type1, Type2),
}

impl StructName {
    fn method(self, param: Type) -> ReturnType { ... }
}

fn name(param: Type) -> ReturnType { ... }
fn double(n: Int) => n * 2
test "double a number" { assert(double(2) == 4) }
```

## Statements & Expressions

- Variable bindings: `let x = expr`, `let x: Type = expr`, `var x = expr`
- Assignments: `x = v`, `x += v`, `x -= v`, `x *= v`, `x /= v` (also nested `a[i].b[j] = v`)
- Loops: `while cond { ... }`, `for x in iter { ... }`, `for index, value in items { ... }`, `break`, `continue`
- Closures: `() => expr`, `(x) => expr`, `(x: Int, y: Int) -> Int => { ... }`
- Ranges: `start..end` (exclusive upper bound)
- Branching: `if cond { ... } else if cond2 { ... } else { ... }`
- Pattern matching: `match scrutinee { Pattern => expr, ... }`
- Concurrency: `spawn { ... }`

## Patterns (in `match`)

| Pattern | Matches |
| :--- | :--- |
| `_` | Wildcard (matches anything, binds nothing) |
| `ident` | Catch-all binding (binds matched value to `ident`) |
| `42`, `true`, `"ok"` | Literal `Int`, `Bool`, or `String` |
| `Some(x)` / `None` | `Option` variants |
| `Ok(v)` / `Err(e)` | `Result` variants |
| `Enum.Variant` / `Enum.Variant(a, b)` | Enum variants and payload bindings |
