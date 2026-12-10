---
title: Dynamic data boundaries
section: specification
slug: dynamic-data
order: 5
eyebrow: Specification
description: "How to inspect decoded data before using it at a concrete type boundary."
status: working-draft
---

## SPEC-DYN-001 — Crossing the dynamic boundary

**Defined.** Parsing JSON establishes syntactic validity, not an application schema. A value extracted from dynamic data does not implicitly become a concrete type at a declaration, argument, return, or channel send. An annotation is not validation. Checked extractors such as `as_int` return a `Result`: the caller must handle a mismatch or explicitly use a fallback. They do not treat the JSON string `"4"` as the JSON number `4`.

```ochre runnable {"stdout":"4\n-1\n"}
fn main() {
    println(as_int(json_parse('4') ?? None) ?? -1)
    println(as_int(json_parse('"4"') ?? None) ?? -1)
}
```

```ochre error {"diagnostic":"type mismatch: expected `Int`, found `<dynamic>`"}
fn main() {
    let data = json_parse('"four"') ?? None
    let quantity: Int = data
    println(quantity)
}
```

See [compiler issue #12](https://github.com/ochre-sh/ochre/issues/12) for the previously accepted unchecked conversion and its alpha.7 retest.

## SPEC-DYN-002 — Checked container extraction

**Defined.** `as_map` and `as_list` check the outer container, not each key or element against an application schema. Validate nested data separately. For precision and numeric-kind boundaries, see [JSON numbers](/docs/specification/numeric#spec-num-003).
