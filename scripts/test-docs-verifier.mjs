import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { extractBlocks, parseMetadata, verify } from "./verify-docs-examples.mjs";

const log = { log() {}, error() {} };
const fence = (info, code) => ["```ochre " + info, code, "```"].join("\n");

function fixture(t, text) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "ochre-docs-verifier-test-"));
  t.after(() => fs.rmSync(cwd, { force: true, recursive: true }));
  fs.writeFileSync(path.join(cwd, "sample.md"), text);
  return cwd;
}

test("extracts only real Ochre fences and tracks source lines", () => {
  const markdown = [
    "heading", "````text", "```ochre runnable {}", "```", "````",
    "  ```ochre runnable {\"stdout\":\"hi\\n\"}", 'fn main() { println("hi") }', "  ```",
    "```ochre check {}", "unfinished",
  ].join("\r\n");
  assert.deepEqual(extractBlocks(markdown), [
    { line: 6, info: 'runnable {"stdout":"hi\\n"}', code: 'fn main() { println("hi") }\n' },
    { line: 9, error: "unterminated Ochre code fence" },
  ]);
});

test("requires explicit intended guarantees and safe fixtures", () => {
  assert.deepEqual(parseMetadata('runnable {"stdout":"  a\\n"}'), {
    mode: "runnable", meta: { stdout: "  a\n" },
  });
  assert.throws(() => parseMetadata('runnable'), /explicit verification metadata/);
  assert.throws(() => parseMetadata('error {}'), /requires diagnostic/);
  assert.throws(() => parseMetadata('illustrative {"reason":"  "}'), /must not be blank/);
  assert.throws(() => parseMetadata('cli {"stdout":"","files":{"../outside.och":"no"}}'), /unsafe fixture path/);
  assert.throws(() => parseMetadata('check {"unexpected":true}'), /unknown metadata field/);
  assert.throws(() => parseMetadata('http {"port":18774,"requests":[{"method":"GET","path":"/","status":200}]}'), /exactly one expected json or body/);
});

test("executes exact stdout in the published CLI and bundled WASM and accounts for non-runnable examples", async (t) => {
  const docsDir = fixture(t, [
    fence('runnable {"stdout":"  hi\\n\\n"}', 'fn main() { println("  hi"); println("") }'),
    fence('cli {"stdout":"Tag: paid\\n","stdin":"paid\\n"}', 'fn main() { let label = input("Tag: "); println(label) }'),
    fence('cli {"stdout":"fixture\\n","filename":"src/main.och","files":{"src/lib.och":"fn hello() -> Str { return \\"fixture\\" }"}}',
      'import "./lib.och"\nfn main() { println(hello()) }'),
    fence('error {"diagnostic":"type mismatch: expected `Int`, found `Str`"}', 'fn main() { let a: Int = "bad" }'),
    fence('illustrative {"reason":"unterminated syntax fragment to explain the grammar"}', 'fn example('),
  ].join("\n\n"));
  const results = await verify({ docsDir, log });
  assert.deepEqual(results, { passed: 4, illustrative: 1, wasmPassed: 1, failures: [] });
});

test("does not accept compiler failures for the wrong reason or inaccurate stdout", async (t) => {
  const docsDir = fixture(t, [
    fence('runnable {"stdout":"trimmed intentionally"}', 'fn main() { println("trimmed intentionally") }'),
    fence('error {"diagnostic":"undeclared variable"}', 'fn main() { let a: Int = "bad" }'),
    fence('check {}', 'fn main() { let a: Int = "bad" }'),
  ].join("\n\n"));
  const { failures } = await verify({ docsDir, log });
  assert.equal(failures.length, 3);
  assert.match(failures[0], /stdout mismatch/);
  assert.match(failures[1], /diagnostic mismatch/);
  assert.match(failures[2], /compiler\/program error/);
});

test("separates compiler launch and documented-version failures", async (t) => {
  const docsDir = fixture(t, fence('check {}', 'fn main() {}'));
  const releaseFile = path.join(docsDir, "release.json");
  fs.writeFileSync(releaseFile, '{"version":"0.0.0"}');
  await assert.rejects(verify({ docsDir, releaseFile, log }), /compiler version mismatch/);
  await assert.rejects(verify({
    docsDir, log, env: { ...process.env, OCHRE_BIN: path.join(docsDir, "does-not-exist") },
  }), /process launch failed/);
});

test("a runtime timeout cannot pass as an expected language error", async (t) => {
  const docsDir = fixture(t, fence('runtime-error {"diagnostic":"ordinary runtime diagnostic"}', 'fn main() { while true {} }'));
  const { failures } = await verify({ docsDir, log });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /timeout: .*exceeded 5000 ms/);
});
