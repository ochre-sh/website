---
title: Writing Ochre in alpha.8
section: learn
slug: alpha-8
order: 1.5
eyebrow: Learn · Preview
description: Build a team roster with say, String, field defaults, indexed loops, expression functions, methods, tests, files and local packages.
status: experimental
---

These examples also work in [alpha.9](/docs/learn/alpha-9). [Migrate from alpha.7](/docs/learn/migrate) at your own pace.

## Print a line

Use `say` to write a line. It adds the same newline as `println`. Use `print` to keep writing on the current line. If your project already defines `say`, that definition wins.

```ochre runnable {"stdout":"Team size: 12\n"}
let team_size = 12
say("Team size: {team_size}")
```

## Give members a default role

Write `String` wherever you used `Str`. Both names describe text. Existing user types called `String` keep their meaning, and `type_of("Ama")` still reports `Str`.

A field without a default is required. Give `role` a default once and supply a different value only when needed. In `Member { name }`, Ochre reads the local variable called `name`. That is shorthand for `Member { name: name }`.

```ochre runnable {"stdout":"Ama: Lead\nKofi: Member\n"}
struct Member {
    name: String,
    role: String = "Member",
}

let name = "Kofi"
let lead = Member { name: "Ama", role: "Lead" }
let guest = Member { name }
say("{lead.name}: {lead.role}")
say("{guest.name}: {guest.role}")
```

Change the default to `"Designer"`. Only Kofi’s role changes. Defaults accept literal data, including negative numbers, lists, maps and literal values wrapped in `Some`, `Ok` or `Err`. You can also use `None`. Each member can update its own collections independently. Supply calculated values when you create the member.

## Number a roster

The first binding is the position, starting at zero. The second is the value. Both are immutable and local to the loop. Add one when displaying a numbered list.

```ochre runnable {"stdout":"1. Ama\n2. Kofi\n3. Elorm\n"}
let team = ["Ama", "Kofi", "Elorm"]
for index, name in team {
    say("{index + 1}. {name}")
}
```

If you only need the name, keep using `for name in team`. Positions always start at zero, even when a range starts elsewhere.

```ochre runnable {"stdout":"0: 5\n1: 6\n2: 7\n"}
for index, day in 5..8 {
    say("{index}: {day}")
}
```

[Try defaults and indexed loops together in the playground](/playground#playground).

## Clean up names

A function with one expression can put the result after `=>`. Keep parameter types. Use braces and `return` for longer functions. The callback `name => clean(name)` runs once per name.

```ochre runnable {"stdout":"[ama, kofi]\n"}
fn clean(name: String) => name.trim().lower()
let names = [" Ama ", "KOFI"]
say(names.map(name => clean(name)))
```

## Add up hours

Each method passes its result to the next. Filtering leaves the original list intact. The older free functions and parenthesized callbacks still work.

```ochre runnable {"stdout":"27 hours\n"}
let hours = [12, 8, 15]
let total = hours
    .filter(n => n >= 10)
    .sum()
say("{total} hours")
```

## Test a rule

Save this as `team.och` and run `ochre test team.och` with the alpha.8 CLI. The runner also finds existing `fn test_*` functions. Running the script normally skips named tests.

```ochre test {"filename":"team.och","diagnostic":"test result: 1 passed, 0 failed"}
fn clean(name: String) => name.trim().lower()

test "ignore spaces and case" {
    assert(clean(" Ama ") == "ama")
}
```

## Choose a target

Use the VM or the browser playground for lists and structs. The native compiler supports `String`, `say`, expression functions and indexed ranges within its primitive subset. Run named tests with the CLI.

## Fix an assignment

If you type `conut = 3` after declaring `var count = 2`, Ochre suggests `count`. If you meant to create a new variable, declare it with `var`. Try **Fix a typo** in the playground.

## Save a roster

The playground keeps files in memory for one run. The CLI uses real UTF-8 files relative to the working directory. Try this in an empty directory because `write_file` replaces any existing file of the same name.

```ochre runnable {"stdout":"1. Ama\n2. Kofi\n"}
write_file("roster-demo.txt", "Ama\n")
append_file("roster-demo.txt", "Kofi\n")
match read_lines("roster-demo.txt") {
    Ok(names) => {
        for index, name in names {
            say("{index + 1}. {name}")
        }
    },
    Err(message) => say(message),
}
```

`append_file` creates a missing file and adds exactly the text you pass, including any newline you supply. Both writes return `Void!String`. This short example checks only the read. In a real script, match each write result and stop on `Err` before continuing. `read_lines` returns `List<String>!String`, removes LF and CRLF endings and preserves blank lines. Use `read_file` for the full text.

## Import a module

For new projects, follow [edition 2026 imports](/docs/learn/modules-and-imports). The examples below demonstrate alpha.7 compatibility without an edition.

Run the remaining examples with the alpha.8 CLI. The playground runs a single source file. In a new directory, save this helper as `team.och`.

```ochre check {}
fn member_count() => 3
```

Save the caller as `main.och` and run `ochre main.och`. Imports are relative to the importing file. An exact file named `team` wins over `team.och`. Explicit `import "team.och"` still works.

```ochre cli {"files":{"team.och":"fn member_count() => 3\n"},"stdout":"3\n"}
import "team"
say(member_count())
```

## Use a local package

Create `ochre.toml` next to those two files. Use a fresh directory without an existing manifest.

```toml
[package]
name = "roster"
version = "0.1.0"
entry = "main.och"

[dependencies]
people = { path = "team.och" }
```

Replace the caller with this version. The alias selects a file or a directory containing its own manifest and entry. Dependency paths start at the manifest directory. Imported names share one scope. A literal file called `@people` still takes priority.

```ochre cli {"files":{"ochre.toml":"[package]\nentry='main.och'\n[dependencies]\npeople={path='team.och'}\n","team.och":"fn member_count() => 3\n"},"stdout":"3\n"}
import "@people"
say(member_count())
```

From the project directory, run these commands in order.

```sh
ochre deps
ochre check
ochre run
```

The first lists and validates direct dependency paths. The next two check and run the nearest manifest’s entry. You should see `3`. Edit the dependency table to add or remove local paths. See [remote packages and lockfiles](/docs/guides/packages) for versioned dependencies. Existing commands such as `ochre run main.och` still work without a manifest.
