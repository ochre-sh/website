---
title: Current Limitations
section: reference
slug: limitations
order: 8
eyebrow: Reference · 08
description: Transparent list of known limitations, experimental boundaries, and planned roadmap items in the documented Ochre release.
status: stable-alpha
---

Ochre is a developer preview. See [Known Issues](/docs/reference/known-issues) for release-specific bugs, rather than unsupported or exploratory functionality.

## Type System Limitations

- **No user-defined generics yet:** Built-in container types (`List<T>`, `Map<K, V>`, `Option`, `Result`, `Task<T>`, `Channel<T>`) are generic, and built-in functions (`push`, `map`, `filter`, `reduce`, `send`, `recv`, `join`) are polymorphically type-checked, but user-defined generic structs/functions (`struct Box<T>`, `fn id<T>(x: T) -> T`) are planned for a future release.
- **No interfaces / traits yet:** Methods are attached directly to concrete structs via `impl StructName { ... }`.
- **Homogeneous map literals:** Map literals infer a single value type `Map<K, V>`. For HTTP responses that mix strings and status codes, use numeric string statuses (`#{ "status": "201", "body": "..." }`) or status-only maps (`#{ "status": 204 }`).
- **Dynamic `json_parse`:** `json_parse` returns `Any!String`; schema validation of parsed JSON is performed at runtime rather than via compile-time derive macros.

## Native AOT (`ochre build`) Limitations

- **Subset coverage:** Cranelift AOT currently compiles primitives, control flow, loops, functions, recursion, and `print`/`say`. Heap-allocated values (`struct`, `enum`, `List`, `Map`, closures, `Option`/`Result`) and concurrency currently require the bytecode VM (`ochre run`).
- **System `cc` dependency:** Linking executables requires a C compiler (`gcc` or `clang`) on `PATH` and links dynamically against system `libc`.

## Module & Package Limitations

- **Flat import merging:** `import "./file.och"` merges top-level symbols into a single program namespace; module-qualified names (`math::add`) and `pub`/private visibility modifiers are planned.
- [Remote packages](/docs/guides/packages) support direct single-file modules. Local dependencies can also be project directories.

## HTTP Server Limitations

- `http_serve` is an HTTP/1.1 development/lightweight server (`127.0.0.1:port`) using one OS thread per connection with `Connection: close`. It is not a production HTTP stack. TLS, chunked transfer, keep-alive, WebSockets, exposed request headers, and arbitrary response headers are not part of the current [HTTP contract](/docs/reference/stdlib#http-handler-contract).
