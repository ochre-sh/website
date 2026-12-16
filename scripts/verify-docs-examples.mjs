import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import net from "node:net";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";

const root = fileURLToPath(new URL("../", import.meta.url));
const BASE_TIMEOUT = 5_000;
const HTTP_TIMEOUT = 5_000;
const OUTPUT_LIMIT = 1024 * 1024;
const normalize = (s = "") => s.replace(/\r\n/g, "\n");
const diagnosticText = (s) => normalize(s).replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, "");
const own = (o, k) => Object.hasOwn(o, k);
const object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

const modeFields = {
  runnable: ["stdout"],
  cli: ["stdout"],
  check: [],
  error: ["diagnostic"],
  "runtime-error": ["diagnostic"],
  test: ["diagnostic"],
  aot: ["stdout"],
  "aot-error": ["diagnostic"],
  illustrative: ["reason"],
  http: ["port", "requests"],
};
const commonFields = ["filename", "files"];
const cliFields = ["stdin", "args", "env", "outputFiles"];

function assert(ok, message) {
  if (!ok) throw new Error(message);
}

function strings(value) {
  return object(value) && Object.values(value).every((item) => typeof item === "string");
}

function confined(cwd, filename) {
  assert(typeof filename === "string" && filename.length > 0, "expected a relative fixture path");
  // Use portable slash-delimited paths; reject traversal, Windows drives, alternate streams, etc.
  const parts = filename.split("/");
  assert(parts.every((p) => p !== "." && p !== ".." && /^[A-Za-z0-9_.-]+$/.test(p)), `unsafe fixture path: ${filename}`);
  return path.join(cwd, ...parts);
}

function validateRequest(req, i) {
  const prefix = `request ${i + 1}`;
  assert(object(req), `${prefix}: expected an object`);
  const keys = ["method", "path", "status", "json", "body", "requestBody", "requestHeaders", "responseHeaders", "reason"];
  assert(Object.keys(req).every((key) => keys.includes(key)), `${prefix}: unknown request field`);
  assert(typeof req.method === "string" && /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(req.method), `${prefix}: invalid method`);
  assert(typeof req.path === "string" && req.path.startsWith("/") && !req.path.startsWith("//") && !/[\r\n]/.test(req.path), `${prefix}: expected an origin-relative path`);
  assert(Number.isInteger(req.status) && req.status >= 200 && req.status < 600, `${prefix}: expected a final status between 200 and 599`);
  assert(own(req, "json") !== own(req, "body"), `${prefix}: specify exactly one expected json or body`);
  for (const field of ["body", "requestBody", "reason"]) {
    if (own(req, field)) assert(typeof req[field] === "string", `${prefix}: ${field} must be a string`);
  }
  for (const field of ["requestHeaders", "responseHeaders"]) {
    if (own(req, field)) assert(strings(req[field]), `${prefix}: ${field} must map names to strings`);
  }
}

export function parseMetadata(info) {
  const split = /^(\S+)\s+(\{.*\})$/.exec(info);
  assert(split, 'explicit verification metadata is required (e.g. runnable {"stdout":"Hi\\n"} or illustrative {"reason":"fragment"})');
  const [, mode, raw] = split;
  assert(own(modeFields, mode), `unknown verification mode: ${mode}`);
  let meta;
  try {
    meta = JSON.parse(raw);
  } catch (e) {
    throw new Error(`invalid metadata JSON: ${e.message}`, { cause: e });
  }
  assert(object(meta), "verification metadata must be a JSON object");
  const extra = mode === "illustrative" ? [] : [
    ...commonFields,
    ...(mode === "cli" || mode === "runtime-error" ? cliFields : []),
    ...(mode === "http" ? ["env"] : []),
  ];
  assert(Object.keys(meta).every((key) => [...modeFields[mode], ...extra].includes(key)), `unknown metadata field for ${mode}: ${Object.keys(meta).filter((key) => ![...modeFields[mode], ...extra].includes(key)).join(", ")}`);
  for (const field of modeFields[mode]) assert(own(meta, field), `${mode} requires ${field}`);
  for (const field of ["stdout", "stdin", "diagnostic", "reason", "filename"]) {
    if (own(meta, field)) assert(typeof meta[field] === "string", `${field} must be a string`);
  }
  for (const field of ["diagnostic", "reason"]) {
    if (own(meta, field)) assert(meta[field].trim().length > 0, `${field} must not be blank`);
  }
  if (own(meta, "filename")) {
    assert(meta.filename.endsWith(".och"), "filename must end in .och");
    confined(".", meta.filename);
  }
  for (const field of ["files", "outputFiles", "env"]) {
    if (own(meta, field)) assert(strings(meta[field]), `${field} must map names to strings`);
    if (field !== "env" && own(meta, field)) for (const file of Object.keys(meta[field])) confined(".", file);
  }
  assert(!own(meta.files ?? {}, meta.filename ?? "example.och"), "files must not replace the example source");
  if (own(meta, "env")) {
    for (const key of Object.keys(meta.env)) {
      assert(/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) && !/^(PATH|PATHEXT|HOME|USERPROFILE|TMP|TEMP|TMPDIR|LD_.*|DYLD_.*|NODE_OPTIONS)$/i.test(key), `environment variable is not allowed in metadata: ${key}`);
    }
  }
  if (own(meta, "args")) assert(Array.isArray(meta.args) && meta.args.every((arg) => typeof arg === "string"), "args must be a string array");
  if (mode === "http") {
    assert(Number.isInteger(meta.port) && meta.port >= 1024 && meta.port <= 65_535, "http requires a non-privileged loopback port between 1024 and 65535");
    assert(Array.isArray(meta.requests) && meta.requests.length > 0, "http requires at least one request");
    meta.requests.forEach(validateRequest);
  }
  return { mode, meta };
}

export function extractBlocks(text) {
  const lines = normalize(text).split("\n");
  const examples = [];
  let fence = null;
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence.delimiter[0] && close[1].length >= fence.delimiter.length) {
        if (fence.lang === "ochre") examples.push({ line: fence.line, info: fence.info, code: fence.lines.join("\n") + "\n" });
        fence = null;
      } else if (fence.lang === "ochre") {
        fence.lines.push(line);
      }
    } else {
      const open = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s]*)[ \t]*(.*)$/.exec(line);
      if (open) fence = { delimiter: open[1], lang: open[2], info: open[3].trim(), line: idx + 1, lines: [] };
    }
  }
  if (fence?.lang === "ochre") examples.push({ line: fence.line, error: "unterminated Ochre code fence" });
  return examples;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const filename = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(filename) : entry.isFile() && filename.endsWith(".md") ? [filename] : [];
  }).sort();
}

function compilerPath(env) {
  const configured = env.OCHRE_BIN?.trim();
  if (!configured) return "ochre";
  return path.isAbsolute(configured) || /[/\\]/.test(configured) ? path.resolve(configured) : configured;
}

function envFor(cwd, baseEnv, overrides = {}) {
  return {
    ...Object.fromEntries(Object.entries(baseEnv).filter(([key]) => /^(PATH|PATHEXT|SystemRoot|WINDIR|SYSTEMDRIVE|COMSPEC|LANG|SDKROOT|DEVELOPER_DIR|INCLUDE|LIB|LIBPATH)$/i.test(key))),
    ...overrides,
    HOME: cwd,
    USERPROFILE: cwd,
    TMPDIR: cwd,
    TEMP: cwd,
    TMP: cwd,
    NO_COLOR: "1",
  };
}

function run(command, args, cwd, env, { stdin = "", timeout = BASE_TIMEOUT } = {}) {
  const result = spawnSync(command, args, {
    cwd, env, input: stdin, encoding: "utf8", timeout,
    maxBuffer: OUTPUT_LIMIT, killSignal: "SIGKILL", windowsHide: true,
  });
  const label = `${path.basename(command)} ${args.map((a) => JSON.stringify(a)).join(" ")}`.trim();
  if (result.error) {
    if (result.error.code === "ETIMEDOUT") throw new Error(`timeout: ${label} exceeded ${timeout} ms`);
    if (result.error.code === "ENOBUFS") throw new Error(`output limit exceeded: ${label}`);
    throw new Error(`process launch failed: ${label} (${result.error.code ?? "unknown"}: ${result.error.message})`);
  }
  if (result.signal) throw new Error(`process terminated by signal ${result.signal}: ${label}`);
  assert(typeof result.status === "number", `no process exit status: ${label}`);
  return { ...result, label };
}

function success(result) {
  if (result.status !== 0) {
    throw new Error(`compiler/program error: ${result.label} exited ${result.status}\n${diagnosticText([result.stdout, result.stderr].filter(Boolean).join("\n")).trim()}`);
  }
}

function equalText(expected, actual, field) {
  assert(normalize(expected) === normalize(actual), `${field} mismatch\nexpected: ${JSON.stringify(normalize(expected))}\nactual:   ${JSON.stringify(normalize(actual))}`);
}

function intendedDiagnostic(result, expected, shouldFail) {
  if (shouldFail) assert(result.status !== 0, `expected diagnostic ${JSON.stringify(expected)}, but ${result.label} succeeded`);
  else success(result);
  const output = diagnosticText([result.stdout, result.stderr].filter(Boolean).join("\n"));
  assert(output.includes(normalize(expected)), `diagnostic mismatch: wanted literal ${JSON.stringify(expected)}, exit ${result.status}\n${output.trim()}`);
}

function portOpen(port) {
  return new Promise((resolve) => {
    const connection = net.createConnection({ host: "127.0.0.1", port });
    const finish = (open) => { connection.destroy(); resolve(open); };
    connection.once("connect", () => finish(true));
    connection.once("error", () => finish(false));
    connection.setTimeout(150, () => finish(false));
  });
}

function request(port, spec) {
  const headers = { connection: "close", ...spec.requestHeaders };
  if (own(spec, "requestBody") && !Object.keys(headers).some((name) => name.toLowerCase() === "content-length")) {
    headers["content-length"] = Buffer.byteLength(spec.requestBody);
  }
  return new Promise((resolve, reject) => {
    const exchange = http.request({
      host: "127.0.0.1", port, method: spec.method, path: spec.path, headers, agent: false,
    }, (res) => {
      const buffers = [];
      let bytes = 0;
      res.on("data", (chunk) => {
        bytes += chunk.length;
        if (bytes > OUTPUT_LIMIT) exchange.destroy(new Error("HTTP response exceeded output limit"));
        else buffers.push(chunk);
      });
      res.on("error", reject);
      res.on("end", () => resolve({ status: res.statusCode, reason: res.statusMessage, headers: res.headers, body: Buffer.concat(buffers).toString("utf8") }));
    });
    const timeout = setTimeout(() => exchange.destroy(new Error(`HTTP request timeout: ${spec.method} ${spec.path}`)), HTTP_TIMEOUT);
    exchange.on("error", reject);
    exchange.on("close", () => clearTimeout(timeout));
    exchange.end(spec.requestBody ?? "");
  });
}

async function verifyHTTP(command, filename, cwd, env, metadata) {
  const { port, requests } = metadata;
  assert(!(await portOpen(port)), `HTTP fixture cannot start: loopback port ${port} is already in use`);
  const child = spawn(command, ["run", filename], { cwd, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let logs = "";
  let launchError, exit, excessive = false;
  const closed = new Promise((resolve) => {
    child.once("error", (error) => { launchError = error; });
    child.once("exit", (code, signal) => { exit = { code, signal }; });
    child.once("close", resolve);
  });
  const append = (data) => {
    logs += data;
    if (logs.length > OUTPUT_LIMIT) {
      excessive = true;
      logs = logs.slice(0, OUTPUT_LIMIT);
      child.kill("SIGKILL");
    }
  };
  child.stdout.on("data", append);
  child.stderr.on("data", append);
  function assertRunning() {
    if (launchError) throw new Error(`process launch failed: ${launchError.code ?? "unknown"}: ${launchError.message}`);
    if (excessive) throw new Error("HTTP server log limit exceeded");
    if (exit) throw new Error(`HTTP server exited before verification (status ${exit.code}, signal ${exit.signal ?? "none"})`);
  }
  try {
    const deadline = Date.now() + BASE_TIMEOUT;
    let ready = false;
    do {
      assertRunning();
      if (await portOpen(port)) { ready = true; break; }
      await delay(30);
    } while (Date.now() < deadline);
    assertRunning();
    assert(ready, `HTTP startup timeout: no listener on 127.0.0.1:${port} after ${BASE_TIMEOUT} ms`);
    for (const spec of requests) {
      const actual = await request(port, spec);
      const where = `${spec.method} ${spec.path}`;
      assert(actual.status === spec.status, `${where}: expected HTTP ${spec.status}, got ${actual.status}; body: ${JSON.stringify(actual.body)}`);
      if (own(spec, "reason")) equalText(spec.reason, actual.reason, `${where} reason`);
      for (const [name, value] of Object.entries(spec.responseHeaders ?? {})) {
        const header = actual.headers[name.toLowerCase()];
        equalText(value, Array.isArray(header) ? header.join(", ") : header, `${where} response header ${name}`);
      }
      if (own(spec, "body")) equalText(spec.body, actual.body, `${where} response body`);
      else {
        let body;
        try { body = JSON.parse(actual.body); } catch { throw new Error(`${where}: expected JSON, got ${JSON.stringify(actual.body)}`); }
        assert(isDeepStrictEqual(spec.json, body), `${where}: expected JSON ${JSON.stringify(spec.json)}, got ${JSON.stringify(body)}`);
      }
    }
    assertRunning();
  } catch (error) {
    const detail = diagnosticText(logs).trim();
    throw new Error(detail ? `${error.message}\nserver output:\n${detail}` : error.message, { cause: error });
  } finally {
    if (child.pid && !exit) child.kill("SIGKILL");
    await closed;
  }
}

class WasmVerifier {
  #worker;
  #version;
  constructor(version) { this.#version = version; }

  async check(code, stdout) {
    this.#worker ??= new Worker(new URL(import.meta.url), { execArgv: [], workerData: { mode: "wasm", version: this.#version } });
    const worker = this.#worker;
    let timer;
    let message, error, exit;
    try {
      const value = await new Promise((resolve, reject) => {
        message = resolve;
        error = (e) => reject(new Error(`WASM process failed: ${e.message}`, { cause: e }));
        exit = (code) => reject(new Error(`WASM process exited unexpectedly (${code})`));
        worker.once("message", message);
        worker.once("error", error);
        worker.once("exit", exit);
        timer = setTimeout(() => reject(new Error(`WASM execution timeout after ${BASE_TIMEOUT} ms`)), BASE_TIMEOUT);
        worker.postMessage(code);
      });
      assert(value.ok, `WASM compiler/runtime error: ${value.error ?? "unknown error"}`);
      assert(typeof value.output === "string", "WASM runner did not return stdout");
      equalText(stdout, value.output, "WASM stdout");
    } catch (e) {
      // Ensure an interrupted/misbehaving worker cannot affect a later example.
      await this.close();
      throw e;
    } finally {
      clearTimeout(timer);
      worker.off("message", message);
      worker.off("error", error);
      worker.off("exit", exit);
    }
  }

  async close() {
    const worker = this.#worker;
    this.#worker = undefined;
    if (worker) await worker.terminate();
  }
}

export async function verifyExample(command, code, mode, meta, baseEnv, wasm) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "ochre-docs-verify-"));
  try {
    const write = (filename, content) => {
      const full = confined(cwd, filename);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, { flag: "wx" });
    };
    for (const [name, content] of Object.entries(meta.files ?? {})) write(name, content);
    const filename = meta.filename ?? "example.och";
    write(filename, code);
    const env = envFor(cwd, baseEnv, meta.env);
    const invoke = (args, options) => run(command, args, cwd, env, options);
    const runArgs = ["run", filename, ...(meta.args?.length ? ["--", ...meta.args] : [])];
    const build = ["build", filename, "-o", process.platform === "win32" ? "example-native.exe" : "example-native"];
    if (mode === "runnable" || mode === "cli") {
      const result = invoke(runArgs, { stdin: meta.stdin });
      success(result);
      equalText(meta.stdout, result.stdout, "stdout");
      if (mode === "runnable") await wasm.check(code, meta.stdout);
    } else if (mode === "check") {
      success(invoke(["check", filename]));
    } else if (mode === "error") {
      intendedDiagnostic(invoke(["check", filename]), meta.diagnostic, true);
    } else if (mode === "runtime-error") {
      success(invoke(["check", filename]));
      intendedDiagnostic(invoke(runArgs, { stdin: meta.stdin }), meta.diagnostic, true);
    } else if (mode === "test") {
      intendedDiagnostic(invoke(["test", filename]), meta.diagnostic, false);
    } else if (mode === "aot") {
      success(invoke(build, { timeout: 20_000 }));
      const result = run(path.join(cwd, build.at(-1)), [], cwd, env);
      success(result);
      equalText(meta.stdout, result.stdout, "native stdout");
    } else if (mode === "aot-error") {
      success(invoke(["check", filename]));
      intendedDiagnostic(invoke(build, { timeout: 20_000 }), meta.diagnostic, true);
    } else if (mode === "http") {
      await verifyHTTP(command, filename, cwd, env, meta);
    }
    for (const [name, expected] of Object.entries(meta.outputFiles ?? {})) {
      const full = confined(cwd, name);
      assert(fs.existsSync(full), `expected output file not found: ${name}`);
      equalText(expected, fs.readFileSync(full, "utf8"), `output file ${name}`);
    }
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

export async function verify({
  docsDir = path.join(root, "src/content/docs"),
  releaseFile = path.join(root, "src/docs/release.json"),
  env = process.env,
  log = console,
} = {}) {
  const release = JSON.parse(fs.readFileSync(releaseFile, "utf8"));
  assert(typeof release.version === "string" && /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(release.version), "invalid documented release version");
  const command = compilerPath(env);
  let version;
  try {
    version = run(command, ["--version"], root, env);
    success(version);
  } catch (e) {
    throw new Error(`Cannot use the Ochre compiler; set OCHRE_BIN or put the documented release on PATH.\n${e.message}`, { cause: e });
  }
  const actual = normalize(version.stdout).replace(/\n$/, "");
  assert(actual === `ochre ${release.version}`, `compiler version mismatch: expected ochre ${release.version}, found ${JSON.stringify(actual)}`);
  log.log(`Verifying examples with ${actual}`);

  const files = walk(docsDir);
  const counts = {};
  let passed = 0, illustrative = 0, total = 0, wasmPassed = 0;
  const wasm = new WasmVerifier(release.version);
  const failures = [];
  try {
    for (const file of files) {
      const relative = path.relative(docsDir, file);
      for (const example of extractBlocks(fs.readFileSync(file, "utf8"))) {
        total++;
        const where = `${relative}:${example.line}`;
        try {
          assert(!example.error, example.error);
          const { mode, meta } = parseMetadata(example.info);
          counts[mode] = (counts[mode] ?? 0) + 1;
          if (mode === "illustrative") {
            illustrative++;
            log.log(`  illustrative ${where}: ${meta.reason}`);
          } else {
            await verifyExample(command, example.code, mode, meta, env, wasm);
            passed++;
            if (mode === "runnable") wasmPassed++;
          }
        } catch (error) {
          failures.push(`[${where}] ${error.message}`);
        }
      }
    }
  } finally {
    await wasm.close();
  }
  assert(total > 0, "no Ochre examples found");
  log.log(`${total} Ochre blocks across ${files.length} pages: ${passed} verified (${wasmPassed} also run in bundled WASM), ${illustrative} illustrative (not executed), ${failures.length} failed.`);
  log.log(`Modes: ${Object.entries(counts).sort().map(([k, v]) => `${k}=${v}`).join(", ")}.`);
  for (const item of failures) log.error(`\n${item}`);
  return { passed, illustrative, wasmPassed, failures };
}

if (!isMainThread && workerData?.mode === "wasm") {
  const wasmPackage = JSON.parse(fs.readFileSync(new URL("../src/wasm/package.json", import.meta.url), "utf8"));
  assert(wasmPackage.version === workerData.version, `bundled WASM version mismatch: expected ${workerData.version}, found ${wasmPackage.version}`);
  const { initSync, run_ochre } = await import("../src/wasm/ochre_wasm.js");
  initSync({ module: fs.readFileSync(new URL("../src/wasm/ochre_wasm_bg.wasm", import.meta.url)) });
  parentPort.on("message", (code) => {
    try { parentPort.postMessage(JSON.parse(run_ochre(code))); }
    catch (e) { parentPort.postMessage({ ok: false, error: e.message }); }
  });
}

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await verify();
    if (result.failures.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
