---
title: Known Issues in alpha.5
section: reference
slug: known-issues
order: 9
eyebrow: Reference · 09
description: Reproductions and workarounds for unresolved behavior in Ochre v0.1.0-alpha.5.
status: experimental
---

These observations apply specifically to [v0.1.0-alpha.5](https://github.com/ochre-sh/ochre/releases/tag/v0.1.0-alpha.5). They are not features or guarantees. Check the [Ochre issue tracker](https://github.com/ochre-sh/ochre/issues) before filing a report.

Use `ochre --version` to identify your executable. Save each example as a separate `.och` file. Unless specified otherwise, run `ochre check repro.och` followed by `ochre run repro.och`.

## HTTP: some body and callback constraints are not enforced

The [HTTP contract](/docs/reference/stdlib#http-handler-contract) documents the supported request and response maps. Alpha.5 correctly suppresses bodies on 204 and 304. It does **not** automatically suppress a handler's output for HEAD or 205. For HEAD, normal clients may hide the bytes; the example below includes a raw loopback inspection. See [RFC 9110: HEAD](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.2) and [205 Reset Content](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.6).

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

## Formatter can move inline operand block comments

A block comment between arithmetic operands is preserved, but alpha.5 can move it to a standalone line. Save the example and run `ochre fmt repro.och`; the formatted program still prints `3`.

```ochre runnable {"stdout":"3\n"}
fn main() {
    println(1 /* inline operand note */ + 2)
}
```

**Workaround:** Place comments above the statement when their placement matters.

## Native float display notation for extreme magnitudes

Native AOT (`ochre build`) uses shortest round-trip formatting matching VM output for whole-valued floats (`2.0`, `0.0`, `-0.0`), `inf`, `-inf`, `NaN`, and ordinary decimals (`1.123456789012345`). Very small (`< 1e-4`) or very large (`>= 1e6`) floats may print in scientific notation (`1e-05`) in native AOT whereas the VM prints fixed decimal notation.

**Workaround:** Do not compare extreme-magnitude float output strings byte-for-byte between VM and native AOT without normalizing notation.
