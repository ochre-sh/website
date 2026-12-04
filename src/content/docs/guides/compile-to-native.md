---
title: Compile to Native Machine Code
section: guides
slug: compile-to-native
order: 5
eyebrow: Guides · 05
description: Compile supported Ochre programs to native executables via Cranelift AOT with ochre build, understand prerequisites, and benchmark against the VM.
status: experimental
---

`ochre build` compiles supported Ochre programs directly to native machine code using **Cranelift** (written in pure Rust — no LLVM installation needed) and links a native executable via your system C compiler (`cc`).

> [!IMPORTANT] Supported Native Subset & Prerequisites (`v0.1.0-alpha.4`)
> - **Supported in `ochre build`:** `Int`, `Float`, `Bool`, `Str` literals, named functions, recursion, `let`/`var`, arithmetic/comparisons, short-circuit `&&`/`||`, `if`/`else`, `while`, `for i in a..b`, `break`/`continue`, `print`/`println`.
> - **Not yet in AOT (run on VM instead):** `struct`, `enum`, `List`, `Map`, closures, string interpolation, `Option`/`Result`, `spawn`, channels, `json_parse`, `http_serve`.
> - **Linker prerequisite:** Linking an executable requires a system C compiler (`cc`, e.g. `gcc` or `clang`) and links dynamically against system `libc`. Use `--emit-obj` to emit a `.o` object file without invoking `cc`.

## Step 1: Write a Compute-Heavy Program (`fib.och`)

```ochre runnable
fn fib(n: Int) -> Int {
    if n <= 1 {
        return n
    }
    return fib(n - 1) + fib(n - 2)
}

fn main() {
    println(fib(22))
}
```

## Step 2: Build and Run the Native Binary

```bash
# Compile and link a native executable
ochre build fib.och -o fib

# Execute the compiled binary
./fib
```

### Expected Output

```text
17711
```

## Step 3: Emit a Relocatable Object File (Optional)

If you want to inspect machine code or link with custom flags:

```bash
ochre build fib.och --emit-obj -o fib.o
objdump -d fib.o | head -n 40
```

## Step 4: Benchmark VM vs. Native AOT

On `examples/bench_fib.och` (`fib(35) = 9,227,465`):

| Execution Mode | Command | Measured Runtime |
| :--- | :--- | :--- |
| Bytecode VM | `ochre examples/bench_fib.och` | `61.62s` |
| Cranelift Native AOT | `ochre build examples/bench_fib.och -o fib && ./fib` | **`0.37s`** (~166x faster) |

## Semantic Parity with the VM

As of `v0.1.0-alpha.4`, `ochre-codegen` lowers `&&` and `||` with true short-circuit basic blocks and is verified with automated VM-vs-AOT differential tests so supported programs produce byte-for-byte identical output on both backends.
