---
title: Conformance and implementation status
section: specification
slug: conformance
order: 15
eyebrow: Specification
description: "How to read verification evidence and evaluate a rule on a particular release and target."
status: working-draft
---

## Conformance and implementation status

### SPEC-CONF-001 — What conformance evidence establishes

**Defined.** A rule's status is about the intended language contract; an implementation note describes the tested release and target. A passing example verifies one case, not a proof that the target conforms for all programs. An unsupported feature is distinct from a supported feature producing the wrong result. Evidence from an unreleased development build does not change a published release's implementation status.

The [published alpha.7 release](https://github.com/ochre-sh/ochre/releases/tag/v0.1.0-alpha.7) is the baseline for this Working Draft. In case of a discrepancy, identify the rule, exact release, target, source files and expected behavior; record observed stdout, stderr, exit status, and whether the problem occurred during checking, compilation or execution. Keep pairing rule identifiers with conformance fixtures as coverage grows.

### Current verification scope

| Area | Alpha.7 evidence | Coverage boundary |
| --- | --- | --- |
| JSON numeric round trips | Original and expanded suites on CLI VM and deployed WASM | No JSON AOT support; numeric sampling is finite |
| Declaration conflicts and canonical diamonds | CLI VM and AOT; deployed WASM for single-file conflicts | No browser resolution of arbitrary local files |
| Test lifecycle and task ownership | Test isolation limitations remain visible in [issue #14](https://github.com/ochre-sh/ochre/issues/14) and [issue #15](https://github.com/ochre-sh/ochre/issues/15) | Development fixes and broader ownership/cancellation guarantees are not part of alpha.7 |

**Open question.** Which rule/target pairs will become required release checks? This draft does not declare complete target parity, formal type soundness, universal memory safety or production readiness.
