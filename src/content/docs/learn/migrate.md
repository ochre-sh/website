---
title: Migrate from alpha.7 to alpha.8
section: learn
slug: migrate
order: 1.7
eyebrow: Learn · Migration
description: Choose alpha.8 for new projects and upgrade existing scripts one change at a time.
status: experimental
---

**We recommend alpha.8 for new projects.** Support for the alpha.7 release is planned for deprecation. There is no removal date. Your existing scripts can still use the older syntax in alpha.8.

## Compare the same program

In alpha.7 you might write this.

```ochre runnable {"stdout":"Hello, Ama!\n"}
fn greet(name: Str) -> Str {
    return "Hello, {name}!"
}
println(greet("Ama"))
```

Here is the recommended alpha.8 form.

```ochre runnable {"stdout":"Hello, Ama!\n"}
fn greet(name: String) => "Hello, {name}!"
say(greet("Ama"))
```

Use braces for longer functions. A project that defines its own `say` or type named `String` keeps that meaning. Keep `println` or `Str` in those scopes. Diagnostics and `type_of` still use `Str`.

## Upgrade one feature at a time

| Earlier form | Recommended in alpha.8 |
| --- | --- |
| `trim(name)` | `name.trim()` |
| `map(ids, (n) => n + 1)` | `ids.map(n => n + 1)` |
| `Member { name: name }` | `Member { name }` |
| Repeated role values | Declare `role: String = "Member"` once |
| Manual position counter | `for index, value in items` starting at zero |
| `fn test_names() { ... }` | `test "names are unique" { ... }` |
| `import "team.och"` | `import "team"` when no literal file shadows it |

[Install alpha.8](/docs/learn/installation-and-first-program), check `ochre --version`, then run `ochre check main.och` and `ochre test` on your current code. Change one feature and rerun those checks. Standalone scripts need no manifest. For projects, follow the [roster tutorial](/docs/learn/alpha-8) and [package guide](/docs/guides/packages).
