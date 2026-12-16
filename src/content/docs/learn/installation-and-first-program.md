---
title: Installation & First Program
section: learn
slug: installation-and-first-program
order: 3
eyebrow: Learn · 03
description: Install the Ochre v0.1.0-alpha.8 CLI and run your first script or project.
status: stable-alpha
---

**Start with alpha.8.** Try the [tour](/docs/learn/five-minute-tour) without installing anything. Already using an earlier version? Read the [migration guide](/docs/learn/migrate).

## Install the CLI (SHA-256 verified)

Both installers download the official release archive and verify it against `SHA256SUMS.txt` before installing.

**Linux & macOS:**

```sh
curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/main/install.sh | sh
ochre --version
```

**Windows (PowerShell):**

```powershell
irm https://raw.githubusercontent.com/ochre-sh/ochre/main/install.ps1 | iex
ochre --version
```

Expected output

```text
ochre 0.1.0-alpha.8
```

To build from source instead (requires Rust and Cargo), run `cargo install --git https://github.com/ochre-sh/ochre ochre-cli`. If you see another version, check `command -v ochre` or `Get-Command ochre` in PowerShell, or run `ochre upgrade`.

## Your First Program

Save this as `hello.och`. A script can start with a single statement.

```ochre runnable {"stdout":"Hello, Ochre!\n"}
say("Hello, Ochre!")
```

Run it from your terminal:

```bash
ochre hello.och
```

You can also use the explicit `run` subcommand, or pass arguments to your script:

```bash
ochre run hello.och -- arg1 arg2
```

## Scaffolding a Project

For multi-file projects, use `ochre init` to create a starter layout with `ochre.toml` and `src/main.och`:

```bash
ochre init my-app
cd my-app
ochre check
ochre run
```

## Essential Everyday Commands

| Command | Purpose |
| :--- | :--- |
| `ochre app.och` | Type-check and run on the bytecode VM |
| `ochre check app.och` | Syntax and type-check without executing |
| `ochre fmt -w app.och` | Format code in place (preserves comments & raw strings) |
| `ochre test` | Discover and run named tests and `fn test_*()` functions |
| `ochre repl` | Start an interactive session |

## Common mistake: a misspelled function

If the file runs in the browser but not the CLI, start with `ochre check hello.och` and read the first diagnostic. For example, `print_line` is not the name of the printing built-in; use `say`:

```ochre error {"diagnostic":"undefined identifier `print_line`"}
fn main() {
    print_line("Hello!")
}
```

> [!TIP] Editor Setup
> Ochre ships with a built-in Language Server (`ochre lsp`) plus extensions for Zed (`editors/zed`) and VS Code (`editors/vscode`) in the main repository.

## Exercise

Write a program that stores your favorite language and a rating (`1` to `10`) in two `let` variables and prints a formatted sentence using string interpolation.

<details>
<summary>Show Solution</summary>

```ochre runnable {"stdout":"Trying Ochre — rating: 10/10\n"}
fn main() {
    let lang = "Ochre"
    let rating = 10
    say("Trying {lang} — rating: {rating}/10")
}
```

</details>
