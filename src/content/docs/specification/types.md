---
title: Types and inference
section: specification
slug: types
order: 4
eyebrow: Specification
description: "Static type checking, homogeneous collections, and where evidence is needed for inference."
status: working-draft
---

## SPEC-TYPE-001 — Annotations and inferred types

**Defined.** A type annotation constrains a binding's initializer. Omitting it lets the checker infer a type from the initializer and available context. An explicit collection annotation can supply the element type of an empty literal. Mutability is not permission to assign a value of an incompatible type.

```ochre runnable {"stdout":"1\n"}
fn main() {
    let scores: List<Int> = []
    let updated = push(scores, 9)
    println(len(updated))
}
```

## SPEC-TYPE-002 — Homogeneous collections

**Defined.** A `List<T>` contains elements of one element type. In a `Map<K, V>`, keys and values are each subject to their own type constraint. One type may itself represent multiple variants; for example, a `List<Int?>` can hold `Some(5)` and `None`. For runtime key representation and `keys`, see the [type-system reference](/docs/reference/type-system).

```ochre error {"diagnostic":"cannot push `Str` into `List<Int>`"}
fn main() {
    let xs: List<Int> = []
    push(xs, "nine")
}
```

## SPEC-TYPE-003 — Contextual inference limits

**Experimental.** Supported calls such as `map` can supply context for an unannotated closure parameter. This is not a promise to infer an arbitrary generic function or specialize all higher-order built-ins through aliases. Annotate at the boundary if local context does not determine the intended type. [Dynamic extraction](/docs/specification/dynamic-data) is a separate operation, not an inference shortcut.
