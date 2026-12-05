---
title: Build the Juice Point Quote API
section: guides
slug: build-a-juice-point-quote-api
order: 6
eyebrow: Guides · 06
description: Build a local pricing API for a bottled-juice stand with integer money, validation, and JSON responses.
status: stable-alpha
---

Build an Ochre service that lists a juice menu and quotes an order. It does not place orders, hold stock, or charge customers. The menu prices are fictional. You need Ochre alpha.4, a terminal, and `curl`. If this is your first HTTP program, start with [Build a JSON HTTP API](/docs/guides/build-a-json-rest-api).

## Step 1: Store prices in their smallest unit

Use a `Map<Str, Int>` for the menu and store amounts in pesewas. Multiplying integers makes the total exact; you do not need floating-point rounding. Three bottles at 1,500 pesewas each cost 4,500 pesewas, or GHS 45. `Quote` names each output field and its unit explicitly.

## Step 2: Validate before calculating

`POST /quote` accepts one line shaped like `flavor,bottle_count`, not JSON or general CSV. Split on the comma and check that there are exactly two fields before indexing. The sample accepts whole counts 1–24 by checking the trimmed text against that finite range. Reject bad quantities with 400 and unknown flavors with 404. The response itself is JSON.

## Step 3: Connect the domain functions to HTTP

Save the complete program as `juice-point.och`. `quote` has no HTTP side effects; the handler chooses the status code, and `reply` sets the content type. Alpha.4 accepts a numeric string as the response status, so a simple string-valued response map suffices.

```ochre http {"port":18775,"requests":[{"method":"GET","path":"/health","status":200,"json":{"status":"ready"},"responseHeaders":{"Content-Type":"application/json"}},{"method":"GET","path":"/menu","status":200,"json":{"pineapple":1200,"orange":1500,"watermelon":1000},"responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/quote?ref=dm","status":200,"json":{"flavor":"orange","bottles":3,"unit_pesewas":1500,"total_pesewas":4500,"currency":"GHS"},"requestBody":" orange , 3 ","responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/quote","status":400,"json":{"error":"Use a whole bottle count from 1 to 24"},"requestBody":"orange,2.5"},{"method":"POST","path":"/quote","status":400,"json":{"error":"Expected one line: flavor,bottle_count"},"requestBody":"orange"},{"method":"POST","path":"/quote","status":404,"json":{"error":"Unknown flavor"},"requestBody":"apple,2"},{"method":"GET","path":"/no-such-route","status":404,"json":{"error":"Route not found"}},{"method":"GET","path":"/quote","status":405,"json":{"error":"Method not allowed"}}]}
// Juice Point quote service. Demo prices only; amounts are in pesewas.
struct Quote {
    flavor: Str,
    bottles: Int,
    unit_pesewas: Int,
    total_pesewas: Int,
    currency: Str,
}

fn menu() -> Map<Str, Int> {
    return #{"pineapple": 1200, "orange": 1500, "watermelon": 1000}
}

fn bottle_count(raw: Str) -> Int!Str {
    let clean = trim(raw)
    for n in 1..25 {
        if str(n) == clean {
            return Ok(n)
        }
    }
    return Err("Use a whole bottle count from 1 to 24")
}

fn quote(prices: Map<Str, Int>, flavor: Str, count: Int) -> Quote!Str {
    let unit = prices[flavor] ?? 0
    if unit == 0 {
        return Err("Unknown flavor")
    }
    return Ok(Quote {
        flavor: flavor,
        bottles: count,
        unit_pesewas: unit,
        total_pesewas: unit * count,
        currency: "GHS",
    })
}

fn reply(status: Int, body: Str) -> Map<Str, Str> {
    return #{"status": str(status), "body": body, "content_type": "application/json"}
}

fn problem(status: Int, message: Str) -> Map<Str, Str> {
    return reply(status, json_stringify(#{"error": message}))
}

fn quote_route(body: Str) -> Map<Str, Str> {
    let fields = split(trim(body), ",")
    if len(fields) != 2 {
        return problem(400, "Expected one line: flavor,bottle_count")
    }
    let flavor = trim(fields[0])
    return match bottle_count(fields[1]) {
        Err(message) => problem(400, message),
        Ok(count) => match quote(menu(), flavor, count) {
            Err(message) => problem(404, message),
            Ok(order) => reply(200, json_stringify(order)),
        },
    }
}

fn handle(req: Map<Str, Str>) -> Map<Str, Str> {
    let method = req["method"] ?? "GET"
    let target = req["path"] ?? "/"
    let path = split(target, "?")[0]
    if path == "/health" && method == "GET" {
        return reply(200, json_stringify(#{"status": "ready"}))
    }
    if path == "/menu" && method == "GET" {
        return reply(200, json_stringify(menu()))
    }
    if path == "/quote" && method == "POST" {
        return quote_route(req["body"] ?? "")
    }
    if path == "/health" || path == "/menu" || path == "/quote" {
        return problem(405, "Method not allowed")
    }
    return problem(404, "Route not found")
}

fn main() {
    let port = int(env("JUICE_PORT") ?? "18775")
    match http_serve(port, handle) {
        Ok(value) => println("Server stopped"),
        Err(message) => {
            println("Could not serve Juice Point: {message}")
            assert(false)
        },
    }
}

fn test_quote_totals() {
    match quote(menu(), "pineapple", 3) {
        Ok(order) => assert(order.total_pesewas == 3600),
        Err(message) => assert(false),
    }
}

fn test_quantity_bounds() {
    assert((bottle_count(" 24 ") ?? -1) == 24)
    assert((bottle_count("2.5") ?? -1) == -1)
    assert((bottle_count("25") ?? -1) == -1)
}

fn test_unknown_flavor() {
    match quote(menu(), "apple", 1) {
        Err(message) => assert(message == "Unknown flavor"),
        Ok(order) => assert(false),
    }
}
```

## Step 4: Run the tests and try a quote

```bash
ochre test juice-point.och
ochre run juice-point.och
```

The unit tests cover a correct total, the count limit, and an unknown flavor. In a second terminal:

```bash
curl -i http://127.0.0.1:18775/menu
curl -i -H 'Content-Type: text/plain' --data 'orange,3' http://127.0.0.1:18775/quote
curl -i -H 'Content-Type: text/plain' --data 'orange,2.5' http://127.0.0.1:18775/quote
```

The valid quote returns 200. Its response has these fields:

```json
{"bottles":3,"currency":"GHS","flavor":"orange","total_pesewas":4500,"unit_pesewas":1500}
```

The invalid quantity returns 400 and a message asking for a whole bottle count from 1 to 24. To try another known flavor, query `/menu` first. This example accepts exact, lowercase menu keys. If the port is occupied, set `JUICE_PORT=18776 ochre run juice-point.och` and update the request URLs. Stop the service with Ctrl+C.

The source uses VM features such as structs, maps, and HTTP, and is not a native-build example. The 405 branch shows numeric status handling, not full HTTP conformance: it does not send an `Allow` header. Accepting JSON request bodies or adding inventory would be follow-up projects, not features of this demo.
