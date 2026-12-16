---
title: Install and update packages
section: guides
slug: packages
order: 7
eyebrow: Guides · 07
description: Install local and remote modules, choose compatible versions and reproduce builds with ochre.lock.
status: experimental
---

Start with `ochre init roster` and enter the new directory. Open `ochre.toml` and add one line under its existing dependencies heading. Replace the example URL with a package directory you trust. Ochre has no central registry.

```toml
[dependencies]
people = { registry = "https://example.org/packages/people", version = "^1.2" }
```

In `src/main.och`, use `import "@people"` and call functions declared by the module. For example, use `say(member_count())` if it defines that function. To develop locally, replace the dependency line with `people = { path = "lib/people.och" }`.

## Install once and reuse

- `ochre deps` installs all direct dependencies without executing their code. The CLI also installs imported modules automatically during checking and running. The editor reads the cache offline.
- The first install uses curl to fetch the package’s HTTPS `index.toml`. Ochre chooses the highest compatible semantic version. For example, `^1.2` accepts 1.9.0 and excludes 2.0.0. Use `=1.2.3` for an exact pin.
- Ochre checks the module’s SHA-256 before caching it under `.ochre/packages`. Commit `ochre.lock` with your manifest. Ignore `.ochre/`. Compatible pins work offline while cached. A missing file is downloaded at its locked version.
- Run `ochre deps --update` to refresh direct dependencies. Review the lockfile diff and run tests before committing. If a checksum fails, inspect the source and cache before retrying. A checksum from a registry does not establish the author's identity.

## Host a module

Serve a self-contained UTF-8 file called `1.2.3.och` and an `index.toml` alongside it. Compute the actual digest with `sha256sum 1.2.3.och` and substitute the 64 hexadecimal characters below.

```toml
[versions]
"1.2.3" = "replace-with-sha256"
```

Use a direct HTTPS endpoint without redirects. The downloader requests at most 4 MiB per file and allows 20 seconds per request. Remote dependencies are single files. There is no transitive version solver or publishing service. Local project directories remain supported.
