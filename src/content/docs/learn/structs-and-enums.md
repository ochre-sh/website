---
title: Structs & Enums
section: learn
slug: structs-and-enums
order: 8
eyebrow: Learn · 08
description: Model domain data with structs, attach methods with impl blocks, and define algebraic tagged enums with data payloads.
status: stable-alpha
---

Use a struct when a value needs several things at once, such as both the width and height of a rectangle. Use an enum when it must be one of several things, such as an order that is pending, shipped, or delivered. A variant can hold extra details relevant to that particular state.

## Give a field a default

```ochre runnable {"stdout":"Member\n"}
struct Member { name: String, role: String = "Member" }
let name = "Ama"
let person = Member { name }
say(person.role)
```

The local variable supplies the name. Set `role: "Lead"` in the constructor to override the default.

## Group related values in a struct

Define the fields and their types once, then supply each required field when you create a value. Use a dot to read one field.

```ochre runnable {"stdout":"Width: 8\n"}
struct Rect {
    width: Int,
    height: Int,
}

fn main() {
    let wall = Rect { width: 8, height: 5 }
    say("Width: {wall.width}")
}
```

Expected output: `Width: 8`.

## Put a calculation on the struct

When code repeats a calculation for the same kind of value, attach a method with `impl`. Inside `area`, `self` refers to the rectangle that called the method.

```ochre runnable {"stdout":"area=40, square=false\nsq area=36, square=true\n"}
struct Rect {
    width: Int,
    height: Int,
}

impl Rect {
    fn area(self) -> Int {
        return self.width * self.height
    }

    fn is_square(self) -> Bool {
        return self.width == self.height
    }
}

fn main() {
    let r = Rect { width: 8, height: 5 }
    let sq = Rect { width: 6, height: 6 }
    say("area={r.area()}, square={r.is_square()}")
    say("sq area={sq.area()}, square={sq.is_square()}")
}
```

### Expected Output

```text
area=40, square=false
sq area=36, square=true
```

## Mutable Struct Fields (`var`)

Just like collections, mutating a struct field requires the owning variable to be declared with `var` — and uses Copy-on-Write so snapshots remain unchanged:

```ochre runnable {"stdout":"now=5, start=0\n"}
struct Counter {
    label: String,
    count: Int,
}

fn main() {
    var c = Counter { label: "hits", count: 0 }
    let start = c
    c.count += 5
    say("now={c.count}, start={start.count}")
}
```

### Expected Output

```text
now=5, start=0
```

## Choose a state with an enum

An `enum` sets out the possible variants. Use a plain variant such as `Pending` when it needs no details, or a variant such as `Paid(Int)` when it carries a value. A card decline can carry a reason without forcing pending orders to have one.

```ochre runnable {"stdout":"Payment.Pending\nPayment.Paid(4900)\nPayment.Failed(card declined)\n"}
enum Payment {
    Pending,
    Paid(Int),
    Failed(String),
}

fn main() {
    say(Payment.Pending)
    say(Payment.Paid(4900))
    say(Payment.Failed("card declined"))
}
```

The output prints each variant name and, when present, its payload. In the [next chapter](/docs/learn/pattern-matching), use `match` to give each state its own behavior and read the value it carries.

## Common Mistake: Missing a Struct Field

```ochre error {"diagnostic":"missing field `age` in struct `User`"}
struct User {
    name: String,
    age: Int,
}

fn main() {
    let u = User { name: "Ada" }
}
```

The compiler reports: `missing field 'age' in struct 'User'`.

## Exercise

Add an `Overpaid(Int)` variant to `Payment`, where the integer is the excess in cents. Construct and print a value such as `Payment.Overpaid(300)`, then continue to [pattern matching](/docs/learn/pattern-matching) to use the number inside that variant.
