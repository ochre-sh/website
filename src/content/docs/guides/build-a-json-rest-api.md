---
title: Build a JSON HTTP API
section: guides
slug: build-a-json-rest-api
order: 3
eyebrow: Guides · 03
description: Build a loopback HTTP API that echoes and validates JSON, including an empty 204 response.
status: stable-alpha
---

Build a local API with three routes: a health check, a JSON echo, and a JSON validation endpoint. You need Ochre alpha.8 and two terminal tabs. The server listens only on loopback, so use `curl` on the same machine.

## Step 1: Agree on the request and response shape

A handler receives one `Map<String, String>` argument and returns a response map. Read the `"method"`, `"path"`, and `"body"` keys. In alpha.8 the path contains the raw request target, including any query string; this sample splits at the first question mark and does not parse query parameters.

The response map recognizes:

| Key | What to supply |
| --- | --- |
| `"status"` | An integer or numeric string in the final-status range 200 through 599. Omit it for 200. Invalid explicit values are logged and produce a 500 response. |
| `"content_type"` | For JSON, use `"application/json"`. The default is `"text/plain; charset=utf-8"`. |
| `"body"` | The serialized response payload. For 204 and 304, alpha.8 omits the body and the Content-Length header. |

For this example, use a numeric **string** for status to keep all values in a literal `Map<String, String>`. An integer works in a status-only response such as `#{ "status": 204 }`. The supported request signature uses `String`, not a user-written `Any` annotation.

## Step 2: Pick status codes before writing the handler

| Method and path | Success | Bad input |
| --- | --- | --- |
| GET /health | 200 with an `ok` status | Not applicable |
| POST /echo | 200 with the parsed value under `received` | 400 with a JSON error |
| POST /validate | 204 with no body | 400 with a JSON error |

Unmatched method/path pairs in this demo return 404. When parsing input, match on `json_parse` rather than echoing the raw text as though it was valid JSON.

## Step 3: Write the handler and start the server

Save this as `api.och`:

```ochre http {"port":18774,"requests":[{"method":"GET","path":"/health","status":200,"json":{"status":"ok"},"responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/echo","status":200,"json":{"received":{"hello":"ochre","count":2}},"requestBody":"{\"hello\":\"ochre\",\"count\":2}","responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/echo","status":400,"json":{"error":"invalid JSON body"},"requestBody":"not JSON","responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/validate","status":204,"body":"","requestBody":"[1,2]"},{"method":"GET","path":"/missing","status":404,"json":{"error":"not found"},"responseHeaders":{"Content-Type":"application/json"}}]}
fn json_response(status: String, payload: String) -> Map<String, String> {
    return #{"status": status, "content_type": "application/json", "body": payload}
}

fn handle(req: Map<String, String>) -> Map<String, String> {
    let method = req["method"] ?? ""
    let target = req["path"] ?? "/"
    let path = split(target, "?")[0]

    if method == "GET" && path == "/health" {
        return json_response("200", json_stringify(#{"status": "ok"}))
    }

    if method == "POST" && path == "/echo" {
        return match json_parse(req["body"] ?? "") {
            Ok(parsed) => json_response("200", json_stringify(#{"received": parsed})),
            Err(_) => json_response("400", json_stringify(#{"error": "invalid JSON body"})),
        }
    }

    if method == "POST" && path == "/validate" {
        return match json_parse(req["body"] ?? "") {
            Ok(_) => #{"status": "204"},
            Err(_) => json_response("400", json_stringify(#{"error": "invalid JSON body"})),
        }
    }

    return json_response("404", json_stringify(#{"error": "not found"}))
}

fn main() {
    match http_serve(18774, handle) {
        Ok(_) => say("server stopped"),
        Err(err) => say("server failed: {err}"),
    }
}
```

```bash
ochre run api.och
```

## Step 4: Send both valid and invalid requests

```bash
curl -i http://127.0.0.1:18774/health
curl -i -H 'Content-Type: application/json' --data '{"hello":"ochre","count":2}' http://127.0.0.1:18774/echo
curl -i --data 'not JSON' http://127.0.0.1:18774/echo
curl -i --data '[1,2]' http://127.0.0.1:18774/validate
```

Expect `200 OK` with `{"status":"ok"}`, `200 OK` with the wrapped object, `400 Bad Request` with an error, and finally `204 No Content` with nothing after the headers. JSON object key order is not part of this interface.

If you get “address already in use,” change the port in the code and in the commands together. If you get “connection refused,” check that Ochre is still running on the same machine. Stop the demo with Ctrl+C.

This is a local VM demo, not a production HTTP server. It does not demonstrate TLS, graceful draining, or arbitrary response headers. `204`/`304` responses omit body and `Content-Length`, `205` emits `Content-Length: 0` with no body, and `HEAD` preserves representation headers with no body. For a project with business rules, continue to [Build the Team Plan Quote API](/docs/guides/build-a-team-plan-quote-api).
