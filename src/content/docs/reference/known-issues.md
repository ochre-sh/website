---
title: Known Issues in alpha.7
section: reference
slug: known-issues
order: 9
eyebrow: Reference · 09
description: Documented boundaries and unresolved behavior in Ochre v0.1.0-alpha.7.
status: experimental
---

These observations apply specifically to [v0.1.0-alpha.7](https://github.com/ochre-sh/ochre/releases/tag/v0.1.0-alpha.7). They are not features or guarantees. Check the [Ochre issue tracker](https://github.com/ochre-sh/ochre/issues) before filing a report.

Use `ochre --version` to identify your executable. Save each example as a separate `.och` file. Unless specified otherwise, run `ochre check repro.och` followed by `ochre run repro.och`.

## Dynamic JSON values require explicit checked extraction

`json_parse` returns a dynamically typed JSON value wrapped in `Result`. Starting in `v0.1.0-alpha.7`, implicit conversions from dynamic values into concrete static types (such as `let n: Int = raw`, `send(ch_int, raw)`, or `List<Int>`) are rejected at compile time.

Use the checked dynamic-value extractors (`as_int`, `as_float`, `as_str`, `as_bool`, `as_list`, `as_map`) from the [standard library](/docs/reference/stdlib#checked-dynamic-value-extraction). Note that `as_list` and `as_map` validate only the outer container shape; nested elements remain dynamic until extracted.

## JSON numeric boundaries

Finite IEEE 754 binary64 `Float` values (including signed zero `-0.0`) round-trip bit-exactly through `json_stringify` and `json_parse`. Non-finite floats (`NaN`, `Infinity`, `-Infinity`) intentionally serialize to JSON `null` (lossy). JSON integers within signed 64-bit `Int` range (`i64::MIN..=i64::MAX`) stay `Int`; wider JSON integers fall back to `Float` (53-bit significand, lossy) — encode >64-bit identifiers as strings.

## Native float display notation for extreme magnitudes

Native AOT (`ochre build`) uses shortest round-trip formatting matching VM output for whole-valued floats (`2.0`, `0.0`, `-0.0`), `inf`, `-inf`, `NaN`, and ordinary decimals (`1.123456789012345`). Very small (`< 1e-4`) or very large (`>= 1e6`) floats may print in scientific notation (`1e-05`) in native AOT whereas the VM prints fixed decimal notation.

**Workaround:** Do not compare extreme-magnitude float output strings byte-for-byte between VM and native AOT without normalizing notation.
