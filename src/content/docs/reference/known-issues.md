---
title: Known Issues and Compatibility
section: reference
slug: known-issues
order: 9
eyebrow: Reference · 09
description: Documented boundaries and unresolved behavior in Ochre v0.1.0-alpha.8.
status: experimental
---

These notes include behavior inherited from alpha.7. See the [migration guide](/docs/learn/migrate) for changes.

Use `ochre --version` to identify your executable. Save each example as a separate `.och` file. Unless specified otherwise, run `ochre check repro.och` followed by `ochre run repro.och`.

## Explicit Void bodies can expose a value

In alpha.8, an explicit `Void` expression body can pass the checker but produce a value in the CLI VM and browser WASM ([compiler #18](https://github.com/ochre-sh/ochre/issues/18)). This example reproduces the current behavior, rather than recommended code:

```ochre runnable {"stdout":"4\n"}
fn f() -> Void => 4
say(f())
```

The checker still treats the function result as `Void`; an assignment of the call to `Int` is rejected. The native compiler rejects printing the Void result. **Workaround:** declare or infer a value return type for a value-producing body, or write a genuinely Void body and do not observe its result.

## Dynamic JSON values require explicit checked extraction

`json_parse` returns a dynamically typed JSON value wrapped in `Result`. Starting in `v0.1.0-alpha.7`, implicit conversions from dynamic values into concrete static types (such as `let n: Int = raw`, `send(ch_int, raw)`, or `List<Int>`) are rejected at compile time.

Use the checked dynamic-value extractors (`as_int`, `as_float`, `as_str`, `as_bool`, `as_list`, `as_map`) from the [standard library](/docs/reference/stdlib#checked-dynamic-value-extraction). Note that `as_list` and `as_map` validate only the outer container shape; nested elements remain dynamic until extracted.

## JSON numeric boundaries

Finite IEEE 754 binary64 `Float` values (including signed zero `-0.0`) round-trip bit-exactly through `json_stringify` and `json_parse`. Non-finite floats (`NaN`, `Infinity`, `-Infinity`) intentionally serialize to JSON `null` (lossy). JSON integers within signed 64-bit `Int` range (`i64::MIN..=i64::MAX`) stay `Int`; wider JSON integers fall back to `Float` (53-bit significand, lossy) — encode >64-bit identifiers as strings.

## Native float display notation for extreme magnitudes

Native AOT (`ochre build`) uses shortest round-trip formatting matching VM output for whole-valued floats (`2.0`, `0.0`, `-0.0`), `inf`, `-inf`, `NaN`, and ordinary decimals (`1.123456789012345`). Very small (`< 1e-4`) or very large (`>= 1e6`) floats may print in scientific notation (`1e-05`) in native AOT whereas the VM prints fixed decimal notation.

**Workaround:** Do not compare extreme-magnitude float output strings byte-for-byte between VM and native AOT without normalizing notation.
