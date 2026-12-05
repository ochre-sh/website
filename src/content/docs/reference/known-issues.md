---
title: Known Issues in alpha.4
section: reference
slug: known-issues
order: 9
eyebrow: Reference · 09
description: Reproductions and workarounds for unresolved behavior in Ochre v0.1.0-alpha.4.
status: experimental
---

These observations apply specifically to [v0.1.0-alpha.4](https://github.com/ochre-sh/ochre/releases/tag/v0.1.0-alpha.4). They are not features or guarantees. The reproductions were checked against the published Linux CLI; the numeric-keys discrepancy was also observed in the browser playground. No matching individual GitHub issues were found during this review. Check the [Ochre issue tracker](https://github.com/ochre-sh/ochre/issues) before filing a report.

Use `ochre --version` to identify your executable. Save each example as a separate `.och` file. Unless specified otherwise, run `ochre check repro.och` followed by `ochre run repro.och`.

## Numeric map keys disagree between checker and runtime

The checker treats the result of `keys(Map<Int, ...>)` as `List<Int>`; the VM returns strings. This program passes `check` but fails during addition.

```ochre runtime-error {"diagnostic":"cannot add `Str` and `Int`"}
fn main() {
    let menu = #{12: "mango"}
    let first: Int = keys(menu)[0]
    println(first + 1)
}
```

**Workaround:** Use string keys when you need to enumerate keys, or keep your numeric IDs separately in a typed list. Do not treat a successful check as evidence that numeric key enumeration works.

## Unspecialized channel can acquire an incompatible typed alias

A channel created without an element annotation can be sent a string and later assigned to a `Channel<Int>`. The typed receive below passes `check` but prints `Str` and then `text`.

```ochre cli {"stdout":"Str\ntext\n"}
fn main() {
    let loose = channel()
    send(loose, "text")
    let typed: Channel<Int> = loose
    let value: Int = recv(typed) ?? 0
    println(type_of(value))
    println(value)
}
```

**Workaround:** Use `let ch: Channel<Int> = channel()` at creation and keep that type throughout. This catches the wrong send in the tested direct case.

## Exhaustive task and function returns can look like fallthrough

The checker can report `Void` despite both branches returning `Int`. The inferred task below ran on alpha.3 but is rejected by alpha.4. An unconditional return inside some loops can trigger the same diagnostic.

```ochre error {"diagnostic":"conflicting return types in `spawn` block: expected `Int`, found `Void`"}
fn main() {
    let flag = false
    let task = spawn {
        if flag {
            return 7
        } else {
            return 12
        }
    }
    println(join(task))
}
```

A similar typed-function case already failed on alpha.3:

```ochre error {"diagnostic":"function `choose` expects return type `Int`, found `Void`"}
fn choose(flag: Bool) -> Int {
    if flag {
        return 7
    } else {
        return 12
    }
}
```

**Workaround:** Move one return after the conditional, so the final statement is an unconditional return. This task prints `7` and then `12`:

```ochre cli {"stdout":"7\n12\n"}
fn find(flag: Bool) -> Int {
    let worker: Task<Int> = spawn {
        if flag {
            return 7
        }
        return 12
    }
    return join(worker)
}
fn main() {
    println(find(true))
    println(find(false))
}
```

## Map compound assignment fails after checking

A map lookup has type `V?`. Even with a present key, `+=` below passes `check` and fails with an `Option` and `Int` addition error at runtime.

```ochre runtime-error {"diagnostic":"cannot add `Option` and `Int`"}
fn main() {
    var stocks = #{"limes": 3}
    stocks["limes"] += 1
}
```

**Workaround:** Unwrap the lookup explicitly and choose a fallback for a missing key. This version prints `4`:

```ochre runnable {"stdout":"4\n"}
fn main() {
    var stocks = #{"limes": 3}
    stocks["limes"] = (stocks["limes"] ?? 0) + 1
    println(stocks["limes"] ?? 0)
}
```

## Floating-point behavior differs between VM and native AOT

Save this program as `float-zero.och`. The VM reports division by zero and exits nonzero. Native AOT completes; for this input it prints `false`, `true`, `false`, `false` on separate lines.

```ochre runtime-error {"diagnostic":"float division by zero"}
fn main() {
    let a = 1.0
    let b = 0.0
    let x = b / b
    println(x == x)
    println(x != x)
    println(x < a)
    println(x >= a)
}
```

```bash
ochre run float-zero.och
ochre build float-zero.och -o float-zero
./float-zero
```

<details>
<summary>Native verification case</summary>

The same source is verified separately against the published native backend.

```ochre aot {"stdout":"false\ntrue\nfalse\nfalse\n"}
fn main() {
    let a = 1.0
    let b = 0.0
    let x = b / b
    println(x == x)
    println(x != x)
    println(x < a)
    println(x >= a)
}
```

</details>

**Workaround:** Explicitly check the divisor before dividing if you need matching behavior. Do not compare formatted Float output byte-for-byte across backends without normalization: the same numeric value was printed as `5.0` by the VM and as `5` by AOT.

## HTTP: some body and callback constraints are not enforced

The [HTTP contract](/docs/reference/stdlib#http-handler-contract) documents the supported request and response maps. Alpha.4 correctly suppresses bodies on 204 and 304. It does **not** automatically suppress a handler's output for HEAD or 205. For HEAD, normal clients may hide the bytes; the example below includes a raw loopback inspection. See [RFC 9110: HEAD](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.2) and [205 Reset Content](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.6).

```ochre http {"port":18771,"requests":[{"method":"GET","path":"/reset","status":205,"body":"reset"},{"method":"GET","path":"/","status":200,"body":"hello"}]}
fn handle(req: Map<Str, Str>) -> Map<Str, Str> {
    if (req["path"] ?? "/") == "/reset" {
        return #{"status": "205", "body": "reset"}
    }
    return #{"body": "hello"}
}
fn main() {
    http_serve(18771, handle)
}
```

Save as `body-repro.och` and start it with `ochre run body-repro.och`. In another terminal, send ordinary loopback requests and inspect the bytes after the headers:

```bash
python3 - <<'PY'
import socket
for line in ("HEAD / HTTP/1.1", "GET /reset HTTP/1.1"):
    with socket.create_connection(("127.0.0.1", 18771), timeout=2) as s:
        s.sendall((line + "\r\nHost: localhost\r\nConnection: close\r\n\r\n").encode())
        print(line, repr(s.makefile("rb").read().partition(b"\r\n\r\n")[2]))
PY
```

The body bytes are `b'hello'` and `b'reset'` respectively. Stop the listener with Ctrl+C.

**Workaround:** When handling HEAD or returning 205, omit the `body` key or provide an empty body. If you need broader protocol support, use a server with the required HTTP semantics.

The checker also accepts a handler returning `Map<Int, Str>`, despite recognized response keys being strings. A GET yields an empty 200 rather than a checker error.

```ochre http {"port":18770,"requests":[{"method":"GET","path":"/","status":200,"body":""}]}
fn handle(req: Map<Str, Str>) -> Map<Int, Str> {
    return #{1: "not a response field"}
}
fn main() {
    http_serve(18770, handle)
}
```

**Workaround:** Annotate handlers as accepting and returning `Map<Str, Str>` when returning textual content. Use numeric status strings in the response.

## Worker failure points at join

The following error correctly propagates to the caller, but the caret is under `join` rather than the failing operation inside the task.

```ochre runtime-error {"diagnostic":"cannot send on closed channel"}
fn main() {
    let worker = spawn {
        let ch: Channel<Int> = channel()
        close(ch)
        send(ch, 33)
        return 9
    }
    println(join(worker))
}
```

**Workaround:** Read the diagnostic text, then inspect operations inside the joined task. If context matters, handle expected failures explicitly in worker functions that return a `Result`.

## Formatter can move comments

A block comment between arithmetic operands is preserved, but alpha.4 can move it to a standalone line. Save the example and run `ochre fmt repro.och`; the formatted program still prints `3`.

```ochre runnable {"stdout":"3\n"}
fn main() {
    println(1 /* inline operand note */ + 2)
}
```

**Workaround:** Place comments above the statement when their placement matters.
