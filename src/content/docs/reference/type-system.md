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
| `Str` | UTF-8 string |
| `Void` | Unit type for statements / functions without a return value |
| `List<T>` | Homogeneous Copy-on-Write dynamic array |
| `Map<K, V>` | Homogeneous Copy-on-Write ordered map; indexing returns `V?` |
| `T?` | `Option<T>` (`Some(T)` or `None`) |
| `T!E` | `Result<T, E>` (`Ok(T)` or `Err(E)`) |
| `Task<T>` | Handle returned by `spawn { ... }`; `join(task)` yields `T` |
| `Channel<T>` | Typed thread-safe queue; `send(ch, T)` and `recv(ch) -> T?` |
| `StructName` | User-defined nominal struct type |
| `EnumName` | User-defined nominal tagged enum type |
| `fn(P1, ...) -> R` | Function / closure type |

## Polymorphic Built-ins

Polymorphic built-in functions (`push`, `map`, `filter`, `reduce`, `len`, `contains`, `keys`, `send`, `recv`, `close`, `join`, `http_serve`, `int`, `float`) use type rules that infer or check relationships between arguments and results. This release rejects the following forms in tested cases:

- A list element does not match the list type, even through a tested alias (`let f = push; f([1, 2], "x")`).
- An incompatible value is inserted into an explicitly typed empty list (`let xs: List<Int> = []; push(xs, "x")`).

The checker can infer contextual parameter types for supported closure calls, such as `map`. The checker/runtime mismatch for numeric map keys and the unspecialized-channel alias case are [known issues](/docs/reference/known-issues).

## `Task<T>` Inference Rules

For `spawn { ... }`:
1. Both explicit `return expr` statements and a trailing tail expression contribute to the inferred `T`.
2. The checker tries to infer `Task<T>` from compatible return paths. Some exhaustive branches are still [misdiagnosed as fallthrough](/docs/reference/known-issues#exhaustive-task-and-function-returns-can-look-like-fallthrough).
3. If two return paths produce incompatible types (e.g., `Int` vs `Str`), the checker emits a compile-time error.
4. If one branch returns a value (`Int`) while another path falls through without returning (`Void`), the checker emits a compile-time error.
5. Nested `spawn` blocks maintain isolated return contexts.

## Deep Immutability (`let` vs `var`)

- `let` bindings disallow reassignment **and** nested field/index mutations (`xs[0] = 1`, `rows[0][1] = 2`, `p.x = 3`).
- `var` bindings allow reassignment and nested mutation, with Copy-on-Write snapshot behavior for the supported collection and field mutations.
- Assigning into a non-variable temporary expression (`[1, 2][0] = 9`) is rejected at compile time.

## Dynamic JSON Boundary (`json_parse`)

Because JSON schemas are not known at compile time, `json_parse(raw: Str)` returns `Any!Str`. When unwrapped (`let data = json_parse(raw) ?? #{}`), dynamic JSON values can be indexed. Do not treat an annotation on a dynamic value as schema validation; check that the data has the shape your application expects.
