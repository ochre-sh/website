---
title: Known Issues in alpha.6
section: reference
slug: known-issues
order: 9
eyebrow: Reference · 09
description: Reproductions and workarounds for unresolved behavior in Ochre v0.1.0-alpha.6.
status: experimental
---

These observations apply specifically to [v0.1.0-alpha.6](https://github.com/ochre-sh/ochre/releases/tag/v0.1.0-alpha.6). They are not features or guarantees. Check the [Ochre issue tracker](https://github.com/ochre-sh/ochre/issues) before filing a report.

Use `ochre --version` to identify your executable. Save each example as a separate `.och` file. Unless specified otherwise, run `ochre check repro.och` followed by `ochre run repro.och`.

## Type annotations on `Any` do not validate at runtime

`json_parse` returns `Any!Str`. Assigning an `Any` value to a statically typed binding (such as `let n: Int = raw`) satisfies the static type checker, but does **not** perform a runtime type check.

**Workaround:** Use the checked dynamic-value extractors (`as_int`, `as_float`, `as_str`, `as_bool`, `as_list`, `as_map`) from the [standard library](/docs/reference/stdlib#checked-dynamic-value-extraction) before trusting values parsed from external JSON.

## Native float display notation for extreme magnitudes

Native AOT (`ochre build`) uses shortest round-trip formatting matching VM output for whole-valued floats (`2.0`, `0.0`, `-0.0`), `inf`, `-inf`, `NaN`, and ordinary decimals (`1.123456789012345`). Very small (`< 1e-4`) or very large (`>= 1e6`) floats may print in scientific notation (`1e-05`) in native AOT whereas the VM prints fixed decimal notation.

**Workaround:** Do not compare extreme-magnitude float output strings byte-for-byte between VM and native AOT without normalizing notation.
