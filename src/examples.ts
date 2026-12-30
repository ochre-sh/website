export interface PlaygroundExample {
  id: string;
  label: string;
  code: string;
}


export const EXAMPLES: PlaygroundExample[] = [
  {
    id: "hello",
    label: "First script",
    code: `let team_size = 12
say("Team size: {team_size}")
`,
  },
  {
    id: "route",
    label: "Split a URL · alpha.9",
    code: `let route = "/go/blue?next=a?b"
let parts = route.split_once("?")
say(parts[0].strip_prefix("/go/") ?? "unknown")
if parts.len() == 2 {
    say(parts[1])
}
say(parts.join("?"))
`,
  },
  {
    id: "lists",
    label: "List copies",
    code: `// Welcome to Ochre! Press Ctrl+Enter (or Run) to execute in WebAssembly.

fn main() {
    let lang = "Ochre"
    say("Hello from {lang}!")

    // Copy-on-Write value semantics: this assignment changes \`nums\` and preserves \`snapshot\`
    var nums = [10, 20, 30]
    let snapshot = nums
    nums[1] = 99

    say("nums     = {nums}")
    say("snapshot = {snapshot}")
}
`,
  },
  {
    id: "structs",
    label: "Structs & Match",
    code: `struct User {
    name: String,
    age: Int,
}

enum Role {
    Admin,
    Member(Int),
    Guest,
}

impl User {
    fn greet(self, role: Role) -> String {
        let badge = match role {
            Role.Admin => "admin",
            Role.Member(lvl) => "member(lv.{lvl})",
            Role.Guest => "guest",
        }
        return "Hello, {self.name} (age {self.age}) [{badge}]!"
    }
}

fn main() {
    let ada = User { name: "Ada", age: 28 }
    let grace = User { name: "Grace", age: 35 }
    say(ada.greet(Role.Member(3)))
    say(grace.greet(Role.Admin))
}
`,
  },
  {
    id: "errors",
    label: "Errors",
    code: `// Model failure and absence explicitly: Result (T!E), Option (T?), \`?\`, and \`??\`

fn divide(a: Float, b: Float) -> Float!String {
    if b == 0.0 {
        return Err("division by zero")
    }
    return Ok(a / b)
}

fn ratio_plus_one(a: Float, b: Float) -> Float!String {
    let q = divide(a, b)?
    return Ok(q + 1.0)
}

fn main() {
    let ok_val = ratio_plus_one(10.0, 2.0) ?? 0.0
    let fallback = ratio_plus_one(10.0, 0.0) ?? -1.0
    say("ratio_plus_one(10, 2) = {ok_val}")
    say("ratio_plus_one(10, 0) = {fallback}")

    let detail = match ratio_plus_one(10.0, 0.0) {
        Ok(v) => "success: {v}",
        Err(msg) => "handled error: {msg}",
    }
    say(detail)
}
`,
  },
  {
    id: "closures",
    label: "List functions",
    code: `// TypeScript-style closures with variable capture + map / filter / reduce

fn main() {
    let factor = 3
    let nums = [1, 2, 3, 4, 5, 6]

    let scaled = map(nums, (n: Int) => n * factor)
    let evens = filter(scaled, (n: Int) => n % 2 == 0)
    let total = reduce(evens, 0, (acc: Int, n: Int) => acc + n)

    say("scaled = {scaled}")
    say("evens  = {evens}")
    say("total  = {total}")
}
`,
  },
  {
    id: "json",
    label: "JSON & Raw Strings",
    code: `// Single-quoted raw strings make JSON clean — no backslashes!

fn main() {
    let raw = '{"lang": "Ochre", "fast": true, "speedup": 166}'
    let parsed = json_parse(raw) ?? #{}

    say("lang    = {parsed["lang"] ?? "unknown"}")
    say("speedup = {parsed["speedup"] ?? 0}x")

    let out = json_stringify(#{"status": "ready", "runtime": "wasm"})
    say("encoded = {out}")
}
`,
  },
];

{
  EXAMPLES.splice(1, 0, {
    id: "team",
    label: "Team roster",
    code: `struct Member {
    name: String,
    role: String = "Member",
}

let team = [
    Member { name: "Ama", role: "Lead" },
    Member { name: "Kofi" },
    Member { name: "Elorm" }
]

for index, person in team {
    say("{index + 1}. {person.name} · {person.role}")
}
`,
  }, {
    id: "files",
    label: "Roster file",
    code: `append_file("team.txt", "Ama\\n")
append_file("team.txt", "Kofi\\n")
match read_lines("team.txt") {
    Ok(names) => say(names),
    Err(message) => say(message),
}
`,
  }, {
    id: "typo",
    label: "Fix a typo",
    code: `var count = 2
conut = 3
say(count)
`,
  });
}
