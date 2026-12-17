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

## Edition 2026 packages in alpha.8

Run `ochre init roster` and enter `roster`. New projects set `edition = "2026"` under `[package]`. In `src/team.och`, write `export fn size() => 3`. In `src/main.och`, choose a namespace or import just the names you use.

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n","src/team.och":"export fn size() => 3\n"},"stdout":"3\n"}
import "team"
say(team.size())
```

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n","src/team.och":"export fn size() => 3\n"},"stdout":"3\n"}
from "team" import size
say(size())
```

Use `import "team" as staff` to call `staff.size()`. Functions, structs and enums are private until exported. Alpha.8 supports qualified function calls, but namespace-qualified type annotations and constructors (such as `staff.Member`) are not supported. Selectively import exported types instead. To migrate an alpha.7 project, mark its public declarations with `export`, switch callers to qualified or selective imports, set the edition and run `ochre check`. Projects without an edition keep merged imports.

See [packages](/docs/guides/packages) for registry dependencies. The remaining examples use scripts without an edition.

## Importing Local Files

Save the two files below next to each other. The `./math_lib.och` path is relative to the file with the import. After importing it, call its functions by name. If a file cannot be found, check where the importing file lives, not just your shell’s working directory.

### Example: `math_lib.och`

```ochre check {}
fn square(x: Int) -> Int {
    return x * x
}

fn cube(x: Int) -> Int {
    return x * x * x
}
```

### Example: `main.och`

```ochre cli {"filename":"main.och","files":{"math_lib.och":"fn square(x: Int) -> Int {\n    return x * x\n}\n\nfn cube(x: Int) -> Int {\n    return x * x * x\n}\n"},"stdout":"5^2 = 25\n3^3 = 27\n"}
import "./math_lib.och"

fn main() {
    say("5^2 = {square(5)}")
    say("3^3 = {cube(3)}")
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

## Local and remote packages

Write `import "team"` for a sibling `team.och` file. An exact filename wins. Use `import "@team"` for a dependency listed in `ochre.toml`. Without an edition, imported declarations share a single scope. With Edition 2026, exported functions can be accessed through the module namespace, and exported types can be selectively imported. See [packages](/docs/guides/packages).
## Common mistake: an unquoted import path

The `import` keyword requires a string path (`"..."` or `'...'`):

```ochre error {"diagnostic":"expected string path after `import`"}
import math_lib
```

The parser reports: `expected string path after 'import'` with help: `example: import "./math.och"`.

## Exercise

In a local directory, create `greeter.och` defining `fn welcome(name: String) -> String`, import it from `app.och` with `import "./greeter.och"`, and run `ochre app.och`.

<details>
<summary>Show Solution</summary>

`greeter.och`:
```ochre check {}
fn welcome(name: String) -> String {
    return "Welcome to Ochre, {name}!"
}
```

`app.och`:
```ochre cli {"filename":"app.och","files":{"greeter.och":"fn welcome(name: String) -> String {\n    return \"Welcome to Ochre, {name}!\"\n}\n"},"stdout":"Welcome to Ochre, Ada!\n"}
import "./greeter.och"

fn main() {
    say(welcome("Ada"))
}
```

</details>
