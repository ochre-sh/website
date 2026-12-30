---
title: CLI Commands
section: reference
slug: cli
order: 5
eyebrow: Reference · 05
description: Complete command-line reference for the ochre binary — run, build, check, fmt, test, init, disasm, lsp, repl, and upgrade.
status: stable-alpha
---

## Project tools in alpha.9

| Command | Purpose |
| --- | --- |
| `ochre guide --search trim` | Find offline examples and signatures |
| `ochre map --json` | List project declarations, including partial results on errors |
| `ochre show greet` | Inspect a definition |
| `ochre context greet --budget 800` | Collect nearby code with an estimated token limit |
| `ochre agent init` | Preview the Agent Kit before adding `--write` |
| `ochre check --target native --json` | Identify native compatibility problems |
| `ochre verify --json` | Inspect verification results by stage |
| `ochre cache verify` | Check cached packages against the lockfile without modifying them |
| `ochre cache repair --offline` | Attempt to restore locked packages from local files |
| `ochre bench --json` | Run local benchmark controls |

Follow the [guided project change](/docs/learn/alpha-9) for an end-to-end example.

All Ochre tools live inside a single executable (`ochre`). Check your installed version with `ochre --version`.

## Project commands

Run `ochre check` and `ochre run` inside a project to use its entry. Use `ochre deps` to install and verify dependencies, including registry dependencies of other packages. Both `ochre update` and `ochre deps --update` refresh compatible dependency versions within the ranges in `ochre.toml` and update `ochre.lock`. Use `ochre add elorm/team --as staff` and `ochre remove staff` to manage dependency declarations. Publishers can use `ochre login`, `ochre publish --dry-run`, `ochre publish` and `ochre yank elorm/team@1.0.0`. See [remote packages](/docs/guides/packages).

## Running Programs

```bash
# Shorthand execution with optional script arguments
ochre app.och
ochre app.och -- arg1 arg2 --flag

# Explicit subcommand (use `--` to forward hyphenated flags cleanly)
ochre run app.och -- arg1 arg2 --flag
```

Use `--` after the file path when forwarding flags or negative numbers. The separator is not included in the script’s arguments. In alpha.9, `ochre run -- arg1` forwards arguments to the project entry. On alpha.8, `ochre run` with no file runs the nearest project's entry, but `ochre run -- arg1` can interpret the first argument as a source path. To pass arguments to a project, explicitly name its entry, for example `ochre run src/main.och -- arg1`.

Save the following as `args.och`. Run `ochre run args.och -- -2 --verbose`. The output includes the two literal arguments on separate lines:

```ochre cli {"args":["-2","--verbose"],"stdout":"-2\n--verbose\n"}
fn main() {
    for arg in args() {
        say(arg)
    }
}
```

## Complete Subcommand Reference

| Command | Flags | Description |
| :--- | :--- | :--- |
| `ochre <file.och> [args...]` | — | Type-check and execute a file on the bytecode VM |
| `ochre run <file.och> [-- args...]` | — | Explicit run subcommand with argument forwarding |
| `ochre build <file.och>` | `-o <path>`, `--emit-obj` | Compile supported programs to native machine code via Cranelift AOT |
| `ochre check <file.och>` | — | Parse and type-check without executing |
| `ochre fmt <file.och>` | `-w` / `--write`, `--check` | Formatter; preserves token boundaries, comments, and raw strings |
| `ochre test [path]` | — | Discover and run named `test "..." { ... }` blocks and parameterless `fn test_*()` (`Void` or `T!E`) tests in isolated VMs (default: `.`) |
| `ochre init [name]` | — | Scaffold an Edition 2026 project (`ochre.toml` + `src/main.och`; refuses to overwrite existing files) |
| `ochre add <pkg>` | `--version <range>`, `--as <alias>` | Add a registry package dependency and update `ochre.lock` |
| `ochre remove <name>` | — | Remove a dependency from `ochre.toml` and refresh `ochre.lock` |
| `ochre deps` | `--update` | Install and verify locked dependencies; with `--update`, refresh compatible versions and update the lockfile |
| `ochre update` | — | Refresh compatible dependency versions and update `ochre.lock` (equivalent to `ochre deps --update`) |
| `ochre login` | — | Save a registry publishing token from stdin |
| `ochre publish` | `--dry-run` | Pack and publish a deterministic package archive to the registry |
| `ochre yank <pkg@ver>` | — | Withdraw a broken release from new resolution while preserving existing locks |
| `ochre disasm <file.och>` | — | Print compiled bytecode instructions for every chunk |
| `ochre build-info` | — | Print machine-readable version, commit revision, and target JSON |
| `ochre lsp` | — | Start the Language Server Protocol server over stdio |
| `ochre repl` | — | Launch the interactive REPL (default when invoked with no arguments) |
| `ochre upgrade` | — | Invoke the installer for this executable’s directory; uses the latest release by default |

## Installer Environment Variables

Both `install.sh` and `install.ps1` honor these environment variables:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `OCHRE_VERSION` | `latest` | Pin an exact release tag (e.g., `v0.1.0-alpha.9`) |
| `OCHRE_INSTALL_DIR` | `~/.local/bin` (Unix) / `%USERPROFILE%\.ochre\bin` (Win) | Override installation directory |
| `OCHRE_REPO` | `ochre-sh/ochre` | Override GitHub repository |
| `OCHRE_RELEASE_BASE_URL` | GitHub Releases URL | Override download mirror (still verifies `SHA256SUMS.txt`) |

An installer pin does not make an old archive verifiable. The installer rejects an absent or mismatched checksum manifest; versions published before the manifest cannot be installed through the new verified path. A checksum is an integrity check against the downloaded manifest, not a publisher signature. See [Installation](/docs/learn/installation-and-first-program).
