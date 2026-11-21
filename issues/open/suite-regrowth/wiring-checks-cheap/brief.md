# Brief: wiring-checks-cheap

## What

The three sub-second wiring tests with recorded merge reds, `.claude/hooks/tests/verify-aliases.test.ts`, `validate-handoff-schema.test.ts` and `blueprint-resolution.test.ts`, run in `framework:verify:cheap` through one alias script this leaf adds (pattern: `test:backlink-audit-spine`), are excluded from `hooks:selftest` with `--path-ignore-patterns`, and are added to `hooks:verify:core`, so each runs once per verify and a wiring mistake fails at leaf scope in about 25 s instead of after a 12-13 min merge run. Owned package.json keys: `framework:verify:cheap`, `hooks:selftest`, `hooks:verify:core` and the new alias key; plus the verify-aliases test edits these moves need.

## Why

`verify-aliases` runs 33 tests in about 0.5 s but failed 11 to 16 merge runs between 11-12 and 11-21, each after a full merge verify, while leaf-scope runs execute only `cheap`.

## Done-criteria

1. `bun run framework:verify:cheap` runs the alias-wiring, handoff-schema and blueprint-resolution checks once each, `hooks:selftest` no longer runs them, and cheap's every-script-reached-once check passes.
2. In a leaf worktree with `AKROGON_BASE` set as akrogon sets it, a new git-tracked test file that no verify step runs makes `bun run framework:verify:cheap` exit non-zero and names the file; removing it makes cheap pass.
3. `bun run hooks:verify` still runs the same three checks.
