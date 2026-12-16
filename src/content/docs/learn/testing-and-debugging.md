---
title: Testing & Debugging
section: learn
slug: testing-and-debugging
order: 14
eyebrow: Learn · 14
description: Write built-in unit tests with fn test_*() and assert(), run ochre test, inspect bytecode with ochre disasm, and use ochre check and ochre fmt.
status: stable-alpha
---

When a function has more than one path through it, write one check for each case. Start with a pair of `assert` calls for normal and empty input. Then let the CLI discover the same assertions as tests.

## Name the behavior

Use a named test and run `ochre test`. The runner also discovers older test functions.

```ochre test {"diagnostic":"test result: 1 passed, 0 failed"}
test "trim removes outer spaces" {
    assert(" Ama ".trim() == "Ama")
}
```

## Existing test functions

Any parameterless function whose name starts with `test_` (returning `Void` or a `Result` `T!E`) is automatically discovered and executed by `ochre test` in a fresh VM instance after module-level initialization. Use `assert(cond)` or return `Err(...)` to fail a test; explicit `exit(...)` calls, unjoined spawned tasks, unsupported test signatures, and zero-test suites all fail with a nonzero process exit code. (VM isolation isolates runtime state, globals, and exit status per test, not filesystem or process-wide OS state.)

```ochre runnable {"stdout":"all assertions passed\n"}
fn normalize(s: String) -> String {
    return trim(s)
}

fn test_normalize_trims_spaces() {
    assert(normalize("  ochre  ") == "ochre")
}

fn test_normalize_empty() {
    assert(normalize("   ") == "")
}

fn main() {
    test_normalize_trims_spaces()
    test_normalize_empty()
    say("all assertions passed")
}
```

### Running tests from the CLI

Save this version as `normalize_tests.och`. It does not need a `main`: the test runner executes the zero-argument `test_...` functions.

```ochre test {"diagnostic":"test result: 2 passed, 0 failed","filename":"normalize_tests.och"}
fn normalize(s: String) -> String {
    return trim(s)
}

fn test_normal_text() {
    assert(normalize("  ochre  ") == "ochre")
}

fn test_blank_text() {
    assert(normalize("   ") == "")
}
```

```bash
# Run all test_*() functions in a single file
ochre test normalize_tests.och

# Or discover all .och files recursively in the current directory
ochre test
```

The CLI should report `test result: 2 passed, 0 failed` followed by the elapsed time.

## Debugging Toolkit

1. **`ochre check <file.och>`** — Run the full lexer, parser, and static type checker without executing side effects.
2. **`type_of(val)`** — Inspect the dynamic runtime type name of a value (especially useful when handling `json_parse` payloads).
3. **`ochre disasm <file.och>`** — Disassemble compiled bytecode chunks to inspect instructions, locals, and jump targets.
4. **`ochre fmt --check <file.och>`** — Verify canonical formatting in CI without modifying files.

```ochre runnable {"stdout":"count=3 (Int), tags=[a, b] (List)\n"}
fn main() {
    match json_parse('{"count": 3, "tags": ["a", "b"]}') {
        Ok(parsed) => {
            let count = parsed["count"] ?? 0
            let tags = parsed["tags"] ?? []
            say("count={count} ({type_of(count)}), tags={tags} ({type_of(tags)})")
        },
        Err(msg) => say("parse error: {msg}"),
    }
}
```

### Expected Output

```text
count=3 (Int), tags=[a, b] (List)
```

## Common Mistake: Non-Boolean Argument to `assert()`

```ochre error {"diagnostic":"argument type mismatch: expected `Bool`, found `Int`"}
fn main() {
    assert(1)
}
```

The compiler reports: `argument type mismatch: expected 'Bool', found 'Int'`. Write `assert(1 == 1)` or pass a `Bool` expression.

## Exercise

Write a function `is_even(n: Int) -> Bool` and two test functions `test_even_numbers()` and `test_odd_numbers()` using `assert`.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"tests passed\n"}
fn is_even(n: Int) -> Bool {
    return n % 2 == 0
}

fn test_even_numbers() {
    assert(is_even(0))
    assert(is_even(42))
}

fn test_odd_numbers() {
    assert(!is_even(1))
    assert(!is_even(99))
}

fn main() {
    test_even_numbers()
    test_odd_numbers()
    say("tests passed")
}
```

</details>
