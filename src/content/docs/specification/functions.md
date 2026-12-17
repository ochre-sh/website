---
title: Functions and closures
section: specification
slug: functions
order: 7
eyebrow: Specification
description: "Function returns, lexical binding, and what the draft establishes about closures."
status: working-draft
---

## SPEC-FN-001 — Parameters and results

**Defined.** A named function declares its parameters with `fn` and their types. A call supplies the declared number of arguments with compatible types. Omitting the result annotation on a block-bodied function declares a `Void` result type. An expression-bodied function (`fn twice(n: Int) => n * 2`) infers its return type from the expression unless recursive or explicitly annotated. A value-returning block function can return explicitly or use its final expression; it must not reach the end of a path without a compatible result. An explicit `return` leaves the current function, not its caller.

```ochre runnable {"stdout":"12\n"}
fn twice(n: Int) => n * 2
say(twice(6))
```

Passing `"6"` to `twice` is a type error, not an automatic string-to-integer conversion.

## SPEC-FN-002 — Closure capture

**Defined.** An arrow closure (`(n: Int) => n * factor`, or bare single-parameter `n => n * factor` when inferred from context) is a callable value. It can refer to its lexical environment and captures the values of those bindings when the closure is created. Rebinding an outer variable later does not change an already-captured value. This does not imply independent copies of shared handles such as channels.

```ochre runnable {"stdout":"6\n"}
fn main() {
    var factor = 3
    let scale = (n: Int) => n * factor
    factor = 9
    say(scale(2))
}
```

**Alpha.8 verification:** The published CLI supports both examples; closure and expression-function execution are also supported in WASM, and primitive expression functions lower to Native AOT. Do not infer native AOT closure support from CLI execution. A `Void` function with a value-producing tail expression is an implementation caveat: the type checker treats the call as `Void`, but the CLI VM and WASM can expose the tail value. This also affects explicit `-> Void` expression bodies in alpha.8 ([compiler #18](https://github.com/ochre-sh/ochre/issues/18)). Do not rely on that value; use the appropriate value return type or a genuinely Void body. See [Functions and Control Flow](/docs/learn/functions-and-control-flow).
