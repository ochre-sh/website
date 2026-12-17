---
title: Modules and declaration resolution
section: specification
slug: modules
order: 12
eyebrow: Specification
description: "Imports, declaration conflicts, and visibility in the current compilation model."
status: working-draft
---

## Modules and declaration resolution

### SPEC-MOD-001 — File-relative imports and Edition 2026 packages

**Defined.** A relative import is resolved from the importing file, not from the process working directory, and may omit the `.och` suffix when no literal file shadows it. A shared source file imported through both arms of a diamond is loaded once when both paths resolve to the same canonical file.

In **Edition 2026** projects (`edition = "2026"` in `ochre.toml`), functions, structs, and enums are private until marked `export`. Callers access exported functions through a module namespace (`import "team"` → `team.size()`, or `import "team" as staff`) or selective imports (`from "team" import size`). In alpha.8, selectively import exported structs and enums to use their type names and constructors; namespace-qualified types and constructors are not yet supported. The `@name` syntax resolves dependencies via `ochre.toml`; registry releases are pinned by SHA-256 in `ochre.lock`. Projects without an `edition` retain legacy merged-import scope.

**Alpha.8 implementation:** CLI VM and native AOT resolve canonical diamonds and extensionless imports; CLI VM and LSP enforce Edition 2026 export visibility and resolve local and registry `@package` dependencies. The browser target does not resolve local or registry imports. See [Modules & Imports](/docs/learn/modules-and-imports), [Packages](/docs/guides/packages), and [compiler issue #8](https://github.com/ochre-sh/ochre/issues/8).

### SPEC-MOD-002 — Conflicting declarations and duplicate fields

**Defined.** Declaring the same function twice in the same declaration scope is an error even when the signatures differ. Duplicate type names, fields in a struct declaration, repeated field names in a struct initializer (`Point { x: 1, x: 2 }`), enum variants in an enum declaration, and parameter names in one parameter list are rejected at compile time. A binding in an inner lexical scope may shadow an outer binding; this is not a duplicate declaration in the outer scope.

```ochre error {"diagnostic":"duplicate function declaration"}
fn quote() -> Int => 10
fn quote() -> Int => 20
say(quote())
```

**Alpha.8 implementation:** CLI check/run/build and deployed WASM reject duplicate functions and repeated struct initializer fields (with a secondary span pointing to the first initialization). In legacy projects without an edition, the CLI reports both declaration files for cross-file conflicts in either import order.
