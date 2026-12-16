---
title: Install and update packages
section: guides
slug: packages
order: 7
eyebrow: Guides · 07
description: Install local and remote modules, choose compatible versions and reproduce builds with ochre.lock.
status: experimental
---

## Edition 2026 packages in alpha.8

Run `ochre init roster` and enter `roster`. New projects set `edition = "2026"` under `[package]`. In `src/team.och`, write `export fn size() => 3`. In `src/main.och`, choose a namespace or import just the names you use.

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n","src/team.och":"export fn size() => 3\n"},"stdout":"3\n"}
import "team"
say(team.size())
```

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n","src/team.och":"export fn size() => 3\n"},"stdout":"3\n"}
from "team" import size
say(size())
```

Use `import "team" as staff` to call `staff.size()`. Functions, structs and enums are private until exported. To migrate an alpha.7 project, mark its public declarations with `export`, switch callers to qualified or selective imports, set the edition and run `ochre check`. Projects without an edition keep merged imports.

## Install a published package

The registry is in local testing. Set `export OCHRE_REGISTRY=http://127.0.0.1:8787` for a running local server. The planned default is `https://packages.ochrelang.org`. These commands assume a publisher has uploaded `elorm/team` version 1.0.0 with a public `size` function.

```sh
ochre add elorm/team --as staff --version '^1'
ochre deps
ochre run
ochre update
ochre remove staff
```

Before running, put `import "@staff"` and then `say(staff.size())` in your entry file. Remove those lines when removing the dependency. The alias is local. The corresponding entry under `[dependencies]` is `staff = { package = "elorm/team", version = "^1" }`.

Ochre chooses one compatible version per package across all dependency paths. If two packages require incompatible major versions, update their requirements or choose compatible releases. Aliases resolve naming conflicts only. Commit `ochre.lock` and ignore `.ochre/`. Review changes after updating. Cached locked builds can run offline. Withdrawn versions remain available to existing locks and are skipped during fresh resolution.

## Publish your library

Sign in with GitHub on the registry, request manual approval and create a CLI token in your dashboard. Use your GitHub scope for the package name. Short names are reserved for official packages. For example, in a separate library project, use this manifest and export your API from `src/main.och`.

```toml
[package]
edition = "2026"
name = "elorm/team"
version = "1.0.0"
entry = "src/main.och"
# Optional extra files
include = ["assets/"]
```

Run `ochre publish --dry-run` and review the file list for secrets. The archive includes the entry, Ochre sources in src, README.md, license and changelog files when present. Run `ochre login` with your token on standard input, then `ochre publish`. Releases are immutable. To withdraw a broken release, run `ochre yank elorm/team@1.0.0` and publish a corrected version with a higher number.

## Legacy single-file dependencies

For an existing project without an edition, add the following under the dependencies heading. Replace the URL with a directory you trust.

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

Use a direct HTTPS endpoint without redirects. The downloader requests at most 4 MiB per file and allows 20 seconds per request. Remote dependencies are single files. This legacy format has no transitive dependencies. Local project directories remain supported.
