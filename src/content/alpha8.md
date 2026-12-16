---
title: Writing Ochre in alpha.8
section: learn
slug: alpha-8
order: 1.5
eyebrow: Learn · Preview
description: Build a team roster with say, String, field defaults, indexed loops, expression functions, methods and named tests.
status: experimental
---

The examples here run on the development compiler. If you installed alpha.7, keep using the forms in the [released syntax reference](/docs/reference/syntax). You can mix both styles in alpha.8.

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

Save this as `team.och` and run `ochre test team.och` with the preview CLI. The runner also finds existing `fn test_*` functions. Running the script normally skips named tests.

```ochre test {"filename":"team.och","diagnostic":"test result: 1 passed, 0 failed"}
fn clean(name: String) => name.trim().lower()

test "ignore spaces and case" {
    assert(clean(" Ama ") == "ama")
}
```

## Choose a target

Use the VM or this preview playground for lists and structs. The native compiler supports `String`, `say`, expression functions and indexed ranges within its primitive subset. Run named tests with the CLI.
