---
title: Working with a coding agent
section: learn
slug: alpha-9
order: 1.4
eyebrow: Learn · Alpha.9
description: Explore an Ochre project offline, narrow a change to one function and verify the result with the same tools your agent uses.
status: experimental
---

**Alpha.9 release candidate.** The public installer and playground still use alpha.8. These terminal commands require the [candidate source](https://github.com/ochre-sh/ochre/tree/7be48da9c69eb7c45fb48ddd970293080a617e72).

## Give the agent a small task

Imagine a directory that prints a greeting for each member. A name arrives with extra spaces. Give your agent a concrete example and a boundary.

> Update greet so a name like “  Ama  ” prints “Hello, Ama!”. Preserve spaces inside names. Add a test and show me the verification result. Leave the stored name unchanged.

From the project root, preview the Agent Kit with `ochre agent init`. Review the proposed instructions before running `ochre agent init --write`. The kit supplies local guidance. You choose which agent to use and what it can access.

## Find the code

```sh
ochre map
ochre show greet
ochre context greet --budget 800
```

Start with the project map, inspect the definition, then request a compact view of its surroundings. A map can be partial when the project has errors. Context estimates token use and finds possible callers by name. Check those matches before changing a public function.

## Discover a method offline

```sh
ochre guide --search trim
ochre guide methods
```

The guide includes examples you can run locally. Use `name.trim()` when you need a cleaned copy. For a route like `/go/blue?next=a?b`, `split_once("?")` preserves the second question mark. Check the list length before reading the second element. A missing separator returns a one-element list.

## Check the change

```sh
ochre check --json
ochre fmt --write src/main.och
ochre verify
ochre check --target native
```

The checker can report several independent errors in one pass. Fix the first syntax error and check again if later messages look related. Formatting without `--write` prints a preview. Review the diff and the tests even when verification succeeds.

Check the target you plan to ship. A program can pass on the VM and produce `E0301` on the native compiler. For example, a call to `args()` needs the VM. Keep that program on the VM or change how it receives input.

## Measure a change

Run `ochre bench --json` for local controls. Use `ochre bench --compare baseline.json --json` with a compatible saved baseline on the same machine. These measurements describe the selected workloads. They do not measure how often an agent solves a task.
