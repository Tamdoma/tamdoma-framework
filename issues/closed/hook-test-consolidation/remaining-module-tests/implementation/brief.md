# Implementation brief — remaining-module-tests

## 1. Goal

Fold all 83 unclaimed hook test files into one `<source-module>.test.ts` per exercised hook source module under `.claude/hooks/tests/`, on bun:test, no case lost, no hook behavior changed. Plan decisions D1–D6 in `../plan.md`.

## 2. Acceptance criteria

1. Exactly one `<module>.test.ts` per exercised source module; zero input filenames remain.
2. Every distinct assertion lands in its owner file; input→owner mapping + case counts logged.
3. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
4. `.claude/hooks/checksums.json` regenerated; `bun run hooks:verify` passes.
5. No created/edited file imports `harness/test-harness` or `harness/asserts`, calls `process.exit`, or spawns a hook with checkout as cwd.
6. Five stale `test-*.ts` files deleted; scope-tripwire allowlist updated if it references renamed/deleted files.

## 3. Read-first list

- `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` (owner map, D1–D6)
- `.claude/hooks/tests/harness/index.ts` (`resetHookState`), `harness/run-hook.ts` (`runCliHook`)
- `ponytail.md` in this skill folder
- Pattern to copy: any existing `<module>.test.ts` already on bun:test (e.g. `library-injection.test.ts`)

## 4. Change list and needed interfaces

- Rename/merge inputs per plan map; create owner files where none exist.
- `resetHookState()` from `./harness/index.ts` replaces manual cache resets where call sites allow.
- `runCliHook()` from `./harness/run-hook.ts` for hook spawns; pass `cwd`, never `process.chdir`.
- Explicit `timeout` option on spawn-heavy test files.
- Delete: `test-batch-scripts.ts`, `test-fork-probe.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts`.

## 5. Do-not

- Do not change hook source behavior — tests only.
- Do not drop or weaken any assertion; every case lands in an owner file.
- Do not import `harness/test-harness` or `harness/asserts` (deleted); surviving helpers (`run-hook`, `temp-project-root`, `state-fixtures`, `resetHookState`, preload) are allowed.
- Do not touch files claimed by sibling leaves (29 files in plan D1).
- Mismatch → return evidence to B, do not change scope.

## 6. Ordered steps (sub-briefs)

- brief-1: create 5 new owner files from 10 multi-input merges.
- brief-2: 10 single-input renames + 2 folds into existing owners.
- brief-3: audit/rename inputs alphabetically a–p (~30 files).
- brief-4: audit/rename inputs p–w (~29 files) + 5 stale deletions + tripwire allowlist.

## 7. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775`. Per-file check: `bun test .claude/hooks/tests/<file>` from repo root.

## 8. Done-when

All criteria green, full suite + checks pass, mapping logged, code committed on leaf branch.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
