---
title: Working with a coding agent
section: learn
slug: alpha-9
order: 1.4
eyebrow: Learn · Alpha.9
description: Explore an Ochre project offline, narrow a change to one function and verify the result with the same tools your agent uses.
status: experimental
---

[Install alpha.9](/docs/learn/installation-and-first-program) to follow along in your terminal. The browser can run the greeting below. Project inspection and verification use the CLI.

## Delegate the task

You can start without reading Ochre syntax. Open a project in your own coding agent with the Ochre CLI installed. Give it the following request.

> Build a greeting in Ochre. A name with extra spaces around it should print “Hello, Ama!” for Ama. Preserve spaces inside “Ama Mensah”. Use the offline guide, add tests for both examples and run ochre verify. Show me the outputs and any skipped checks. Ask before installing a dependency.

Review the examples it returns. If the tests were skipped, ask the agent to add them and rerun verification. For ongoing work, ask it to preview `ochre agent init` and show you the proposed project instructions. Ochre supplies the tools. Your coding agent handles the request.

## Choose an Agent Kit format

Run the preview from your project directory. The default format uses `AGENTS.md`. If your coding agent looks for a tool-specific file, choose an adapter. For example, the Codex adapter uses `.agents/skills/ochre/SKILL.md`.

```sh
ochre agent init --adapter codex
```

Read the proposed instructions. Add `--write` to the same command when you want to apply them. Run `ochre agent init --help` for the available formats. The [interactive Agent Kit preview](/#agent-kit) shows the paths without touching your project.

## Read a diagnostic

If a field is spelled `nme` instead of `name`, the checker can suggest the declared field. Run `ochre check --json` to give your agent the location and the suggestion. Review the proposed edit, then check again. Alpha.9 can report several independent errors in one pass.

[Try a field typo, a type mismatch or an invalid Void return](/#diagnostics) in the browser. Each example uses the WebAssembly compiler. Project verification runs in the CLI.

## Run the starting program

In a terminal, create a new project and enter its directory.

```sh
ochre init welcome
cd welcome
```

Replace the contents of `src/main.och` with these two lines and save the file.

```ochre runnable {"stdout":"Hello,   Ama  !\n"}
fn greet(name: Str) => "Hello, " + name + "!"
say(greet("  Ama  "))
```

Run `ochre run` in the directory containing `ochre.toml`. The first line defines the function. The second calls it and prints the result, including the extra spaces. After each edit, save the file and run the same command again.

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

Replace the starting program with this version and run `ochre run` again. Try a name with two words. Only the surrounding spaces should disappear.

```ochre runnable {"stdout":"Hello, Ama Mensah!\n"}
fn greet(name: Str) => "Hello, " + name.trim() + "!"
say(greet("  Ama Mensah  "))
```

## Check the change

If verification reports `Skip tests`, it has no test for the greeting. Code that prints `HelloAma` can still pass type checking. Replace the file with this complete version to check the exact output on the CLI.

```ochre test {"filename":"main.och","diagnostic":"test result: 1 passed, 0 failed"}
fn greet(name: Str) => "Hello, " + name.trim() + "!"

say(greet("  Ama  "))

test "trim surrounding spaces and preserve internal spaces" {
    assert(greet("  Ama  ") == "Hello, Ama!")
    assert(greet("  Ama Mensah  ") == "Hello, Ama Mensah!")
}
```

Run these commands from the project directory. The native check is expected to reject this use of strings.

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
