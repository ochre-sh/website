# Post-alpha.8 specification and documentation — UNRELEASED

> **Release boundary:** `v0.1.0-alpha.8` (`fcfb3d71ce01419aba31f77388e4fa747d060f32`) remains the official toolchain and production playground runtime. This is proposed next-release wording for review, not part of the published Working Draft. Keep it outside `src/content/docs`, navigation, sitemap, search indexes, crawler files and playground examples. No next-release number is assumed.

**Evidence and status:** baseline observations come from the independent alpha.8 evaluation. The proposed contracts below follow the maintainer engineering report and website handoff for compiler PRs [#19](https://github.com/ochre-sh/ochre/pull/19), [#20](https://github.com/ochre-sh/ochre/pull/20), [#21](https://github.com/ochre-sh/ochre/pull/21), [#22](https://github.com/ochre-sh/ochre/pull/22), [#23](https://github.com/ochre-sh/ochre/pull/23), and reported integration revision `488e2c05c0c1f5de1a63c7a51e78b1d412eee9b0`. All five PRs were open and unmerged at review on December 17, 2026. Maintainer-reported workspace tests, app replays and target checks are not independent execution of the integration revision or proof of an official release. Revalidate on the eventual published artifact. Code below is proposed documentation, not executable alpha.8 examples.

## 1. Functions and closures (PR #19; compiler issue #18)

**Official alpha.8:** The checker rejects an explicit `return 4` from a Void function, but a value-producing block tail or expression body can pass check and become observable in VM/WASM even when the call's static type is Void. Native printing of Void is unsupported. Retain the caveat in Known Issues and the current specification until the official fix is verified.

**Proposed next-release rule (SPEC-FN-001/002):** An explicitly `Void` expression-bodied function, method or closure rejects a body that is neither Void nor diverging. A block-bodied Void function, method or closure permits discarded function or method calls as statements, including a final call. A pure non-Void tail is rejected. A Void function or explicitly Void closure does not expose a non-Void runtime value. An expression body without a return annotation retains inference. The contract applies to VM, WASM and the supported native subset; it does not expand native capabilities.

```ochre
fn calculate() => 4
fn effect() -> Void => say("ok")
fn terminate() -> Void => exit(1)
fn process() -> Void { calculate() }
```

Each of the following definitions should fail independently:
```ochre
fn bad_value() -> Void => 4
fn bad_call() -> Void => calculate()
fn bad_tail() -> Void { 4 }
```
**Migration:** remove unintended pure tails, use an actual value return type or inferred return type, keep intentionally discarded calls in a block. Test effect-only and diverging expressions (in separate disposable processes), explicit return, discarded and observed values, method/closure forms, and supported VM/WASM/AOT consistency.

## 2. Edition 2026 namespace-qualified types, constructors, enum variants and patterns (PR #21)

**Official alpha.8:** Namespaced calls work, but namespace-qualified type annotations and constructors are not supported. Selectively import an exported type, e.g. `from "@ledger" import Line`. Legacy scripts/projects without an edition retain merged imports. Different declarations already have distinct nominal identities; diagnostics may show opaque names.

**Proposed next-release rule (SPEC-MOD-001/002, type system):** An imported namespace (including a module alias) may qualify an exported type in annotations, generic arguments, fields, payloads, Option and Result positions. Struct literals, enum variants and enum patterns may also use the namespace. For example, after `import "@ledger"`, write `List<ledger.Line>`, `ledger.Line?` or `ledger.Line!Str`. Qualification is an additional option, not a replacement for selective imports. Private declarations stay private; `a.Point` and `b.Point` are distinct nominal types even with identical fields. Diagnostics use readable module-qualified names. Impl blocks remain local to their declaring module; this is not an external extension-method mechanism. Legacy merged imports remain unchanged. Browser WASM does not resolve files or packages; native support remains the existing subset.

Define a module in `geometry.och`:
```ochre
export struct Point { x: Int, y: Int }
export enum Color { Red, Rgb(Int, Int, Int) }
```
In an Edition 2026 project:
```ochre
import "geometry" as geo
from "geometry" import Point

let p: geo.Point = geo.Point { x: 10, y: 20 }
let other: Point = Point { x: 1, y: 2 }
let color = geo.Color.Rgb(1, 2, 3)
match color {
    geo.Color.Red => say("red"),
    geo.Color.Rgb(r, g, b) => say(r + g + b),
}
```
Illustrative output: 6. Selective imported types and namespace-qualified types refer to the same declaration when imported from the same resolved module. Use qualification when two modules export the same name.

**Regression controls:** two Point declarations with same fields, rejected cross-assignment, aliases/selective type identity, private denial, qualified enum variant construction and patterns, formatter roundtrip, local and registry imports. Verify in supported CLI targets and LSP; do not enable in current production playground.

## 3. Nested struct literals in control-flow headers (PR #22)

**Official alpha.8:** A nested struct literal in a call in an if/while/for/match header can be rejected; pre-bind the constructed value or call before entering the header.

**Proposed next-release rule (SPEC-FLOW-001/002 and grammar):** Within control-flow headers, balanced delimiters permit nested struct literals in parentheses, call arguments, list literals, map literals and Some/Ok/Err constructors. An unparenthesized struct literal at the top level of a header remains disallowed. A grouped postfix target preserves parentheses when formatted.

```ochre
struct Item { n: Int }
fn wrap(item: Item) -> Item? { return Some(item) }
match wrap(Item { n: 1 }) {
    Some(item) => say(item.n),
    None => say("none"),
}
if (Item { n: 2 }).n == 2 { say("yes") }
```
Expected VM/WASM output: 1 then yes. `if Item { n: 1 } { ... }` remains invalid. This grammar relaxation does not add AOT support for structs. Test all four header types, balanced delimiters, ambiguous negative cases, and formatter result parity.

## 4. Empty-delimiter splitting (PR #22; intentional compatibility change)

**Official alpha.8:** Tested empty-delimiter splits insert leading and trailing empty strings. Do not replace the published playground examples with the new behavior.

**Proposed next-release rule:** `"abc".split("")` and `split("abc", "")` each return `["a", "b", "c"]`; `"".split("")` returns an empty List. Units are Unicode scalar values, not UTF-8 bytes or grapheme clusters. No artificial boundary empties appear. A base letter plus combining mark may yield two elements.

```ochre
say("abc".split(""))
say(split("é🍍", ""))
say("".split("").len())
```
Expected output is `[a, b, c]`, `[é, 🍍]`, `0` on separate lines. Existing code that removed leading or trailing boundary elements must be migrated; otherwise it may discard the first/last real scalar. Test both forms, empty and nonempty text, supplementary Unicode and combining marks.

## 5. Numeric contracts (PR #22)

**Official alpha.8:** Retain published open-question/observed-behavior wording. Ordinary IEEE binary64 comparisons are verified. Ordering involving NaN in collection operations was not an established contract. Do not conflate integer observations with a complete cross-target normative rule.

**Proposed integer rule (SPEC-NUM-001):** Int is signed 64-bit two's-complement. Addition, subtraction, multiplication and `List<Int>.sum()` wrap modulo 2^64, interpreted as signed. Division/remainder by zero and minimum Int divided/remainder by -1 fail at runtime (error or trap). VM, WASM and supported native arithmetic agree on results or failure; diagnostic presentation may differ. List sums remain restricted to list-capable targets. Wrapping is not checked or saturating arithmetic.

For boundary checks, use `9223372036854775807 + 1` and minimum Int derived via that wrapped result. Verify the documented two's-complement results and all four trap conditions in separate processes. Verify negative signed division/remainder separately and compare target observables.

**Proposed Float rule (SPEC-NUM-002):** Float-list `sort()`, `min()`, `max()` use IEEE 754 total ordering (`total_cmp`): negative NaNs precede negative infinity, finite negatives, -0.0, +0.0, finite positives, positive infinity and positive NaNs. Ordinary `<`, `<=`, `>`, `>=`, `==`, `!=` retain normal IEEE comparisons, including NaN unequal to itself and negative zero equal to positive zero. No promise of identical textual formatting between targets, or native collection support. Verify signed zeros, both signs of NaN, infinities, finite numbers and ordinary comparison controls.

Keep SPEC-NUM-003 JSON rules unchanged unless separately verified.

## 6. Module initialization order and package assets (PR #22)

**Official alpha.8:** A diamond initialization case initialized its common dependency once and showed dependency-first output; a passing case is not an exhaustive normative guarantee. Cycles were rejected. Packages can bundle assets; do not imply a package-cache-relative runtime path API.

**Proposed next-release rule (SPEC-MOD-001):** Edition 2026 top-level statements execute in deterministic dependency-first post-order, once per resolved module identity, including canonicalized diamond imports. Cyclic imports are rejected. Relative filesystem paths are resolved from the process current working directory, not a package cache directory. Callers must arrange or explicitly supply paths for bundled assets. Do not assert a sibling traversal order beyond the specified dependency ordering without release evidence.

Verify a diamond with equivalent relative spellings and observable initializers; shared state should initialize once. Include independent modules, cycle rejection and disposable file-path fixtures.

## 7. Task ownership (already verified in official alpha.8)

Per-test ownership covers directly and transitively spawned tasks. Unjoined workers fail their owning test with a leaked-task diagnostic and cooperative cancellation with a two-second teardown grace period. The independent #14/#15 acceptance cases pass on official alpha.8. An uninterruptible FIFO read can exceed the grace period; cancellation does not guarantee arbitrary host syscalls can be interrupted or external effects reversed. Ordinary `ochre run` does not enforce test-specific leak failure. Preserve this scope in the specification; expanded concurrency features are not implied.

## 8. Package cache verification and repair (PR #20)

**Official alpha.8:** `ochre deps` and locked cache reuse are available. Corrupted archive/extracted-source checks refused invalid content in the independent evaluation; manual recovery can require re-download. The public release does not provide the `ochre cache verify`/repair commands. Both `ochre update` and `ochre deps --update` refresh compatible versions within the manifest ranges.

**Proposed next-release rule:** `ochre cache verify` is a read-only integrity check for locked package archives and extracted contents in `.ochre/store/` against `ochre.lock` digests and archive contents. `ochre cache repair [--offline]` restores missing or corrupted artifacts at the exact locked version and digest, without resolving newer versions or changing `ochre.toml`/`ochre.lock`. Offline repair cannot retrieve a missing or corrupt archive from the network; failure must be reported. Repair differs from update. SHA-256 verification checks integrity against the lockfile; it does not authenticate publisher identity, package behavior or safety.

```sh
ochre cache verify
ochre cache repair --offline
ochre cache repair
```
Test known-good verification with no modifications, missing/changed extracts, missing/changed archive, valid-cache offline recovery, offline failure, online recovery, and unchanged manifest and lockfile. Conduct failure tests against disposable local fixtures/controlled registry; do not mutate production package data.

## 9. Manifest-entry arguments and cross-package LSP (PR #23)

**Official alpha.8:** Use `ochre run src/main.och -- arg`. The manifest-only form `ochre run -- arg` can interpret the first argument as a source filename. LSP accepted installed-package imports; an installed-package hover probe returned null. Do not advertise unreleased editor capabilities as shipped.

**Proposed next-release rule:** `ochre run -- <args...>` forwards arguments to the nearest manifest's configured entrypoint; explicit forms `ochre run <file> -- <args...>` and `ochre run <file> <args...>` remain valid.

```sh
ochre run -- "" "two words" --verbose -2
```
With an entry iterating `args()`, expect an empty string, two words, --verbose, -2, in that order. Test nested cwd and argument-free execution as well.

Cross-package LSP gains hover, go-to-definition and namespace completion triggered by a dot, showing exported symbols. Selective imports are supported. Watch notifications for `ochre.toml`, `ochre.lock`, and `.ochre/` changes trigger refresh. The protocol server's capabilities alone do not prove an editor registers the file watchers or exposes every UI action. Verify real stdio and editor integration using installed packages, namespace and selective imports, changed dependencies and private-name exclusions.

## 10. Release landing checklist

Keep stable specification anchors and existing architecture. After official release verification, apply the above wording:
- `src/content/docs/specification/functions.md` SPEC-FN-001/002, learn functions/control flow, type system: remove the Void caveat and update Known Issues only after the official #18 fix is verified.
- `specification/modules.md` SPEC-MOD-001/002, Learn modules/structs/pattern matching, syntax, type-system and package guide: add namespace-qualified references, nominal diagnostics, initialization and package paths, preserving selective/legacy imports.
- `specification/control-flow.md` SPEC-FLOW-001/002, `specification/expressions.md`, syntax and pattern matching: add grouped nested literals and negative controls.
- `specification/numeric.md` SPEC-NUM-001/002, standard library, string and migration chapters: add integer and total-order contracts and compatibility note for empty split; preserve JSON rules.
- CLI reference, packages guide, Learn modules/testing, LSP-related documentation: add exact cache/forwarding commands and verified protocol capabilities.
- `specification/targets.md` SPEC-TARGET-001, conformance SPEC-CONF-001, compatibility matrix, Known Issues and migration: update the supported-target boundaries and verification dates.

Gates before publishing: verify the real release checksum and build-info; execute all positive/negative examples against the intended published CLI; validate exact output/diagnostics, formatter roundtrips, supported native subset and matching WASM; use controlled registry or read-only public checks; retest actual LSP protocol and editor integration; run typecheck/build/routes/docs verifier and desktop/mobile keyboard UI checks. Preserve the current production WASM until separate release authorization. Update centralized release metadata only once release verification and approval are complete. Remove draft after landing.

## 11. Examples repository integration (approval gated)

The maintainer handoff reports six staged curated projects verified with official alpha.8: hello-world, market-ledger, markdown-generator, concurrent-meter-audit, multi-package-invoice and juice-point-api. Publication/approval remains unverified. No public link should appear yet.

After the repository exists and is approved, verify README, license, source fixtures, release pin, CI and representative projects from a clean clone. Prepare a shared `examplesRepository` destination exported separately from `siteLinks` in `src/site-links.ts` (the latter feeds mobile navigation automatically). Add a restrained semantic Examples anchor using the existing style in the homepage hero CTA area (`src/App.tsx`), a concrete Getting Started link in `src/content/docs/learn/installation-and-first-program.md`, and a standalone external anchor in the existing chapter sidebar (`src/pages/DocsPage.tsx`). Ensure the same homepage and sidebar destination is present in the prerendered static content (`scripts/prerender.mjs`); use the canonical approved URL in the Markdown chapter. Do not feed it to chapter route/search grouping as if it were a local chapter. Follow existing link conventions, keyboard behavior, wrapped/mobile layout, and visible descriptive link text. Verify desktop and mobile navigation and generated HTML with JS disabled. Do not change site architecture or add a placeholder, visible link, navigation destination or badge while approval is pending.

## Deferred architecture

Streaming file operations, bounded channels, and expanded native compilation are future proposals, not implemented capabilities. Keep them out of current runnable examples, API references and supported-target matrices. Do not turn this review draft into a release or publish it as current documentation.

