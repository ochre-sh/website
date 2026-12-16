---
title: Build the Team Plan Quote API
section: guides
slug: build-a-team-plan-quote-api
order: 6
eyebrow: Guides · 06
description: Build a local pricing API for team subscriptions with integer money, validation, and JSON responses.
status: stable-alpha
---

Build an Ochre service that lists subscription plans and quotes an order. It does not place orders, reserve seats, or charge customers. The plan prices are fictional. You need Ochre alpha.8, a terminal, and `curl`. If this is your first HTTP program, start with [Build a JSON HTTP API](/docs/guides/build-a-json-rest-api).

## Step 1: Store prices in their smallest unit

Use a `Map<String, Int>` for the plans and store amounts in pesewas. Multiplying integers makes the total exact; you do not need floating-point rounding. Three seats at 1,500 pesewas each cost 4,500 pesewas, or GHS 45. `Quote` names each output field and its unit explicitly.

## Step 2: Validate before calculating

`POST /quote` accepts one line shaped like `plan,seat_count`, not JSON or general CSV. Split on the comma and check that there are exactly two fields before indexing. The sample accepts whole counts 1–24 by checking the trimmed text against that finite range. Reject bad quantities with 400 and unknown plans with 404. The response itself is JSON.

## Step 3: Connect the domain functions to HTTP

Save the complete program as `team-plan.och`. `quote` has no HTTP side effects; the handler chooses the status code, and `reply` sets the content type. Alpha.7 accepts a numeric string as the response status, so a simple string-valued response map suffices.

```ochre http {"port":18775,"requests":[{"method":"GET","path":"/health","status":200,"json":{"status":"ready"},"responseHeaders":{"Content-Type":"application/json"}},{"method":"GET","path":"/plans","status":200,"json":{"basic":1200,"pro":1500,"starter":1000},"responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/quote?ref=dm","status":200,"json":{"plan":"pro","seats":3,"unit_pesewas":1500,"total_pesewas":4500,"currency":"GHS"},"requestBody":" pro , 3 ","responseHeaders":{"Content-Type":"application/json"}},{"method":"POST","path":"/quote","status":400,"json":{"error":"Use a whole seat count from 1 to 24"},"requestBody":"pro,2.5"},{"method":"POST","path":"/quote","status":400,"json":{"error":"Expected one line: plan,seat_count"},"requestBody":"pro"},{"method":"POST","path":"/quote","status":404,"json":{"error":"Unknown plan"},"requestBody":"enterprise,2"},{"method":"GET","path":"/no-such-route","status":404,"json":{"error":"Route not found"}},{"method":"GET","path":"/quote","status":405,"json":{"error":"Method not allowed"}}]}
// Team Plan quote service. Demo prices in pesewas.
struct Quote {
    plan: String,
    seats: Int,
    unit_pesewas: Int,
    total_pesewas: Int,
    currency: String,
}

fn plans() -> Map<String, Int> {
    return #{"basic": 1200, "pro": 1500, "starter": 1000}
}

fn seat_count(raw: String) -> Int!String {
    let clean = trim(raw)
    for n in 1..25 {
        if str(n) == clean {
            return Ok(n)
        }
    }
    return Err("Use a whole seat count from 1 to 24")
}

fn quote(prices: Map<String, Int>, plan: String, count: Int) -> Quote!String {
    let unit = prices[plan] ?? 0
    if unit == 0 {
        return Err("Unknown plan")
    }
    return Ok(Quote {
        plan: plan,
        seats: count,
        unit_pesewas: unit,
        total_pesewas: unit * count,
        currency: "GHS",
    })
}

fn reply(status: Int, body: String) -> Map<String, String> {
    return #{"status": str(status), "body": body, "content_type": "application/json"}
}

fn problem(status: Int, message: String) -> Map<String, String> {
    return reply(status, json_stringify(#{"error": message}))
}

fn quote_route(body: String) -> Map<String, String> {
    let fields = split(trim(body), ",")
    if len(fields) != 2 {
        return problem(400, "Expected one line: plan,seat_count")
    }
    let plan = trim(fields[0])
    return match seat_count(fields[1]) {
        Err(message) => problem(400, message),
        Ok(count) => match quote(plans(), plan, count) {
            Err(message) => problem(404, message),
            Ok(order) => reply(200, json_stringify(order)),
        },
    }
}

fn handle(req: Map<String, String>) -> Map<String, String> {
    let method = req["method"] ?? "GET"
    let target = req["path"] ?? "/"
    let path = split(target, "?")[0]
    if path == "/health" && method == "GET" {
        return reply(200, json_stringify(#{"status": "ready"}))
    }
    if path == "/plans" && method == "GET" {
        return reply(200, json_stringify(plans()))
    }
    if path == "/quote" && method == "POST" {
        return quote_route(req["body"] ?? "")
    }
    if path == "/health" || path == "/plans" || path == "/quote" {
        return problem(405, "Method not allowed")
    }
    return problem(404, "Route not found")
}

fn main() {
    let port = int(env("TEAM_PORT") ?? "18775")
    match http_serve(port, handle) {
        Ok(value) => say("Server stopped"),
        Err(message) => {
            say("Could not serve Team Plan: {message}")
            assert(false)
        },
    }
}

fn test_quote_totals() {
    match quote(plans(), "basic", 3) {
        Ok(order) => assert(order.total_pesewas == 3600),
        Err(message) => assert(false),
    }
}

fn test_quantity_bounds() {
    assert((seat_count(" 24 ") ?? -1) == 24)
    assert((seat_count("2.5") ?? -1) == -1)
    assert((seat_count("25") ?? -1) == -1)
}

fn test_unknown_plan() {
    match quote(plans(), "enterprise", 1) {
        Err(message) => assert(message == "Unknown plan"),
        Ok(order) => assert(false),
    }
}
```

## Step 4: Run the tests and try a quote

```bash
ochre test team-plan.och
ochre run team-plan.och
```

The unit tests cover a correct total, the count limit, and an unknown plan. In a second terminal:

```bash
curl -i http://127.0.0.1:18775/plans
curl -i -H 'Content-Type: text/plain' --data 'pro,3' http://127.0.0.1:18775/quote
curl -i -H 'Content-Type: text/plain' --data 'pro,2.5' http://127.0.0.1:18775/quote
```

The valid quote returns 200. Its response has these fields:

```json
{"seats":3,"currency":"GHS","plan":"pro","total_pesewas":4500,"unit_pesewas":1500}
```

The invalid quantity returns 400 and a message asking for a whole seat count from 1 to 24. To try another known plan, query `/plans` first. This example accepts exact, lowercase plans keys. If the port is occupied, set `TEAM_PORT=18776 ochre run team-plan.och` and update the request URLs. Stop the service with Ctrl+C.

The source uses VM features such as structs, maps, and HTTP, and is not a native-build example. The 405 branch shows numeric status handling, not full HTTP conformance: it does not send an `Allow` header. Accepting JSON request bodies or reserving seats would be follow-up projects, not features of this demo.
