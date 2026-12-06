---
title: Installation & First Program
section: learn
slug: installation-and-first-program
order: 3
eyebrow: Learn · 03
description: Install Ochre v0.1.0-alpha.5 with fail-closed SHA-256 verification, verify your installation, and run your first .och program.
status: stable-alpha
---

Use this chapter when you want to work with local files or run Ochre outside the browser. If you just want to try the syntax, start with the [five-minute tour](/docs/learn/five-minute-tour).

## Installing Ochre

The installers download a release binary and verify it using the release's `SHA256SUMS.txt`. They stop rather than install an archive they cannot verify. Set `OCHRE_VERSION` to pin a release; the pinned examples on this page use alpha.5.

### Linux & macOS

```bash
# Install the latest release
curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/main/install.sh | sh

# Or pin a specific version
curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/main/install.sh | OCHRE_VERSION=v0.1.0-alpha.5 sh
```

### Windows (PowerShell)

```powershell
# Install the latest release
irm https://raw.githubusercontent.com/ochre-sh/ochre/main/install.ps1 | iex

# Or pin a specific version
$env:OCHRE_VERSION="v0.1.0-alpha.5"; irm https://raw.githubusercontent.com/ochre-sh/ochre/main/install.ps1 | iex
```

### Build from source with Cargo

```bash
cargo install --git https://github.com/ochre-sh/ochre --tag v0.1.0-alpha.5 ochre-cli
```

### Verify Your Installation

```bash
ochre --version
```

```text
ochre 0.1.0-alpha.5
```

A different version can mean another installation is earlier on PATH. Check `command -v ochre` on Linux/macOS or `Get-Command ochre` in PowerShell. If the command is not found, follow the installer's PATH instructions, open a new terminal, and try again. If the checksum fails, check the pinned tag and retry; do not bypass verification.

## Your First Program

Create a file named `hello.och` (or run it directly below). `fn main()` is the entry point for this example. The braces after it enclose the program body; the braces inside the string insert values into the printed line.

```ochre runnable {"stdout":"Hello from Ochre (2026)!\n"}
fn main() {
    let language = "Ochre"
    let year = 2026
    println("Hello from {language} ({year})!")
}
```

### Expected Output

```text
Hello from Ochre (2026)!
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
ochre my-app/src/main.och
```

## Essential Everyday Commands

| Command | Purpose |
| :--- | :--- |
| `ochre app.och` | Type-check and run on the bytecode VM |
| `ochre check app.och` | Syntax and type-check without executing |
| `ochre fmt -w app.och` | Format code in place (preserves comments & raw strings) |
| `ochre test` | Discover and run all `fn test_*()` functions |
| `ochre repl` | Start an interactive session |

## Common mistake: a misspelled function

If the file runs in the browser but not the CLI, start with `ochre check hello.och` and read the first diagnostic. For example, `print_line` is not the name of the printing built-in; use `println`:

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
    println("Trying {lang} — rating: {rating}/10")
}
```

</details>
