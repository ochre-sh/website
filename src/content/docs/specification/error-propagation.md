---
title: Option, Result and error propagation
section: specification
slug: error-propagation
order: 9
eyebrow: Specification
description: "How explicit absence and errors cross expression and function boundaries."
status: working-draft
---

## SPEC-ERR-001 — Absence and failure

**Defined.** `T?` denotes an optional value, either `Some(value)` or `None`. `T!E` denotes a result, either `Ok(value)` or `Err(error)`. A `match` can inspect the case and bind its payload. For these types, `??` yields the success payload when present and evaluates the fallback only on `None` or `Err`. A fallback must be compatible with the success type; it does not catch runtime diagnostics.

## SPEC-ERR-002 — Propagation with postfix `?`

**Defined.** `?` unwraps `Some` or `Ok` and continues evaluation. On `None` or `Err`, it exits the enclosing function with that unsuccessful result rather than evaluating later code. The function must return the corresponding optional or result type; a propagated error payload must match the function's error type, but the success types may differ.

```ochre runnable {"stdout":"missing\n"}
fn lookup() -> Int!Str { return Err("missing") }
fn describe() -> Str!Str {
    let n = lookup()?
    return Ok(str(n))
}
fn main() {
    println(match describe() {
        Ok(value) => value,
        Err(reason) => reason,
    })
}
```

Calling `lookup()?` in a function returning plain `Int` is a type error even when a particular call would succeed.

**Alpha.7 verification:** The published CLI runs the example and rejects incompatible propagation. See [Option and Result](/docs/learn/option-and-result). The native AOT subset does not provide general Option/Result parity.
