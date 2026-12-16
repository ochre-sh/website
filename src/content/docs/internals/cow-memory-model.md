---
title: Copy-on-Write Memory Model
section: internals
slug: cow-memory-model
order: 4
eyebrow: Internals · 04
description: How the Ochre VM shares and copies collection storage through Rust Arc and where mutation incurs cost.
status: stable-alpha
---

Ochre's runtime value representation (`crates/ochre-vm/src/value.rs`) implements Copy-on-Write value behavior for supported compounds with Rust’s atomically reference-counted pointers (`Arc`). This is a VM implementation note, not a language-level complexity or concurrency guarantee.

## `Value` Representation

Heap-allocated compound types are stored behind `std::sync::Arc`:

```text
Value::String(Arc<String>)
Value::List(Arc<Vec<Value>>)
Value::Map(Arc<BTreeMap<String, Value>>)
Value::Struct(Arc<StructVal>)
Value::Enum(Arc<EnumVal>)
Value::Closure { fn_id: usize, captures: Arc<Vec<Value>> }
```

## Mutation via `Arc::make_mut`

The VM uses `Arc::make_mut` when updating supported compounds. When it owns the backing allocation uniquely, the implementation can mutate it without cloning the container. When the allocation is shared, cloning the container lets the mutation update a separate value. This is how a list snapshot can remain unchanged when another binding is updated.

For a deep write, the compiler captures the index expressions and writes the updated child containers back along the path to the root. Untouched sibling subtrees can keep their existing backing storage. A shared container's copy cost depends on its size and operation; a map insertion or growing a list is not necessarily constant time.

## Why use atomic reference counting?

The CLI runtime can pass values to worker threads. Rust's `Arc` is a thread-safe ownership mechanism for shared backing allocations; cloning an individual `Arc` increments a reference count instead of walking the data. Handles such as tasks and channels have their own synchronization. Reference counting is an implementation technique, not a promise that all Ochre programs avoid races, type errors, blocking, or unexpected ordering.

## Trade-offs

- The VM uses reference counting for these values rather than a tracing collector. Dropping the last reference lets the backing allocations be reclaimed; deallocation can still do work.
- Sharing an existing container is typically cheaper than copying its entire contents, but the first write while shared may copy that container. Deep writes may repeat this cost along the changed path.
- The independent alpha.4 tests verified isolation for several nested list, map, and struct updates. The result is narrower than the safety guarantees of writing the equivalent program in Rust, and the alpha still has [known checker/runtime discrepancies](/docs/reference/known-issues).
