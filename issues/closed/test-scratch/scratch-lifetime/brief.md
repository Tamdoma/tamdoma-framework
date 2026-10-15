# Brief: scratch-lifetime

## What
The known test scratch-leak sites in the framework remove their scratch on normal completion and on every failure that runs teardown, including a failed setup or a failed assertion. A killed process (SIGKILL) runs no teardown; its scratch stays with run-check's run-root removal and akrogon reconcile. (B)
Sites on main 176e96f2d:
- csp-spine (`.claude/hooks/tests/csp-spine.test.ts`): `runSpinePrep` (:297-347) leaks its `createScratchRepo` root when it throws before returning, because its `finally` (:341-345) only resets the repo-root cache; its callers call it before their `try` (:564/:565, :573-575/:576); the freshness test (:510-553) removes its `scratchDir('csp-spine-fresh-embeds-')` root only on the happy path (:552). `scratchDir` is a bare `mkdtempSync`. (D)
- `createScratchRepo` (`.claude/hooks/tests/harness/scratch-repo.ts:17-31`) leaks `root` when `symlinkSync` (:20) or `git init` (:21) throws.
- capture-failure-mode (`.claude/hooks/tests/capture-failure-mode.test.ts`, one test at :189-236): both `prepareRun` calls (:195, :196) run before the only `try` (:197), so a throw in the second leaks the first root; the `finally` (:227-233) runs `expectNoNewEntries` (:230) before `rmSync` (:231-232), so a failed check skips removal. `expect` throws in bun:test, so the comment saying it does not abort is wrong (D).
- The bun test preload root `tamdoma-hooks-spec-*` (`.claude/hooks/tests/harness/spec-sandbox-preload.ts:6`, loaded for every test process by `/bunfig.toml:2`) is never removed.
- Module roots never removed: `apply-change-routes.test.ts:36`, `direct-variant-route.test.ts:27`, `context-pages.test.ts:35`, `audit-routes.test.ts:17`, `context-delivery.test.ts:31` (all under `.claude/hooks/tests/`).
- `spec-sandbox-paths.test.ts`: the `tamdoma-spec-setter-*` roots (:98, :114), the `tamdoma-spec-restore-*` root (:126) and the `tamdoma-spec-absent-*` root (:137); the file has no `rmSync` and its `finally` blocks only reset env. (B)

## Why
Leftover scratch filled `/tmp` with csp-spine repos, build trees and spec roots (about 7.6 GiB of leftovers on 2026-10-14 with page-measure profiles, chart INTAKE.md). These sites leak on a normal run or on any failure before cleanup is registered. Once the operator's tmp-sweep stops aging out disk leaf temp (chart Pending step), a leak lives until its run root or leaf ends.

## Done-criteria
1. A csp-spine run whose prep or freshness step throws after creating scratch leaves no `csp-spine-*` dir in `TMPDIR`, and a passing csp-spine file leaves none.
2. A `createScratchRepo` call that fails after `mkdtempSync` leaves no dir.
3. A capture-failure-mode run whose second setup or new-entries check fails leaves no `cfm-*` dir, and the new-entries check still runs before removal.
4. A `bun test` process that exits normally or after a failed test leaves no `tamdoma-hooks-spec-*` preload root.
5. After each of apply-change-routes, direct-variant-route, context-pages, audit-routes, context-delivery and spec-sandbox-paths runs under a fresh `TMPDIR`, no root with that file's prefixes remains, while the `slot-scratch-artifact-*` and `effort-guard-artifact-*` holders other tests keep on purpose are untouched. (B,D)
