---
title: Program execution and termination
section: specification
slug: execution
order: 13
eyebrow: Specification
description: "What completion, requested exit, runtime errors, and test results report."
status: working-draft
---

## SPEC-EXEC-001 — Program completion

**Defined.** A conventional CLI program supplies `fn main()`. Normal completion succeeds. On the CLI VM, a fallible `main` returning `Err` reports that error and fails; returning `Ok` is successful. That entry-point behavior does not imply that all other functions' Result values are automatically reported.

## SPEC-EXEC-002 — Intentional termination

**Defined.** Where `exit(code)` is available, the code must be an integer from 0 to 255. The first valid termination request determines the outcome. The terminated execution runs no subsequent user code, including later collection callbacks. This is not a task-shutdown ordering guarantee. `exit(0)` is an intentional success; a nonzero exit does not by itself represent a runtime diagnostic.

```ochre runnable {"stdout":"ready\n"}
fn main() {
    println("ready")
    exit(0)
    println("unreachable")
}
```

**Alpha.7 verification:** The CLI process reports the requested status. Browser WASM reports a structured exit outcome and leaves the embedding host usable. Spawned tasks and HTTP handlers do not have permission to exit the host; tested attempts produced a runtime diagnostic. See [compiler #1](https://github.com/ochre-sh/ochre/issues/1). Termination behavior and target availability are separate.

## SPEC-EXEC-003 — Test discovery and outcomes

**Defined.** A test is a parameterless `test_*` function with a `Void` or `T!E` result. A file-target test run discovers tests declared in that file, not tests from its imports. Returning normally with `Void` or returning `Ok` passes. A runtime failure, returned or propagated `Err`, or any call to `exit` fails the test, including `exit(0)`.

**Alpha.7 verification:** The published CLI reports those outcomes and rejects unsupported test signatures. Direct and propagated failures were verified independently ([compiler #5](https://github.com/ochre-sh/ochre/issues/5), [compiler #7](https://github.com/ochre-sh/ochre/issues/7)). Test-runner task cleanup is a separate, unresolved contract; see [Concurrency and Task Ownership](/docs/specification/concurrency).
