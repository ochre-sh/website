---
title: Option & Result
section: learn
slug: option-and-result
order: 10
eyebrow: Learn · 10
description: Handle optional values with T? and recoverable errors with T!E using ?, ??, and exhaustive match.
status: stable-alpha
---

A missing label and a failed calculation are different outcomes. Use an Option when there might simply be no value, and a Result when a caller should be able to act on a failure.
- **`T?` (`Option`)** — a value that is either `Some(v)` or `None`.
- **`T!E` (`Result`)** — an operation that either succeeds with `Ok(v)` or fails with `Err(e)`.

Use **`??`** to supply a fallback, **`match`** to handle outcomes individually, or **`?`** to return the unsuccessful case from a function with a compatible return type. These types do not prevent every runtime error: in alpha.4, `int("invalid")` and out-of-bounds list indexing still stop execution at runtime.

## Working with `Option` (`T?`)

This function looks for the first positive number. No match is an ordinary outcome, so the caller can decide what to do. Map lookups also return `T?`; the native CLI's `env(key)` and `recv(ch)` are further examples.

```ochre runnable {"stdout":"first=7, fallback=0\n"}
fn find_positive(nums: List<Int>) -> Int? {
    for n in nums {
        if n > 0 {
            return Some(n)
        }
    }
    return None
}

fn main() {
    let first = find_positive([-3, -1, 7, 9]) ?? 0
    let fallback = find_positive([-3, -1]) ?? 0
    println("first={first}, fallback={fallback}")
}
```

### Expected Output

```text
first=7, fallback=0
```

When you want to distinguish a missing value from a present one, use `match` instead of a fallback. `Some(n)` gives the contained number a name inside its arm.

```ochre runnable {"stdout":"found 443\nmissing\n"}
fn format_lookup(v: Int?) -> Str {
    return match v {
        Some(n) => "found {n}",
        None => "missing",
    }
}

fn main() {
    let ports = #{"http": 80, "https": 443}
    println(format_lookup(ports["https"]))
    println(format_lookup(ports["ssh"]))
}
```

Expected output: `found 443` on the first line, then `missing`.

## Working with `Result` (`T!E`) and `?` Propagation

When a function returns `T!E`, placing `?` after any `U!E` expression unwraps `Ok(v)` or immediately returns `Err(e)` from the enclosing function:

```ochre runnable {"stdout":"3/4 pct = 75.0\nerror: division by zero\n"}
fn safe_div(a: Float, b: Float) -> Float!Str {
    if b == 0.0 {
        return Err("division by zero")
    }
    return Ok(a / b)
}

fn compute_ratio(a: Float, b: Float) -> Float!Str {
    let q = safe_div(a, b)?
    return Ok(q * 100.0)
}

fn main() {
    let ok_val = compute_ratio(3.0, 4.0) ?? -1.0
    println("3/4 pct = {ok_val}")

    let msg = match compute_ratio(3.0, 0.0) {
        Ok(v) => "pct = {v}",
        Err(e) => "error: {e}",
    }
    println(msg)
}
```

### Expected Output

```text
3/4 pct = 75.0
error: division by zero
```

## Dynamic JSON Parsing (`json_parse`)

`json_parse(raw: Str)` returns `Any!Str` because arbitrary JSON payloads have dynamic schemas at runtime. Use `??` or `match` for invalid JSON. A successfully parsed value is still `Any`: its shape is not verified merely because parsing succeeded.

```ochre runnable {"stdout":"user=Ada\ninvalid JSON\n"}
fn main() {
    let valid = '{"user": "Ada", "role": "admin"}'
    let parsed = json_parse(valid) ?? #{}
    let user = parsed["user"] ?? "unknown"
    println("user={user}")

    let bad = match json_parse('{broken') {
        Ok(_) => "ok",
        Err(_) => "invalid JSON",
    }
    println(bad)
}
```

### Expected Output

```text
user=Ada
invalid JSON
```

## Common Mistake: Using `?` in a Non-`Result` Function

```ochre error {"diagnostic":"`?` cannot propagate error `Str` in this function"}
fn parse_port() -> Int!Str {
    return Ok(8080)
}

fn main() {
    let p = parse_port()?
}
```

Because `main()` returns `Void` (not `T!Str`), the compiler reports: `'?' cannot propagate error 'Str' in this function` and suggests using `??` or returning a compatible `T!E` type.

## Exercise

Write `validate_age(age: Int) -> Int!Str` that returns `Err("age must be non-negative")` if `age < 0`, `Err("age too large")` if `age > 150`, and `Ok(age)` otherwise. Call it from a helper `next_year(age: Int) -> Int!Str` using `?`.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"29\nage must be non-negative\n"}
fn validate_age(age: Int) -> Int!Str {
    if age < 0 {
        return Err("age must be non-negative")
    }
    if age > 150 {
        return Err("age too large")
    }
    return Ok(age)
}

fn next_year(age: Int) -> Int!Str {
    let valid = validate_age(age)?
    return Ok(valid + 1)
}

fn main() {
    println(next_year(28) ?? -1)
    let err = match next_year(-5) {
        Ok(v) => str(v),
        Err(e) => e,
    }
    println(err)
}
```

</details>
