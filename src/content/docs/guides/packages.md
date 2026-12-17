---
title: Use and publish packages
section: guides
slug: packages
order: 7
eyebrow: Guides · 07
description: Add a local dependency, import its functions, and prepare a library to share with other Ochre developers.
status: experimental
---

A package lets you reuse code across projects. In this guide, you'll give a small team library the name `staff` and call `staff.size()` from your app.

## Add a local dependency

Start with the alpha.8 CLI. You can finish this example offline without an account.

```sh
ochre init roster
cd roster
```

Create `src/team.och` with one public function.

```ochre check {}
export fn size() => 3
```

In `ochre.toml`, add this line under the existing `[dependencies]` heading.

```toml
staff = { path = "src/team.och" }
```

The name on the left is what your app calls the dependency. The path on the right tells Ochre where to find it.

## Call a package function

Replace the contents of `src/main.och` with these two lines.

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n[dependencies]\nstaff={path='src/team.och'}\n","src/team.och":"export fn size() => 3\n"},"stdout":"3\n"}
import "@staff"
say(staff.size())
```

Run `ochre run` from the project directory. You should see `3`. Change the number in `team.och` and run the app again to see the result change.

The `@` tells Ochre to look up a dependency in your manifest. To use a file next to your current file directly, write `import "team"` and call `team.size()`. See [modules and imports](/docs/learn/modules-and-imports).

If you only need one function, you can import it by name instead.

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n[dependencies]\nstaff={path='src/team.och'}\n","src/team.och":"export fn size() => 3\n"},"stdout":"3\n"}
from "@staff" import size
say(size())
```

## Install an official package

[slug](https://packages.ochrelang.org/package/slug) turns a title into a short URL segment. You can install it without an account. Start in a fresh directory with the alpha.8 CLI.

```sh
ochre init journal
cd journal
ochre add slug
```

Replace the contents of `src/main.och` with the following.

```ochre cli {"filename":"src/main.och","files":{"ochre.toml":"[package]\nedition='2026'\nentry='src/main.och'\n[dependencies]\nslug={path='lib/slug.och'}\n","lib/slug.och":"export fn make(title: String) -> String {\n    var result = \"\"\n    var gap = false\n    for ch in split(title, \"\") {\n        if ch != \"\" && contains(\"abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ\", ch) {\n            if gap {\n                result = result + \"-\"\n            }\n            result = result + ch.lower()\n            gap = false\n        } else {\n            gap = result != \"\"\n        }\n    }\n    return result\n}\n\nexport fn is_valid(value: String) => value != \"\" && make(value) == value\n"},"stdout":"hello-ochre-8\ntrue\n"}
import "@slug"

say(slug.make("Hello, Ochre 8!"))
say(slug.is_valid("hello-ochre-8"))
```

Run `ochre run`. The first line prints `hello-ochre-8` and the second prints `true`.

The package keeps ASCII letters and digits, converts letters to lowercase and joins words with a hyphen. A title with no ASCII letters or digits produces an empty string. Check for empty results and duplicates before saving URLs.

For a shorter call, use `from "@slug" import make` and call `make("Hello, Ochre 8!")`. If a project already uses the name `slug`, install with `ochre add slug --as urls --version '^1'` and call `urls.make` after `import "@urls"`. The version range `^1` accepts compatible 1.x releases.

## Keep builds consistent

Commit `ochre.toml` and `ochre.lock` together. The manifest records what you asked for. The lockfile records the exact releases Ochre chose, including packages your dependencies use. Leave `.ochre/` out of Git.

| When you want to | Run |
| --- | --- |
| Install dependencies after cloning a project | `ochre deps` |
| Refresh compatible releases | `ochre update` or `ochre deps --update` |
| Remove a dependency after deleting its imports | `ochre remove slug` |

Both update commands resolve compatible dependency versions within the version ranges in `ochre.toml` and refresh `ochre.lock`. Ordinary `ochre deps` installs and verifies locked dependencies when a valid lockfile is present. Review the lockfile changes and run your tests after an update. Ochre selects one version of each package for the whole project. If two libraries require incompatible versions, choose releases that agree on a version range. Renaming an import won't resolve a version conflict.

## Prepare a library for publication

Create a separate project with `ochre init team`. In `team/src/main.och`, put the exported `size` function from the first example. In `team/ochre.toml`, set the package name to your GitHub username followed by `/team`. Short names are reserved for official packages.

From the `team` directory, preview what other developers will receive.

```sh
ochre publish --dry-run
```

This lists the files without uploading anything. Ochre includes the entry file, Ochre sources under `src/` and standard README, license and changelog files. To include extra files, add `include = ["assets/"]` under `[package]`. Check the list for private files before publishing.

Sign in with GitHub on the [publisher dashboard](https://packages.ochrelang.org/dashboard), request publisher approval and create a CLI token in your dashboard. Run `ochre login` and supply the token, then run `ochre publish`.

Each release is permanent. If a release is broken, use `ochre yank elorm/team@1.0.0` with your own package name and version. Existing locked projects can still install it. New installs skip it. Publish your fix with a higher version number.

## Moving from alpha.7

Existing projects without an edition keep their merged imports and single-file URL dependencies. New alpha.8 projects use edition 2026. To migrate, mark public functions, structs and enums with `export`, update callers to use qualified or selective imports, set `edition = "2026"` under `[package]`, then run `ochre check`.
