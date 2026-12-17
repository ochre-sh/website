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

The [published alpha.8 release](https://github.com/ochre-sh/ochre/releases/tag/v0.1.0-alpha.8) is the baseline for this Working Draft. In case of a discrepancy, identify the rule, exact release, target, source files and expected behavior; record observed stdout, stderr, exit status, and whether the problem occurred during checking, compilation or execution. Keep pairing rule identifiers with conformance fixtures as coverage grows.

### Current verification scope

| Area | Alpha.8 evidence | Coverage boundary |
| --- | --- | --- |
| JSON numeric round trips | Original and expanded suites on CLI VM and deployed WASM | No JSON AOT support; numeric sampling is finite |
| Edition 2026 modules, declaration conflicts and duplicate struct fields | CLI VM, LSP, AOT, and deployed WASM for single-file checks; public registry packages verified with SHA-256 | No browser resolution of local or registry files |
| Test lifecycle and task ownership | Cooperative cancellation and nested-task cleanup verified in `ochre test` ([issue #14](https://github.com/ochre-sh/ochre/issues/14), [issue #15](https://github.com/ochre-sh/ochre/issues/15)) | General structured-concurrency ownership in `ochre run` remains an open question |

**Open question.** Which rule/target pairs will become required release checks? This draft does not declare complete target parity, formal type soundness, universal memory safety or production readiness.
