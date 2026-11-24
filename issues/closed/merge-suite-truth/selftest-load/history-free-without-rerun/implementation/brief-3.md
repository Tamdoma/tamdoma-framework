# Sub-brief 3: delete the history reader in writer-contract-context.test.ts (plan D5)

## 1. Goal

`.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` loses its base-build comparison test, its now-empty `describe`, and everything only that test used, per plan decision D5 of leaf history-free-without-rerun.

## 2. Acceptance criteria

- The test `routes and a prose-less batch are byte-for-byte the base build` and its `describe('contexts without page-prose writers are untouched', ...)` block are deleted (the describe holds only that test, so it goes with it).
- Deleted with it: imports `execFileSync` (from `node:child_process`) and `createLinkedRepo` (from `../../../hooks/tests/harness/linked-repo`); constants `REPO_ROOT`, `CONTEXT_BUILD_REL`.
- Kept unchanged: `dilutorBatchHandoff` and `routedHandoff` (used by the `internal link route rule` describe and the copy-rule tests), `BuildArgs` and `build` (used by `build(...)` calls in kept tests), every other test, describe, constant and import, including `articleBatchHandoff`, `hubBatchHandoff`, `pageBatchHandoff`, `repairBatchHandoff`, `displayRepairBatchHandoff`, `chromeRepairBatchHandoff`, `writeHandoff`, `countOccurrences`, `tmp`/`afterAll`, `existsSync`, `readdirSync`, `readFileSync`, `writeFileSync`, `mkdtempSync`, `rmSync`, `tmpdir`, `join`, `resolve`, `buildContext`, `SKILL`, `TARGETED`, `SHARED`, `KIT`, `CITATION_RULE`, `TOPIC_HUB`.
- `chromeRepairBatchHandoff` is left as-is even though it has no remaining user: it is pre-existing dead code outside this leaf's reason (plan D6). Do not delete it.
- The header comment item (c) loses `, while the untouched routes and a prose-less batch stay byte-for-byte the base build's output`, ending `...with the once-ness dropped.`
- `bun test ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` passes in the worktree.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` — the whole file is your scope.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` only. No shared test resource; no prerequisite chunks. Worker worktree created at commit `cd021adb3d21c6df66cba68f808a18ac873b86ec` (leaf HEAD).

Interfaces: none external; `buildContext` import stays.

## 5. Do-not, reasons and exceptions

- Do not write or edit any other file. Exception: none.
- Do not delete `BuildArgs`, `build`, `dilutorBatchHandoff`, or `routedHandoff`: each has a remaining user (`build` calls in kept tests, the copy-rule verify-route test, the dilutor route-rule test). Exception: none.
- Do not delete `chromeRepairBatchHandoff`: it is pre-existing dead code and out of scope (plan D6). Exception: none.
- Do not leave `createLinkedRepo` or `execFileSync` imported: after the deletion nothing uses them. Exception: none.
- Do not touch surviving test bodies. Exception: none.
- Do not run `git stash` — every worktree shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft cd021adb3d21c6df66cba68f808a18ac873b86ec` and make the unit's returned commit once.
- A planned test that is wrong or red is a mismatch returned to A with evidence, never a test fix in your worktree. Exception: a revised brief from A.

Reasons restated: the leaf removes history reads a consumer repo cannot satisfy; only the base-build comparison and its exclusive helpers go, live shapes stay asserted by kept tests.

## 6. Ordered steps

1. Read the file; delete the describe block `contexts without page-prose writers are untouched` (criterion: it and its only test are gone).
2. Delete `execFileSync`, `createLinkedRepo`, `REPO_ROOT`, `CONTEXT_BUILD_REL` (criterion: no dead references).
3. Rewrite header item (c) dropping the byte-for-byte clause (criterion: header matches contents).
4. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the command in §7 (criterion: green).
5. Commit once, message `test(history-free-without-rerun): delete writer-contract base-build comparison`, trailer block:
   `Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts leaf brief criterion 3: deleted base-build comparison that reads git show of AKROGON_BASE, a history a consumer repo lacks; live shapes stay asserted by the kept tests`

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` (through `akrogon run-check --name u3-writer-contract -- <cmd>`).

No other test command.

## 8. Done-when, evidence and report

Done when the file holds only its kept describes/tests plus header/helpers, the run-check is green, and the commit lands with the `Test-Change` trailer. Report the commit id, the run-check `check` line, and a short excerpt of the bun test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
