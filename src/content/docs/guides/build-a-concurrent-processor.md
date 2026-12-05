---
title: Build a Concurrent Task Processor
section: guides
slug: build-a-concurrent-processor
order: 4
eyebrow: Guides · 04
description: Build a fan-out/fan-in processor with spawn, join, typed channels, and explicit shutdown.
status: stable-alpha
---

Build a batch processor for three independent jobs. Each does a little numeric work and sends a completion event. At the end, the program prints how many events arrived and the sum of the job results. Use the terminal: this example needs native worker threads, not the browser playground.

## Step 1: Separate job results from progress events

A `Task<Int>` returns one number through `join`. The `Channel<Str>` carries status messages separately, so you can consume events while jobs are still running. The work here is a repeatable calculation rather than file I/O; you can replace it later without changing the coordination.

## Step 2: Launch, collect, and close

Save this as `processor.och`. The coordinator joins all three workers before closing the shared channel. That makes it the one place responsible for signaling completion; a worker cannot close the channel while its peers still have events to send. The receiver exits when `recv` yields `None`.

```ochre cli {"stdout":"events=3, grand_total=718308\n","stdin":"","args":[]}
fn heavy_work(job_id: Int, rounds: Int) -> Int {
    var acc = 0
    for i in 1..rounds {
        acc += (i * job_id) % 97
    }
    return acc
}

fn main() {
    let events: Channel<Str> = channel()

    let w1 = spawn {
        let res = heavy_work(1, 5000)
        send(events, "worker-1 finished: {res}")
        return res
    }

    let w2 = spawn {
        let res = heavy_work(2, 5000)
        send(events, "worker-2 finished: {res}")
        return res
    }

    let w3 = spawn {
        let res = heavy_work(3, 5000)
        send(events, "worker-3 finished: {res}")
        return res
    }

    let summary_task = spawn {
        let total = join(w1) + join(w2) + join(w3)
        close(events)
        return total
    }

    var received = 0
    var active = true
    while active {
        match recv(events) {
            Some(line) => {
                received += 1
            },
            None => {
                active = false
            },
        }
    }

    let grand_total: Int = join(summary_task)
    println("events={received}, grand_total={grand_total}")
}
```

## Step 3: Run and check the totals

```bash
ochre run processor.och
```

Expected output:

```text
events=3, grand_total=718308
```

The queue preserves arrival order, not worker-number order. The sample counts events rather than printing their nondeterministic order; to see it, add `println(line)` immediately after incrementing the count. If the receiver waits forever after you change the example, make sure every worker can finish and that the coordinator still closes the channel after joining. The deterministic total does not establish a speedup; measure serial and parallel workloads on the same machine before drawing a performance conclusion.
