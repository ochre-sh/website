---
title: Five-minute interactive tour
section: learn
slug: five-minute-tour
order: 2
eyebrow: Learn · 02
description: Edit a team roster, count new members, look up roles and save a snapshot.
status: stable-alpha
---

You’re organizing a project team. Run each program, try the small edit below it, then use **Reset** to start again. Each example works on its own.

## 1. Show the team size

Use `let` to name a value. Inside double quotes, `{team_size}` inserts that value. The call to `println` writes the result on one line.

```ochre runnable {"stdout":"Team size: 12\n"}
let team_size = 12
println("Team size: {team_size}")
```

Change `12` to `15` and run again. You should see `Team size: 15`.

## 2. Count new members

Use `var` when a value will change. Here `if` checks whether the new members fit before adding them. Ochre calls `main` automatically.

```ochre runnable {"stdout":"Team size: 15\n"}
fn main() {
    var size = 12
    let joining = 3
    if size + joining <= 15 {
        size += joining
    }
    println("Team size: {size}")
}
```

Change `joining` to `4`. The group would exceed the limit, so the size stays at 12. Try replacing `var` with `let` and read the diagnostic.

## 3. Look up a role

A map stores values by key. A missing name gives you an empty [Option](/docs/learn/option-and-result). The operator `??` supplies a fallback.

```ochre runnable {"stdout":"Elorm: Unassigned\n"}
fn main() {
    let roles = #{"Ama": "Lead", "Kofi": "Designer"}
    let name = "Elorm"
    let role = roles[name] ?? "Unassigned"
    println("{name}: {role}")
}
```

Change `"Elorm"` to `"Kofi"`. You should see `Kofi: Designer`.

## 4. Save a snapshot of team hours

Each position holds one person’s scheduled hours. Index zero selects the first person. Reduce their hours and compare the two schedules.

```ochre runnable {"stdout":"Before: [8, 6]\nAfter:  [5, 6]\n"}
fn main() {
    var current = [8, 6]
    let original = current
    current[0] -= 3
    println("Before: {original}")
    println("After:  {current}")
}
```

**Try it:** Change index `0` to `1`. The `Before` line stays `[8, 6]`. The `After` line changes from `[5, 6]` to `[8, 3]`.

## Keep going

[Install Ochre and run a local file](/docs/learn/installation-and-first-program), or stay in the browser and learn [variables and types](/docs/learn/variables-mutability-and-types). If a Run button stays on **Loading…**, you can still copy the example into the CLI and run it there.
