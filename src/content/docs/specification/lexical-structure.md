---
title: Lexical structure and grammar
section: specification
slug: lexical-structure
order: 2
eyebrow: Specification
description: "How source text becomes tokens, and what the initial grammar does and does not specify."
status: working-draft
---

## SPEC-LEX-001 — Comments and statement separators

**Defined.** A line comment starts with `//` and ends at the next LF line break or end of source. A block comment starts with `/*` and ends at its matching `*/`; block comments can nest. A newline or semicolon separates successive statements. A newline immediately followed by a leading `.` continues a method chain expression rather than ending the preceding statement.

```ochre runnable {"stdout":"5\n"}
/* outer /* inner */ still a comment */
let left = 2; let right = 3
// Both bindings are in scope here.
say(left + right)
```

## SPEC-LEX-002 — Calls and literal forms

**Defined.** Call syntax uses parentheses around its comma-separated argument list, including when that list is empty. In ordinary double-quoted strings, escapes and interpolation are interpreted. In single-quoted raw strings, braces and backslashes are ordinary content.

The following production is a reading aid, not a complete grammar. See the [syntax reference](/docs/reference/syntax) for declaration, statement, and pattern forms.

```text
call-suffix = "(" [expression {"," expression} [","]] ")"
```

**Alpha.8 implementation.** The [tagged lexer](https://github.com/ochre-sh/ochre/blob/v0.1.0-alpha.8/crates/ochre-syntax/src/lexer.rs) recognizes identifiers beginning with an ASCII letter or underscore, followed by ASCII letters, digits, or underscores. The [tagged parser](https://github.com/ochre-sh/ochre/blob/v0.1.0-alpha.8/crates/ochre-syntax/src/parser.rs) checks newline boundaries before selecting a postfix operator while allowing leading-dot method chains across lines.

**Open question.** This draft does not formalize the complete grammar, including where newlines are permitted in a continued expression or the exact character and normalization rules for identifiers.
