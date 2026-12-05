---
title: Pattern Matching
section: learn
slug: pattern-matching
order: 9
eyebrow: Learn · 09
description: Use match to choose one branch and handle every variant of an enum, Option, or Result.
status: stable-alpha
---

A status message should say “not found” for 404 and still have an answer for unfamiliar codes. Use `match` to choose a value from several cases. There is no fall-through after a matching arm. On an enum, Option, or Result, the checker requires coverage of every variant, or a wildcard.

## Matching Literals & Wildcards

Match integers, booleans, or strings, and use `_` as a catch-all arm:

```ochre runnable {"stdout":"ok\nnot found\nother\n"}
fn status_category(code: Int) -> Str {
    return match code {
        200 => "ok",
        201 => "created",
        404 => "not found",
        500 => "server error",
        _ => "other",
    }
}

fn main() {
    println(status_category(200))
    println(status_category(404))
    println(status_category(418))
}
```

### Expected Output

```text
ok
not found
other
```

## Exhaustive Enum Matching

When you match on an enum without a `_` wildcard, the type checker verifies that **every variant** is handled. If you later add a new variant to the enum, every incomplete `match` becomes a compile-time error instead of a silent bug:

```ochre runnable {"stdout":"[INF] server booted\n[ERR] timeout\n"}
enum LogLevel {
    Debug,
    Info,
    Warn,
    Error,
}

fn prefix(lvl: LogLevel) -> Str {
    return match lvl {
        LogLevel.Debug => "[DBG]",
        LogLevel.Info => "[INF]",
        LogLevel.Warn => "[WRN]",
        LogLevel.Error => "[ERR]",
    }
}

fn main() {
    println("{prefix(LogLevel.Info)} server booted")
    println("{prefix(LogLevel.Error)} timeout")
}
```

### Expected Output

```text
[INF] server booted
[ERR] timeout
```

The same pattern works with optional values and errors. The next chapter, [Option & Result](/docs/learn/option-and-result), introduces the wrappers before matching them.

## Common Mistake: Non-Exhaustive `match`

```ochre error {"diagnostic":"non-exhaustive `match` on enum `Color`: missing Blue"}
enum Color {
    Red,
    Green,
    Blue,
}

fn label(c: Color) -> Str {
    return match c {
        Color.Red => "red",
        Color.Green => "green",
    }
}
```

The compiler immediately reports: `non-exhaustive 'match' on enum 'Color': missing Blue`.

## Exercise

Create an enum `Command` with `Ping`, `Echo(Str)`, and `Quit`. Write a `run_cmd(c: Command) -> Str` function using `match` and test all three variants in `main()`.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"pong\nhello ochre\nbye\n"}
enum Command {
    Ping,
    Echo(Str),
    Quit,
}

fn run_cmd(c: Command) -> Str {
    return match c {
        Command.Ping => "pong",
        Command.Echo(msg) => msg,
        Command.Quit => "bye",
    }
}

fn main() {
    println(run_cmd(Command.Ping))
    println(run_cmd(Command.Echo("hello ochre")))
    println(run_cmd(Command.Quit))
}
```

</details>
