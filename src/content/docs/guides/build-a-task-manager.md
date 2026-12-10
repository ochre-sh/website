---
title: Build a Terminal Task Manager
section: guides
slug: build-a-task-manager
order: 2
eyebrow: Guides · 02
description: Build a terminal checklist with structs, mutable nested state, and a JSON summary export.
status: stable-alpha
---

Build a terminal checklist with commands to add and complete tasks, then export a JSON summary. Tasks live in memory for the current run. The summary is for reading or sharing, **not** a saved state the app can reload.

## Step 1: Model a task and update it

A task needs an ID, a title, and a completion flag. Name the struct `Todo` (since `Task` is reserved for `Task<T>` concurrency handles). Put formatting in an `impl` method so listing and exporting use the same labels. The list is bound to `var` because changing a nested field mutates the list through that binding.

```ochre runnable {"stdout":"1. [x] Design schema\n2. [x] Write tests\n"}
struct Todo {
    id: Int,
    title: Str,
    done: Bool,
}

impl Todo {
    fn format(self) -> Str {
        let box = if self.done { "[x]" } else { "[ ]" }
        return "{self.id}. {box} {self.title}"
    }
}

fn main() {
    var tasks = [
        Todo { id: 1, title: "Design schema", done: true },
        Todo { id: 2, title: "Write tests", done: false },
    ]

    // Mutate nested struct field inside a var List (Copy-on-Write)
    tasks[1].done = true

    for t in tasks {
        println(t.format())
    }
}
```

## Step 2: Add the command loop and summary export

Save this complete program as `tasks.och`. `add` assigns a new ID; `done` converts an ID to a zero-based list index. That lookup works because this sample never deletes tasks or reorders them. `save` formats the current labels, encodes the list as JSON, and checks the result of `write_file`.

```ochre cli {"stdout":"Ochre Task Manager — commands: add, list, done, save, quit\n> Title: Added task.\n> 1. [ ] Design schema\n> Task ID: Marked complete.\n> 1. [x] Design schema\n> Saved to tasks.json\n> ","stdin":"add\nDesign schema\nlist\ndone\n1\nlist\nsave\nquit\n","args":[]}
struct Todo {
    id: Int,
    title: Str,
    done: Bool,
}

impl Todo {
    fn format(self) -> Str {
        let box = if self.done { "[x]" } else { "[ ]" }
        return "{self.id}. {box} {self.title}"
    }
}

fn save_summary(path: Str, tasks: List<Todo>) -> Void!Str {
    let labels = map(tasks, (t) => t.format())
    let payload = json_stringify(labels)
    return write_file(path, payload)
}

fn main() {
    var tasks: List<Todo> = []
    var next_id = 1
    var running = true

    println("Ochre Task Manager — commands: add, list, done, save, quit")
    while running {
        let cmd = trim(input("> "))
        if cmd == "add" {
            let title = trim(input("Title: "))
            if len(title) > 0 {
                tasks = push(tasks, Todo { id: next_id, title: title, done: false })
                next_id += 1
                println("Added task.")
            }
        } else if cmd == "list" {
            if len(tasks) == 0 {
                println("(no tasks yet)")
            } else {
                for t in tasks {
                    println(t.format())
                }
            }
        } else if cmd == "done" {
            let idx = int(trim(input("Task ID: "))) - 1
            if idx >= 0 && idx < len(tasks) {
                tasks[idx].done = true
                println("Marked complete.")
            } else {
                println("Invalid task ID.")
            }
        } else if cmd == "save" {
            match save_summary("tasks.json", tasks) {
                Ok(_) => println("Saved to tasks.json"),
                Err(e) => println("Save failed: {e}"),
            }
        } else if cmd == "quit" || cmd == "" {
            running = false
        } else {
            println("Unknown command: {cmd}")
        }
    }
}
```

## Step 3: Try an add–complete–export session

```bash
printf 'add\nDesign schema\nlist\ndone\n1\nlist\nsave\nquit\n' | ochre run tasks.och
cat tasks.json
```

The first listing shows `1. [ ] Design schema`; the second shows `1. [x] Design schema`. The exported file contains:

```text
["1. [x] Design schema"]
```

For an interactive session, run `ochre run tasks.och` without the pipe. Use `quit` or a blank command to exit. If saving fails, check that the current directory is writable. `save` overwrites that directory's `tasks.json`, so use a fresh demo folder with no existing file of that name.

## Step 4: Decide what to build next

A genuine reload feature needs a structured file containing IDs, titles, and completion flags separately, plus validation when loading and a rule for restoring `next_id`. Keep the display summary separate from the data file.
