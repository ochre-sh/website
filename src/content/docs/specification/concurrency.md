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
fn main() {
    let messages: Channel<Int> = channel()
    send(messages, 42)
    close(messages)
    println(recv(messages) ?? 0)
    println(recv(messages) ?? 0)
}
```

For example, `send(messages, "42")` is invalid for `Channel<Int>`.

## SPEC-CONC-002 — Task handles

**Experimental.** `spawn` starts work and supplies a `Task<T>` handle. For a normally completing worker, a corresponding `join` can wait for and retrieve its result of type `T`. The order in which runnable tasks run is **Unspecified**.

**Alpha.7 verification:** Typed channel exchange and finite task joins were exercised on the CLI bytecode VM. These concurrency operations are outside the published AOT and browser WASM capabilities. See [Concurrency and Channels](/docs/learn/concurrency-and-channels).

## SPEC-CONC-003 — Ownership and cleanup

**Open question.** A general contract for ownership of nested tasks, cancellation of blocked work, repeated joins, and cleanup at enclosing-scope or test exit requires maintainer approval. No automatic closing or cancellation guarantee is specified here.

**Alpha.7 limitation:** A returning test with an unjoined worker blocked on a receive can stall the test runner ([compiler #14](https://github.com/ochre-sh/ochre/issues/14)). A nested worker can continue during the next test even after the owning test joins its direct worker ([compiler #15](https://github.com/ochre-sh/ochre/issues/15)). Neither behavior is a proposed language contract.
