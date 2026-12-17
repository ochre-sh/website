---
title: Language Specification
section: specification
slug: introduction
order: 1
eyebrow: Specification
description: "Working Draft for the published version of Ochre: observable rules, supported targets, and open questions."
status: working-draft
---

## What this draft describes

This specification describes the observable behavior of the published release identified above. It does not describe unreleased changes. “Working Draft” means the rules may change as Ochre evolves; it is not a promise of permanent compatibility.

- **Learn** teaches the language.
- **Guides** demonstrate practical applications.
- **Reference** documents syntax and APIs.
- **Specification** defines intended language semantics and observable behavior.
- **Internals** explains implementation details.

## How to read a rule

| Status | Meaning |
| --- | --- |
| Defined | Intended behavior already established by published language decisions or documentation. |
| Experimental | Current intent or behavior is still subject to change. |
| Unspecified | Programs cannot rely on a particular observable result. An implementation may provide one. |
| Open question | A decision is pending. Observed behavior is not the proposed contract. |

Implementation verification is separate. A product test can establish that an example behaved as expected on a particular release and target, not that every valid program does. Conversely, a defined rule can have a known implementation gap. Stable identifiers such as `SPEC-TYPE-001` link to individual rules so wording can evolve without breaking references. Executable examples are distinguished from illustrative grammar and prose.

## Chapters

2. [Lexical structure and grammar](/docs/specification/lexical-structure)
3. [Expressions and evaluation order](/docs/specification/expressions)
4. [Types and inference](/docs/specification/types)
5. [Dynamic data boundaries](/docs/specification/dynamic-data)
6. [Value semantics and mutation](/docs/specification/value-semantics)
7. [Functions and closures](/docs/specification/functions)
8. [Control flow](/docs/specification/control-flow)
9. [Option, Result and error propagation](/docs/specification/error-propagation)
10. [Numeric semantics](/docs/specification/numeric)
11. [Concurrency and task ownership](/docs/specification/concurrency)
12. [Modules and declaration resolution](/docs/specification/modules)
13. [Program execution and termination](/docs/specification/execution)
14. [Target capabilities](/docs/specification/targets)
15. [Conformance and implementation status](/docs/specification/conformance)

## Decisions still open

The draft does not yet settle [general task ownership outside `ochre test`](/docs/specification/concurrency), all [expression evaluation-order exceptions](/docs/specification/expressions), [integer overflow policy](/docs/specification/numeric), or collision rules not yet specified in [declaration resolution](/docs/specification/modules). See [Conformance and implementation status](/docs/specification/conformance) for the release-evidence and target boundaries.

The chapter organization takes inspiration from the [Go language specification](https://go.dev/ref/spec); Ochre's rules are its own.
