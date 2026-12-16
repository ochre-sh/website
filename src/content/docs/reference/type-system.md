---
title: Type System
section: reference
slug: type-system
order: 2
eyebrow: Reference · 02
description: Reference for Ochre's static type system — primitives, generics, Option/Result, Task/Channel, function types, deep immutability, and dynamic JSON interop.
status: stable-alpha
---

Ochre normally checks types before execution or code generation. See [Known Issues](/docs/reference/known-issues) for cases where the checker and runtime disagree.

## Built-in Types

| Syntax | Description |
| :--- | :--- |
| `Int` | 64-bit signed integer |
| `Float` | 64-bit IEEE-754 floating-point number |
| `Bool` | Boolean (`true` / `false`) |
| `String` | UTF-8 string |
| `Void` | Unit type for statements / functions without a return value |
| `List<T>` | Homogeneous Copy-on-Write dynamic array |
| `Map<K, V>` | Homogeneous Copy-on-Write ordered map; indexing returns `V?`; keys are stored as strings at runtime and `keys(m)` returns `List<String>` |
| `T?` | `Option<T>` (`Some(T)` or `None`) |
| `T!E` | `Result<T, E>` (`Ok(T)` or `Err(E)`) |
| `Task<T>` | Handle returned by `spawn { ... }`; `join(task)` yields `T` |
| `Channel<T>` | Invariant typed thread-safe queue; `send(ch, T)` and `recv(ch) -> T?` |
| `StructName` | User-defined nominal struct type |
| `EnumName` | User-defined nominal tagged enum type |
| `fn(P1, ...) -> R` | Inferred function / closure type (conceptual notation; not yet supported as a source-level type annotation) |

## Polymorphic Built-ins & Generic Invariance

Polymorphic built-in functions (`push`, `map`, `filter`, `reduce`, `len`, `contains`, `keys`, `channel`, `send`, `recv`, `close`, `join`, `http_serve`, `int`, `float`) use inference variables and invariant generic unification to enforce relationships between arguments and results:

- A list element must match the list type, even through aliases (`let f = push; f([1, 2], "x")`) or empty lists (`let xs: List<Int> = []; push(xs, "x")`).
- Unannotated `channel()` bindings specialize invariantly on first constraint; aliasing the same channel as both `Channel<Int>` and `Channel<String>` is rejected at compile time.
- `keys(map)` always returns `List<String>`, matching the runtime stringified map key representation.
- Compound assignment (`+=`, `-=`, `*=`, `/=`) on `Map` indexing is rejected at compile time because map indexing yields `V?`; update explicitly with `m[k] = (m[k] ?? default) + delta`.

## Control Flow, Closures & `Task<T>` Inference

1. **Exhaustive returns:** Functions, closures, and `spawn` blocks unify all reachable `return` statements, `?` propagation exits, and tail expressions. Exhaustive `if`/`else` chains and exhaustive `match` expressions where every branch returns satisfy a non-`Void` return type without needing an unreachable trailing `return`.
2. **Closures:** Both annotated (`(x: Int) -> Int => { return x + 1 }`) and unannotated closures support explicit `return` statements and capture outer variables **by value**.
3. **Task propagation (`?`):** Using `?` inside `spawn { ... }` contributes its propagated `Option` or `Result` type to the task's inferred `Task<T>`. Propagating a `Result` or `Option` into an incompatible `Task<T>` is rejected at compile time.
4. **Loop isolation:** `spawn` blocks and closures establish independent control-flow boundaries; `break` and `continue` cannot target loops outside the task or closure.
5. **Pattern matching exhaustiveness:** All `Enum`, `Option`, and `Result` matches, as well as any value-producing match on `Bool`, `Int`, `String`, or other types, must be exhaustive (`true`/`false` for `Bool`, all variants for enums, or a `_` wildcard arm).
6. **Entrypoints (`fn main`):** `main` takes no parameters (use `args()` for CLI arguments) and must return `Void` or a `Result` (`T!E`). In the CLI VM, returning `Err(e)` prints `Error: <e>` to stderr and exits with status `1`.

## Deep Immutability (`let` vs `var`)

- `let` bindings disallow reassignment **and** nested field/index mutations (`xs[0] = 1`, `rows[0][1] = 2`, `p.x = 3`).
- `var` bindings allow reassignment and nested mutation, with Copy-on-Write snapshot behavior for the supported collection and field mutations.
- Assigning into a non-variable temporary expression (`[1, 2][0] = 9`) is rejected at compile time.

## Dynamic JSON Boundary (`json_parse`)

Because JSON schemas are not known at compile time, `json_parse(raw: String)` returns `Any!String`. When unwrapped (`let data = json_parse(raw) ?? #{}`), dynamic JSON values can be indexed. Do not treat an annotation on a dynamic value as schema validation; check that the data has the shape your application expects.
