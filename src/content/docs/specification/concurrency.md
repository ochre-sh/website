---
title: Concurrency and task ownership
section: specification
slug: concurrency
order: 11
eyebrow: Specification
description: "Typed channels, current task behavior, and unresolved ownership policy."
status: working-draft
---

## SPEC-CONC-001 — Typed channel communication

**Defined.** A `Channel<T>` transports values of its element type. All aliases of a channel refer to the same channel; they cannot declare conflicting element types. `recv` waits for a message or closure: it returns `Some(value)` for a queued item and `None` when the channel is closed and drained. Closing does not discard queued messages. Sending to a closed channel is a runtime error.

```ochre cli {"stdout":"42\n0\n"}
let messages: Channel<Int> = channel()
send(messages, 42)
close(messages)
say(recv(messages) ?? 0)
say(recv(messages) ?? 0)
```

For example, `send(messages, "42")` is invalid for `Channel<Int>`.

## SPEC-CONC-002 — Task handles

**Experimental.** `spawn` starts work and supplies a `Task<T>` handle. For a normally completing worker, a corresponding `join` can wait for and retrieve its result of type `T`. The order in which runnable tasks run is **Unspecified**.

**Alpha.8 verification:** Typed channel exchange and finite task joins were exercised on the CLI bytecode VM. These concurrency operations are outside the published AOT and browser WASM capabilities. See [Concurrency and Channels](/docs/learn/concurrency-and-channels).

## SPEC-CONC-003 — Ownership and test-runner cleanup

**Defined (for `ochre test`); Open question (general `ochre run`).** Under `ochre test`, every task spawned directly or transitively inside a test inherits a shared execution context. Returning from a test with unjoined tasks—including nested tasks whose direct parent was joined—triggers cooperative cancellation across `recv`, `sleep`, `join`, and VM loop/call safepoints with a 2-second teardown grace period, preserving primary test failure diagnostics and failing the test with a `[leaked-task]` diagnostic where applicable. If a task does not stop within the grace period, the runner reports that failure. Cooperative cancellation does not guarantee interruption of arbitrary host operations or reversal of external side effects. Ordinary `ochre run` does not enforce test-style leaked-task failure; a general structured-concurrency ownership contract remains an open question.

**Alpha.8 verification:** Cooperative cancellation and nested-task cleanup in `ochre test` resolve [compiler #14](https://github.com/ochre-sh/ochre/issues/14) and [compiler #15](https://github.com/ochre-sh/ochre/issues/15) on the CLI VM.
