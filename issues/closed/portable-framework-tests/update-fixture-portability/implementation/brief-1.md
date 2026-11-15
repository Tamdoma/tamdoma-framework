# Brief 1: RESERVED_PATHS export + live-tree harness helpers

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u1`

## 1. Goal
Plan D1 + D2. Export the updater's reserved-path set once from `run-factory-update.ts` and add the live-tree fixture helpers to `fixture-harness.ts` so committed proof tests go green.

## 2. Acceptance criteria
- `run-factory-update.ts` exports `RESERVED_PATHS: readonly string[] = [MARKER_PATH, ".spec", "issues"]`; `isProtected` and `reservedPaths` read it with identical behavior (refusal fixtures stay green).
- `fixture-harness.ts` exports `FixtureSkip` (Error subclass, `name = "FixtureSkip"`), `cloneShared(src, dest)` (`git clone -q --shared --no-checkout`), `cloneSharedFramework(frameworkDir, checkout)` (cloneShared of WORKTREE_ROOT + configRepo + `git checkout -qB main <checkout>`), `publishFixtureRelease(dir)` (`publishRelease(dir, { drops: [...RELEASE_DROPS, ...RESERVED_PATHS] })`), `requirePinned(dir, commits)` (`git cat-file -e <sha>^{commit}` each, first absent throws FixtureSkip naming that sha), and re-exports `RESERVED_PATHS` (re-export of the imported binding, not a copy).
- `bun test ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` passes (committed at HEAD, red now).

## 3. Read-first list
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` lines ~15 (MARKER_PATH), ~296-315 (`topSegment`, `isProtected`, `reservedPaths`), line ~1089 (`import.meta.main` guard — import is side-effect free).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` whole file (style: `git`, `gitTry`, `configRepo` private helper, exports at top).
- `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` — the committed test you must satisfy.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — `RELEASE_DROPS`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `.claude/skills/admin-factory-update/test/fixture-harness.ts`. Depends on nothing not landed. No shared test resource.

- In `run-factory-update.ts`: right after `const MARKER_PATH`, add `export const RESERVED_PATHS: readonly string[] = [MARKER_PATH, ".spec", "issues"];` with a one-line comment (single record, read by isProtected/reservedPaths and the fixture publisher). Rewrite `isProtected` so the `.spec`/`issues` check is `RESERVED_PATHS.indexOf(top) !== -1`; rewrite `reservedPaths`'s inner check the same way (keep the `p === MARKER_PATH` exact branch). No other changes.
- In `fixture-harness.ts`: add `import { RELEASE_DROPS } from "../scripts/release-build";` and `import { RESERVED_PATHS } from "../scripts/run-factory-update";`, plus `export { RESERVED_PATHS };`. Append the new section at the end of the file: `FixtureSkip` class, `cloneShared`, `cloneSharedFramework`, `publishFixtureRelease`, `requirePinned`. Signatures exactly as in criterion 2.

## 5. Do-not, reasons and exceptions
- Do not touch `incomingReserved`, `planUpdate`, `RELEASE_DROPS`, `release-build.ts` — out of scope; behavior must stay identical.
- Do not copy the reserved list into the harness — the proof test asserts `toBe` identity with the updater's export; a duplicate fails it. Exception: none, use the re-export.
- Do not edit any test file — a red or wrong planned test is a mismatch, return it.
- Do not run `bun run test:factory-update` or `akrogon verify` — A owns suite/criterion proofs. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
Restated: identical behavior (no extra refactors), one record via re-export (no copies), no test edits, only the named commands.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `run-factory-update.ts`: add `RESERVED_PATHS` export; refactor `isProtected`/`reservedPaths` to read it (criterion: refusal fixtures green).
3. `fixture-harness.ts`: add imports, re-export, and the appended helper section (criterion: proof test green).
4. Run section-7 commands; all green.

Advisory size: 2 files, ~10 turns.

## 7. Commands
```
bun test ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts
bun .claude/skills/admin-factory-update/test/refusals.fixtures.ts
bun .claude/skills/admin-factory-update/test/protected-paths.fixtures.ts
bun .claude/skills/admin-factory-update/test/reserved-marker.fixtures.ts
tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts .claude/skills/admin-factory-update/test/fixture-harness.ts
```
Keep each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
All commands green; commit only the two files with a conventional `feat`/`refactor`-style message. A commit touching `run-factory-update.ts` needs no Test-Change trailer (it is not a test file under the repo path rule); `fixture-harness.ts` is a helper, not a test spec — no trailer needed unless your commit tool flags it, in which case add `Test-Change: .claude/skills/admin-factory-update/test/fixture-harness.ts helper section added, no existing expectation changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
