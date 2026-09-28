# Brief: browser-jsconfig

## What
`.claude/browser-core/jsconfig.json` is valid JSON, and a browser-core test parses the real file.

## Why
Line 5 lacks a comma. `bun -e 1` in `.claude/browser-core` prints `Expected "," but found "lib"` at line 6 (#94).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. The missing comma is added. No other key changes.
2. A test in the `browser-core:test` suite parses `.claude/browser-core/jsconfig.json` and fails on invalid JSON.
3. `bun -e 1` run in `.claude/browser-core` exits 0 with no config error, and `bun run browser-core:test` passes. The report records both.
4. The configured `checks` commands from `issues/config.yaml` pass.
