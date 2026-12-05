---
title: Cranelift Native Compilation
section: internals
slug: cranelift-aot
order: 5
eyebrow: Internals · 05
description: Inside ochre-codegen — lowering Ochre's AST to Cranelift SSA IR, short-circuit basic blocks, object file emission, and linking with cc.
status: experimental
---

`ochre-codegen` compiles Ochre programs to native x86_64 and AArch64 machine code using **Cranelift** (`cranelift-codegen`, `cranelift-frontend`, `cranelift-object` `0.116`).

## Lowering Pipeline

1. **Function Declaration:** Each Ochre `fn` is declared in an `ObjectModule` with native Cranelift types (`Int` → `I64`, `Float` → `F64`, `Bool` → `I8`, `Str` → pointer-sized `I64`/`I32`). `fn main()` is exported as `ochre_main`.
2. **SSA Construction (`FunctionBuilder`):** Local variables (`let`/`var`) are mapped to Cranelift `Variable`s, which Cranelift automatically converts to SSA form with phi nodes (block parameters).
3. **Short-Circuit Logical Lowering:** `BinaryOp::And` and `BinaryOp::Or` create `rhs_blk` and `merge_blk` (with an `I8` block parameter). `brif` branches directly to `merge_blk` with `0` (for `false && ...`) or `1` (for `true || ...`), ensuring the right-hand operand is never evaluated when short-circuited.
4. **Control Flow:** `if`/`else`, `while`, and `for i in start..end` lower to explicit basic blocks (`header`, `body`, `step`, `exit`), with a loop stack tracking `break` and `continue` jump targets.
5. **Object Emission & Linking:** `module.finish().emit()` produces a native ELF/Mach-O/COFF `.o` file. `build_executable` writes the object and a small C runtime shim (`ochre_print_*` + `int main()`) to unique per-invocation temp files (`pid` + atomic `BUILD_SEQ`) and links them with `cc -O2`.

## Differential Verification

`ochre-codegen` includes differential tests for selected common programs. The independent alpha.4 retest confirmed the original side-effecting boolean program runs identically in the VM and AOT. This is not blanket parity: [Float exceptional arithmetic and display](/docs/reference/known-issues#floating-point-behavior-differs-between-vm-and-native-aot) still differ. See the [compatibility matrix](/docs/reference/compatibility-matrix) before building.
