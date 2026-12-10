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

### SPEC-MOD-001 — File-relative imports

**Defined.** A relative import is resolved from the importing file, not from the process working directory. Imported declarations are available by their ordinary names. A shared source file imported through both arms of a diamond is loaded once when both paths resolve to the same canonical file.

**Alpha.7 implementation:** CLI VM and native AOT both resolved the ordinary diamond and the equivalent ./sub/../shared.och spelling. The browser target does not resolve local imports. See [Modules & Imports](/docs/learn/modules-and-imports) and [compiler issue #8](https://github.com/ochre-sh/ochre/issues/8).

### SPEC-MOD-002 — Conflicting declarations

**Defined.** Declaring the same function twice in the same declaration scope is an error even when the signatures differ. Importing different files does not isolate conflicting top-level declarations or cause the last declaration to win. Duplicate type names, fields in a struct declaration, enum variants in an enum declaration, and parameter names in one parameter list are rejected. A binding in an inner lexical scope may shadow an outer binding; this is not a duplicate declaration in the outer scope.

```ochre error {"diagnostic":"duplicate function declaration"}
fn quote() -> Int { return 10 }
fn quote() -> Int { return 20 }
fn main() { println(quote()) }
```

**Alpha.7 implementation:** CLI check/run/build rejected duplicate functions; deployed WASM also rejected the single-file fixture. The CLI reported both import sites' declaration files for cross-file conflicts in either import order. **Open question:** Repeated field names inside a struct *initializer*, as opposed to a declaration, currently leave the last value in the tested case. This draft does not promise that behavior.
