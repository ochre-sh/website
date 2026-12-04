---
title: Modules & Imports
section: learn
slug: modules-and-imports
order: 12
eyebrow: Learn · 12
description: Organize multi-file Ochre projects using relative import statements, cycle detection, and ochre.toml project scaffolding.
status: stable-alpha
---

As programs grow beyond a single script, splitting code into focused `.och` modules keeps functions, structs, and tests easy to navigate.

## Importing Local Files

Use `import "./relative/path.och"` at the top of a file. Ochre resolves paths relative to the importing file's directory, merges top-level definitions in dependency order, and automatically prevents duplicate loading or circular import infinite loops.

### Example: `math_lib.och`

```ochre check
fn square(x: Int) -> Int {
    return x * x
}

fn cube(x: Int) -> Int {
    return x * x * x
}
```

### Example: `main.och`

```ochre
import "./math_lib.och"

fn main() {
    println("5^2 = {square(5)}")
    println("3^3 = {cube(3)}")
}
```

Run `ochre main.och` from your terminal and you will see:

```text
5^2 = 25
3^3 = 27
```

## Project Layout with `ochre init`

Running `ochre init my-app` creates a clean project skeleton:

```text
my-app/
├── ochre.toml
└── src/
    └── main.och
```

You can place helper modules alongside `src/main.och` (for example `src/routes.och`, `src/models.och`) and import them with `import "./routes.och"`.

> [!NOTE] Current Module Scope (`v0.1.0-alpha.4`)
> In `v0.1.0-alpha.4`, `import` merges imported items into the program's top-level namespace (no visibility modifiers or namespaced `mod::item` prefixes yet), and `ochre.toml` is a project manifest without a remote package registry yet. See [Current Limitations](/docs/reference/limitations).

## Common Mistake: Missing File Path Extension or Non-String Import

The `import` keyword requires a string path (`"..."` or `'...'`):

```ochre error
import math_lib
```

The parser reports: `expected string path after 'import'` with help: `example: import "./math.och"`.

## Exercise

In a local directory, create `greeter.och` defining `fn welcome(name: Str) -> Str`, import it from `app.och` with `import "./greeter.och"`, and run `ochre app.och`.

<details>
<summary>Show Solution</summary>

`greeter.och`:
```ochre check
fn welcome(name: Str) -> Str {
    return "Welcome to Ochre, {name}!"
}
```

`app.och`:
```ochre
import "./greeter.och"

fn main() {
    println(welcome("Ada"))
}
```

</details>
