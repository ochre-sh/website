import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const DOCS_DIR = path.resolve(import.meta.dir, "../src/content/docs");
const OCHRE_BIN =
  process.env.OCHRE_BIN ||
  "/home/elorm/Desktop/projects/ochre/target/debug/ochre";

function walk(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walk(full));
    } else if (entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results.sort();
}

const files = walk(DOCS_DIR);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ochre-docs-verify-"));

let total = 0;
let passed = 0;
let failed = 0;
const failures = [];

for (const file of files) {
  const rel = path.relative(DOCS_DIR, file);
  const content = fs.readFileSync(file, "utf8");
  const re = /```ochre(?:\s+([^\n]*))?\n([\s\S]*?)```/g;
  let match;
  let blockIdx = 0;

  while ((match = re.exec(content)) !== null) {
    blockIdx++;
    const meta = (match[1] || "").trim().split(/\s+/).filter(Boolean);
    const code = match[2];

    const mode = meta.includes("runnable")
      ? "runnable"
      : meta.includes("check")
        ? "check"
        : meta.includes("error")
          ? "error"
          : "skip";

    if (mode === "skip") continue;

    total++;
    const tmpFile = path.join(
      tmpDir,
      `${rel.replace(/[^\w]/g, "_")}_${blockIdx}.och`
    );
    fs.writeFileSync(tmpFile, code, "utf8");

    const cmd = mode === "runnable" ? ["run", tmpFile] : ["check", tmpFile];
    const res = spawnSync(OCHRE_BIN, cmd, {
      encoding: "utf8",
      timeout: 5000,
    });

    if (mode === "error") {
      if (res.status !== 0) {
        passed++;
      } else {
        failed++;
        failures.push({
          file: rel,
          blockIdx,
          mode,
          reason: "Expected compile error, but `ochre check` succeeded!",
        });
      }
    } else {
      if (res.status === 0) {
        passed++;
      } else {
        failed++;
        failures.push({
          file: rel,
          blockIdx,
          mode,
          reason: (res.stderr || res.stdout || `exit ${res.status}`).trim(),
        });
      }
    }
  }
}

fs.rmSync(tmpDir, { recursive: true, force: true });

console.log(
  `Verified ${total} Ochre doc code blocks across ${files.length} files: ${passed} passed, ${failed} failed.`
);

if (failures.length > 0) {
  console.error("\nFailures:");
  for (const f of failures) {
    console.error(`\n[${f.file} #${f.blockIdx} (${f.mode})]\n${f.reason}`);
  }
  process.exit(1);
}
