# Brief: release-drops-tests

## What

The release built from main stops carrying the framework's own tests and the checks that run them. `release-build.ts` drops every path `consumer-exclusions.ts` lists, read from that file, plus release-only entries in `RELEASE_DROPS`: `.claude/hooks/tests` and other folders only the framework's own tests use (such as skill `test/` folders) when no shipped file still needs them. Shipped product code that imports a dropped file keeps working. The release copies of `package.json` and `bunfig.toml` lose the framework's own check scripts and the test preload line. Shipped instructions stop sending a client's agent to a dropped check or file. A client updated to that release ends without them, keeping its own files and scripts.

## Why

A client running `bun run hooks:verify` after an update gets four red lanes from the framework's own tests and checks, which test the framework, not the client (#1037). The release ships 9,026 files under `.claude/hooks/tests` alone. The operator said yes to stop shipping them (N3, 2026-12-13). The `bunfig.toml` preload also puts the framework's test stubs in front of a client's own `bun test`.

## Done-criteria

1. A release tree built with `buildReleaseCommit` from the leaf's head holds no path under `.claude/hooks/tests/`, no `*.test.*` file and no path `consumer-exclusions.ts` lists. `release-build.ts` reads the `consumer-exclusions.ts` paths from that file and holds no second copy of them.
2. In that release tree, no relative import in a shipped `.ts` or `.js` file points into a path the release drops.
3. The release `package.json` holds none of `hooks:verify`, `hooks:verify:core`, `hooks:selftest`, `hooks:parity`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `framework:rerun`, or any `test:*`, `check:*` or `replay:*` key. No script left runs `bun test`, runs a script absent from it, or gives `bun` a file path absent from the tree. `contracts:verify`, `hooks:typecheck`, `framework:update` and `client:handover` are still there, and `contracts:verify` and `hooks:typecheck` each exit 0 when run in a checkout of the tree.
4. In a checkout of that release tree, `bun test` on a client's own test file runs that file and passes, with no preload of a missing file and no framework stub folder on `PATH`.
5. No markdown file in that release tree, its `CLAUDE.md` included, names a path under `.claude/hooks/tests/` or another path this leaf drops, or tells a reader to `bun run` a script this leaf removes from `package.json`.
6. A client project at the previous release, holding its own file beside a dropped one and its own `package.json` script, updated with the factory update to the release built from the leaf's head, ends with none of the dropped files or scripts and with its own file and script unchanged.
