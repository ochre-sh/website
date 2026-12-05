---
title: Concurrency Implementation
section: internals
slug: concurrency
order: 6
eyebrow: Internals · 06
description: How Ochre implements colorless spawn/join tasks, typed Channel<T> queues, and multi-threaded HTTP/1.1 handling inside ochre-vm.
status: stable-alpha
---

Ochre's concurrency runtime in `ochre-vm` is built directly on Rust OS threads, a synchronized queue, and reference-counted values. Ordinary functions can run in a spawned task without needing an async function annotation. Scheduling order is not deterministic.

## `spawn { ... }` & `Task<T>`

1. The compiler compiles each `spawn { ... }` body into a hidden closure function capturing referenced outer locals by value. Captures of arc-backed values share backing storage.
2. At runtime (`Op::Spawn`), the VM clones its immutable function table and globals into a lightweight child VM (`spawn_child()`), spawns a native OS thread with `std::thread::spawn`, and wraps the `JoinHandle<Result<Value, Diagnostic>>` inside a `Value::Task(TaskHandle)`.
3. Calling `join(task)` takes the `JoinHandle` out of the `Mutex<Option<JoinHandle<...>>>` and blocks until the thread finishes, propagating worker errors to the caller. The reported span identifies the join site rather than the worker operation; the handle is consumed even through an alias.

## Typed Channels (`Channel<T>`)

A channel handle shares a `Mutex<ChannelState>` and a `Condvar` via `Arc`. The state contains a `VecDeque<Value>` and a closed flag:
- `send(ch, val)` pushes a value onto the queue and notifies waiting receivers.
- `recv(ch)` blocks until either a value is available (`Some(val)`) or the channel is closed and drained (`None`).
- `close(ch)` marks the channel closed and wakes all blocked receivers so receivers can drain the remaining values and then observe `None`. A task ending does not automatically close a shared channel, and incorrect coordination can still block.

## Multi-Threaded HTTP/1.1 (`http_serve`)

1. Before binding the socket, `run_http_serve` validates that the port is in `1..=65535` and that the handler (`Value::Fn` or `Value::Closure`) has effective arity `== 1`.
2. `TcpListener::bind(("127.0.0.1", port))` listens for incoming TCP streams.
3. For each connection, `http_serve` spawns a worker thread with a fresh `spawn_child()` VM, parses the HTTP/1.1 request line, `Content-Length`, and body, invokes the handler, validates the response status (`200..=599`), strips bodies for `204`/`304`, and writes the response with `Connection: close`. The [public HTTP contract](/docs/reference/stdlib#http-handler-contract) and [Known Issues](/docs/reference/known-issues) explain the request keys, response fields, and remaining protocol limits.
