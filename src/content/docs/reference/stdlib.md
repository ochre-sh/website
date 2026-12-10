---
title: Built-in Functions & Standard Library
section: reference
slug: stdlib
order: 4
eyebrow: Reference · 04
description: Signature reference for built-in functions in this Ochre release — I/O, conversions, collections, strings, files, JSON, HTTP, and concurrency.
status: stable-alpha
---

These functions need no imports. The Runtime column indicates where they execute; see the [compatibility matrix](/docs/reference/compatibility-matrix) for restrictions.

## I/O, Terminal & Environment

| Function | Return Type | Runtime | Description |
| :--- | :--- | :--- | :--- |
| `print(val)` | `Void` | VM, AOT, WASM | Print supported value to stdout without trailing newline |
| `println(val)` | `Void` | VM, AOT, WASM | Print supported value to stdout with trailing newline |
| `eprintln([val])` | `Void` | VM, AOT, WASM | Print optional value to stderr with trailing newline (empty line if omitted) |
| `input(prompt: Str)` | `Str` | VM (CLI) | Display prompt and read one line from stdin |
| `read_line()` | `Str?!Str` | VM (CLI) | Read one line from stdin (`Ok(Some(line))`, `Ok(None)` on EOF; strips `\n` and `\r\n`) |
| `exit(code: Int)` | `Never` | VM, AOT, WASM | Terminate execution with exit code `0..=255` (rejected inside `spawn` and HTTP handlers) |
| `args()` | `List<Str>` | VM (CLI) | Return script arguments passed after the `.och` path |
| `env(key: Str)` | `Str?` | VM (CLI) | Read environment variable (`Some(val)` or `None`) |

## Conversions, Parsing, Inspection & Assertions

| Function | Return Type | Runtime | Description |
| :--- | :--- | :--- | :--- |
| `int(val)` | `Int` | VM, WASM | Convert `Int`, `Float`, `Str`, or `Bool` to `Int` (aborts on invalid `Str`) |
| `float(val)` | `Float` | VM, WASM | Convert `Int`, `Float`, or `Str` to `Float` (aborts on invalid `Str`) |
| `parse_int(s: Str)` | `Int!Str` | VM, WASM | Checked decimal integer parser returning `Ok(Int)` or `Err(Str)` |
| `parse_float(s: Str)` | `Float!Str` | VM, WASM | Checked finite float parser returning `Ok(Float)` or `Err(Str)` (rejects `NaN`/`Infinity`/overflow) |
| `is_finite(x: Float)` | `Bool` | VM, AOT, WASM | Return `true` if `x` is neither `NaN` nor infinite (`inf`/`-inf`) |
| `str(val)` | `Str` | VM, WASM | Convert any value to its string representation |
| `len(col)` | `Int` | VM, WASM | Unicode scalar count for `Str`; element or entry count for collections |
| `type_of(val)` | `Str` | VM, WASM | Return runtime type name (`"Int"`, `"List"`, `"Struct"`, etc.) |
| `assert(cond: Bool)` | `Void` | VM, WASM | Abort with error if `cond` is `false` |

### Checked numeric parsing vs `int()` / `float()`

`int()` and `float()` return plain values, not `Result`. An invalid numeric string terminates execution with a runtime diagnostic; `??` cannot catch it. For untrusted input, prefer `parse_int(s)` and `parse_float(s)`, which return `Result` values you can propagate with `?` or handle with `match`:

```ochre runnable {"stdout":"Ok(42)\nErr\nOk(3.5)\nfalse\n"}
fn main() {
    println(parse_int("42"))
    match parse_int("mango") {
        Ok(n) => println(n),
        Err(_) => println("Err"),
    }
    println(parse_float("3.5"))
    println(is_finite(0.0 / 0.0))
}
```

```ochre runtime-error {"diagnostic":"cannot parse `mango` as Int"}
fn main() {
    println(int("mango"))
}
```

```ochre runtime-error {"diagnostic":"cannot parse `mango` as Float"}
fn main() {
    println(float("mango"))
}
```

## Checked dynamic-value extraction

`json_parse` returns a dynamically typed value wrapped in `Result` (`<dynamic>!Str`). Dynamic values cannot be implicitly assigned to concrete static types — use the strict `as_*` extractors to validate and extract values without implicit coercion. Finite `Float` values (including `-0.0`) round-trip bit-exactly through `json_stringify` and `json_parse`; non-finite floats serialize to JSON `null`, and integers outside signed 64-bit `Int` range fall back to `Float`.

| Function | Return Type | Runtime | Description |
| :--- | :--- | :--- | :--- |
| `as_int(val: Any)` | `Int!Str` | VM, WASM | Succeed only if `val` is an `Int` (rejects `Float`, `Str`, `Bool`) |
| `as_float(val: Any)` | `Float!Str` | VM, WASM | Succeed only if `val` is a `Float` (rejects `Int`, `Str`) |
| `as_str(val: Any)` | `Str!Str` | VM, WASM | Succeed only if `val` is a `Str` |
| `as_bool(val: Any)` | `Bool!Str` | VM, WASM | Succeed only if `val` is a `Bool` |
| `as_list(val: Any)` | `List<Any>!Str` | VM, WASM | Validate outer `List` container (elements remain `Any`) |
| `as_map(val: Any)` | `Map<Str, Any>!Str` | VM, WASM | Validate outer `Map` container (values remain `Any`) |

```ochre runnable {"stdout":"Ok(2)\nErr\n"}
fn parse_count(raw: Str) -> Int!Str {
    let data = json_parse(raw)?
    let obj = as_map(data)?
    return as_int(obj["count"] ?? 0)
}

fn main() {
    println(parse_count(json_stringify(#{"count": 2})))
    match parse_count(json_stringify(#{"count": "2"})) {
        Ok(n) => println(n),
        Err(_) => println("Err"),
    }
}
```

## Collections & Strings

| Function | Return Type | Runtime | Description |
| :--- | :--- | :--- | :--- |
| `push(list: List<T>, elem: T)` | `List<T>` | VM, WASM | Return new Copy-on-Write list with `elem` appended |
| `keys(map: Map<K, V>)` | `List<Str>` | VM, WASM | Returns stringified map keys in sorted order |
| `contains(col, item)` | `Bool` | VM, WASM | Check substring (`Str`), element (`List`), or key (`Map`) |
| `map(list: List<T>, f: fn(T) -> U)` | `List<U>` | VM, WASM | Transform every element into a new list |
| `filter(list: List<T>, p: fn(T) -> Bool)` | `List<T>` | VM, WASM | Keep elements matching predicate `p` |
| `reduce(list: List<T>, init: A, f: fn(A, T) -> A)` | `A` | VM, WASM | Fold list into a single accumulated value |
| `split(s: Str, sep: Str)` | `List<Str>` | VM, WASM | Split string by delimiter |
| `trim(s: Str)` | `Str` | VM, WASM | Strip leading and trailing whitespace |

### String length counts Unicode scalar values

`len(Str)` counts Unicode scalar values, not bytes, UTF-16 code units or user-perceived characters (grapheme clusters). The first sample below uses a precomposed letter; the second uses a letter and a separate combining accent. A flag emoji can also contain two scalar values. Do not use `len` alone to count visible characters.

```ochre runnable {"stdout":"1\n2\n2\n"}
fn main() {
    println(len("é"))
    println(len("é"))
    println(len("🇬🇭"))
}
```

### Map keys are stored as strings

Maps stringify keys internally, so `keys(map)` always returns `List<Str>` in sorted key order:

```ochre runnable {"stdout":"[mango, orange]\n"}
fn main() {
    let fruit: Map<Str, Int> = #{"orange": 2, "mango": 1}
    println(keys(fruit))
}
```

## Files, JSON & HTTP

| Function | Return Type | Runtime | Description |
| :--- | :--- | :--- | :--- |
| `read_file(path: Str)` | `Str!Str` | VM (CLI) | Read UTF-8 file contents |
| `write_file(path: Str, data: Str)` | `Void!Str` | VM (CLI) | Write UTF-8 text to disk |
| `json_parse(raw: Str)` | `Any!Str` | VM, WASM | Parse JSON text into dynamic Ochre values |
| `json_stringify(val)` | `Str` | VM, WASM | Serialize Ochre value to compact JSON |
| `http_serve(port: Int, handler)` | `Void!Str` | VM (CLI) | Blocking loopback HTTP/1.1 listener; see the handler contract below |

## HTTP handler contract

The simplest checked handler is `fn handle(req: Map<Str, Str>) -> Map<Str, Str>`. It receives one request map and returns one response map. This is a CLI-VM development server, not the playground or native AOT. The port must be an integer from 1 through 65535; the listener binds to `127.0.0.1`. Starting the listener blocks; a bind failure returns `Err(Str)`.

| Request entry | Value |
| :--- | :--- |
| `method` | Request method string, such as `GET` or `POST` |
| `path` | Request target, including the query string if present; split on `?` when routing |
| `body` | Request text, or an empty string; not automatically parsed as JSON |

| Response entry | Value |
| :--- | :--- |
| `status` | `Int` or a numeric `Str` from 200 through 599; omitted means 200. Invalid or out-of-range values produce 500. |
| `content_type` | Content-Type string; default is `text/plain; charset=utf-8`. |
| `body` | Text to send; omitted means empty. Use `json_stringify` explicitly for JSON and set the content type. |

Use a numeric status **string** so it fits in a homogeneous string response map with `body` and `content_type`. For a status-only integer map, the handler return type can be `Map<Str, Int>`. The type checker enforces `Str` keys on the response map (rejecting maps such as `Map<Int, Str>`), and malformed response maps or non-string `content_type` fields produce `500 Internal Server Error`. The runtime automatically suppresses response bodies for `HEAD` requests (preserving headers and `Content-Length`) and for `204`, `205`, and `304` status codes (`205 Reset Content` sends `Content-Length: 0` with no body). Request headers are not exposed in the map, and arbitrary response headers cannot be configured through this contract. In particular, it cannot add an `Allow` header to 405 responses. See [Current Limitations](/docs/reference/limitations#http-server-limitations) for protocol scope.

```ochre http {"port":18776,"requests":[{"method":"GET","path":"/health","status":200,"json":{"status":"ready"}},{"method":"GET","path":"/missing","status":404,"body":"Not found"}]}
fn handle(req: Map<Str, Str>) -> Map<Str, Str> {
    let target = req["path"] ?? "/"
    if target == "/health" {
        return #{"content_type": "application/json", "body": json_stringify(#{"status": "ready"})}
    }
    return #{"status": "404", "body": "Not found"}
}
fn main() {
    http_serve(18776, handle)
}
```

## Concurrency & Timing

| Function | Return Type | Runtime | Description |
| :--- | :--- | :--- | :--- |
| `join(task: Task<T>)` | `T` | VM (CLI) | Block until spawned task finishes and return its value |
| `channel()` | `Channel<T>` | VM (CLI) | Create an unbounded channel; annotate its element type at creation |
| `send(ch: Channel<T>, val: T)` | `Void` | VM (CLI) | Send a value into a channel |
| `recv(ch: Channel<T>)` | `T?` | VM (CLI) | Receive next value (`Some(v)`) or `None` when closed & empty |
| `close(ch: Channel<T>)` | `Void` | VM (CLI) | Close channel so waiting/future `recv` calls terminate |
| `sleep(ms: Int)` | `Void` | VM (CLI) | Sleep current thread for `ms` milliseconds |
| `clock()` | `Float` | VM (CLI) | Wall-clock Unix timestamp in seconds; not a monotonic timer |

A closed channel can still have buffered values. Closing or joining is not implicit when the sending task returns. Unannotated `channel()` bindings specialize invariantly on first typed use or assignment, rejecting conflicting aliases at compile time.
