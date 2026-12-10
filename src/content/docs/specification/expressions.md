---
title: Expressions and evaluation order
section: specification
slug: expressions
order: 3
eyebrow: Specification
description: "Observable evaluation, short-circuiting, and the scope of evaluation-order guarantees."
status: working-draft
---

## SPEC-EXPR-001 — Grouping and precedence

**Defined.** Parentheses group an expression. Multiplicative operators bind more tightly than additive operators; an unparenthesized chain of additive operators groups from the left. Grouping says which operands belong to an operator, not which operand is evaluated first. See the [operator precedence table](/docs/reference/operators-and-precedence) for other operators.

```ochre runnable {"stdout":"7\n9\n5\n"}
fn main() {
    println(1 + 2 * 3)
    println((1 + 2) * 3)
    println(10 - 4 - 1)
}
```

## SPEC-EXPR-002 — Short-circuit expressions

**Defined.** With `&&` or `||`, evaluate the left operand first. A false left operand for `&&`, or a true left operand for `||`, determines the result without evaluating the right operand. With `??`, evaluate the fallback only for `None` or `Err`; when the left is `Some` or `Ok`, use its payload without evaluating the fallback.

```ochre runnable {"stdout":"false\ntrue\n7\n"}
fn rhs() -> Bool {
    println("Boolean right operand ran")
    return true
}

fn fallback() -> Int {
    println("fallback ran")
    return 0
}

fn main() {
    println(false && rhs())
    println(true || rhs())
    println(Some(7) ?? fallback())
}
```

**Alpha.7 verification.** The VM and deployed Playground WASM produce the output shown. Native AOT supports the Boolean short-circuit cases in isolation, but not the Option coalescing example.

## SPEC-EXPR-003 — Ordering beyond short-circuit rules

**Open question.** The draft does not yet establish a general evaluation order for effectful sibling expressions, such as call arguments, collection elements and the operands of an eager operator. Precedence is not a guarantee for those cases. Use separate statements when one effect must precede another.
