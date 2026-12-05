---
title: Build a CLI Application
section: guides
slug: build-a-cli
order: 1
eyebrow: Guides · 01
description: Build a command-line log filter with arguments, file reads, line numbers, and Result error handling.
status: stable-alpha
---

Build a log filter that takes a filename and a search term, then prints matching lines with their original line numbers. You need Ochre alpha.4 and a terminal; the browser playground cannot read a file from your computer.

## Step 1: Decide what the command accepts

Use two arguments: the filename and the search term. Check the size of `args()` before indexing. Quote a search term containing spaces in your shell. Matching is case-sensitive; `ERROR` is not the same as `error`.

## Step 2: Read the file and report matches

Save this as `loggrep.och`. `read_file(path)?` stops the search early if the file cannot be read. The loop increments the line number even when a line does not match, so output points back to the original file. The caller matches on `Ok` and `Err` to decide what to print.

```ochre cli {"stdout":"2: ERROR disk full\n4: ERROR timeout\n--- Found 2 matching line(s) ---\n","stdin":"","args":["server.log","ERROR"],"filename":"loggrep.och","files":{"server.log":"INFO boot\nERROR disk full\nINFO ready\nERROR timeout\n"}}
fn search_file(path: Str, query: Str) -> Int!Str {
    let contents = read_file(path)?
    let lines = split(contents, "\n")
    var matches = 0
    var line_no = 1

    for line in lines {
        if contains(line, query) {
            println("{line_no}: {line}")
            matches += 1
        }
        line_no += 1
    }
    return Ok(matches)
}

fn main() {
    let cli_args = args()
    if len(cli_args) < 2 {
        println("Usage: ochre loggrep.och <file> <query>")
        return
    }

    let path = cli_args[0]
    let query = cli_args[1]

    match search_file(path, query) {
        Ok(count) => println("--- Found {count} matching line(s) ---"),
        Err(msg) => println("error: could not read '{path}': {msg}"),
    }
}
```

## Step 3: Make a fixture and try it

```bash
printf 'INFO boot\nERROR disk full\nINFO ready\nERROR timeout\n' > server.log
ochre run loggrep.och -- server.log ERROR
```

You should see:

```text
2: ERROR disk full
4: ERROR timeout
--- Found 2 matching line(s) ---
```

Run the same command with `WARN` to see zero matches, or replace the filename with `missing.log` to see the file error. If the file exists elsewhere, pass its path relative to your current directory or use an absolute path. This sample prints errors; it does not promise nonzero exit codes for shell automation.

## Step 4: Test matching without a file

This smaller program uses in-memory text to isolate the matching behavior. Its assertion fails if the count changes.

```ochre runnable {"stdout":"matched 2 error lines\n"}
fn count_matches(text: Str, query: Str) -> Int {
    let lines = split(text, "\n")
    let hits = filter(lines, (line) => contains(line, query))
    return len(hits)
}

fn main() {
    let sample = "INFO boot\nERROR disk full\nINFO ok\nERROR timeout"
    let found = count_matches(sample, "ERROR")
    assert(found == 2)
    println("matched {found} error lines")
}
```

Next, try extracting the two implementations' matching condition into one helper so you can test the same code the command uses.
