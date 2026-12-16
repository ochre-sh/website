# Contributing to Ochre documentation

The four documentation sections live under `src/content/docs`: Learn explains concepts in order, Guides build projects, Reference describes released behavior, and Internals explains implementation. Keep existing slugs stable; add a legacy alias in `src/docs/routes.ts` when moving a public route. Do not put compiler fixes into the website repository.

## Verify a chapter

Use Node 24, Bun for the lockfile, a C linker for native checks, and the published Ochre CLI version in `src/docs/release.json`. Put Ochre on PATH or set `OCHRE_BIN` to its executable.

```sh
bun install --frozen-lockfile
npm run typecheck
npm run verify:docs
node --test scripts/test-docs-verifier.mjs
npm run build
npm run verify:routes
npx playwright-core install --with-deps chromium
npm run verify:ui
```

Use `CHROMIUM_BIN` if you already have a compatible executable. The browser checks use only a local static server; `verify:routes` independently checks the produced HTML, aliases, anchors and crawler files. They do not verify your Cloudflare dashboard settings.

## Mark every Ochre example

An Ochre fence starts with a mode and a JSON object, for example:

````markdown
```ochre runnable {"stdout":"Hello!\n"}
fn main() {
    println("Hello!")
}
```
````

- Use `runnable` for examples that run on both the published CLI and bundled WASM; output is matched exactly apart from CRLF normalization.
- Use `cli` for VM-only behavior. Metadata can supply `stdin`, `args`, `env`, relative `files`, and exact `outputFiles`.
- Use `check` for valid declarations without an expected run, or `error` and `runtime-error` with the precise expected diagnostic. A timeout, launch failure, or unrelated error does not validate a negative example.
- Use `aot` for native output and `aot-error` for a specific native diagnostic. Use `test` for a successful test-runner summary.
- Use `http` for a loopback service. Specify its non-privileged `port` and `requests`, each with method, path, status, and expected `json` or `body`.
- Use `illustrative` with a reason only for intentionally incomplete fragments, not to hide a failing example.

Declare release-specific limitations in Reference. On a release update, change `src/docs/release.json`, rebuild the matching WASM, update the affected examples and limitations, and run the same checks.

## Try alpha.8 locally

With the language repository checked out at `../ochre`, Rust and `wasm-pack` installed, run `npm run dev:alpha8`. Open `/playground#playground` for the team roster example. Restart the command after compiler changes. This mode uses the ignored `.alpha8/wasm` directory for both the editor and execution worker. The normal dev server and production build use the pinned release in `src/wasm`.

Open `/docs/learn/alpha-8` for the preview chapter. Build the sibling CLI with `cargo build --release -p ochre-cli` in `../ochre`, or set `OCHRE_BIN` to a preview binary. Run `npm run verify:alpha8` to rebuild the preview WASM, check the chapter with the CLI and run the interactive lessons and roster on desktop and mobile.
