// Build the sibling compiler locally. Never replace the published src/wasm runtime.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const resolve = (path) => fileURLToPath(new URL(path, import.meta.url));
execFileSync("wasm-pack", [
  "build", resolve("../../ochre/crates/ochre-wasm"),
  "--target", "web", "--release", "--no-opt",
  "--out-dir", resolve("../.alpha8/wasm"),
], { stdio: "inherit" });
