---
title: Numeric semantics
section: specification
slug: numeric
order: 10
eyebrow: Specification
description: "Integer and Float behavior, rounding, and loss boundaries at JSON interchange."
status: working-draft
---

## Numbers and arithmetic

### SPEC-NUM-001 — Integer arithmetic

**Defined.** `Int` represents signed 64-bit integers. Integer division truncates toward zero; the remainder has the sign of the dividend when nonzero. A zero divisor is a runtime error for either operation. A division or remainder of the minimum `Int` by `-1` is also a runtime error, including where the mathematical remainder would be zero.

```ochre runnable {"stdout":"-2\n-1\n"}
fn main() {
    println(-7 / 3)
    println(-7 % 3)
}
```

**Alpha.7 implementation:** This division/remainder policy is documented in the [target matrix](/docs/reference/compatibility-matrix). The release tests verify the documented error paths in CLI VM and native AOT. **Open question:** Should wrapping for other overflowing integer operations, observed for addition in the prior verification, become a normative rule? Do not depend on overflow as a checked computation.

### SPEC-NUM-002 — Float values and comparisons

**Defined.** `Float` is binary64. Float division and remainder can produce infinities or NaN rather than integer-style division errors. An ordered comparison with NaN is false; `NaN == NaN` is false and `NaN != NaN` is true. These rules concern numeric results, not the string spelling of floats.

**Alpha.7 implementation:** IEEE comparison behavior was independently verified in CLI VM, AOT, and Playground WASM for NaN, finite values and infinities. See [Operators](/docs/reference/operators-and-precedence) and the [target matrix](/docs/reference/compatibility-matrix). **Unspecified:** Target-independent textual formatting of large or small floats is not guaranteed.

### SPEC-NUM-003 — JSON numbers

**Defined.** When serialized by `json_stringify` and read back by `json_parse`, finite `Float` values round-trip to the same binary64 bits, including negative zero. This is a round-trip promise, not arbitrary-precision decimal arithmetic. Nonfinite floats serialize as JSON `null`. Integer tokens outside the signed 64-bit range can fall back to `Float` and lose precision; floating-point tokens outside finite range may be rejected.

```ochre runnable {"stdout":"-0.0\nnull\n"}
fn main() {
    let original = json_stringify(-0.0)
    println(json_stringify(json_parse(original) ?? None))
    println(json_stringify(1.0 / 0.0))
}
```

**Alpha.7 implementation:** CLI VM and deployed WASM passed the 1,500 original finite round trips, the 1,610-decimal binary64 oracle and additional signed-zero, subnormal, extreme, and nested cases. See [compiler issue #6](https://github.com/ochre-sh/ochre/issues/6) and the [stdlib reference](/docs/reference/stdlib).
