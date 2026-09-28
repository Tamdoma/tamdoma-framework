# Brief U3: delete queue/branch/merge/co-author surface

## 1. Goal

Plan D8 + D9. Delete the executor, queue, branch/merge automation, message
builders, and `co_author` config; verify batch handoffs already expose
per-dispatch files.

## 2. Numbered acceptance criteria

1. Deleted: `.claude/workflow/scripts/git-executor.ts`,
   `.claude/hooks/posttool/posttool-git-executor.ts`,
   `.claude/hooks/infrastructure/git-signals.ts`,
   `.claude/hooks/infrastructure/git-messages.ts`.
2. `git-ops.ts` keeps only `GitResult` (+ U1's `exitCode?`), the internal
   runner, `gitStatusPorcelain`, `gitStageFiles`, `gitCommitOnly`, and
   `sanitizeCommitMessage`. Everything branch/merge/scan related is gone:
   `sanitizeBranchName`, `isValidBranchName`, `gitCurrentBranch`,
   `gitBranchExists`, `gitCreateBranch`, `gitSwitchBranch`, `gitDeleteBranch`,
   `gitHasChanges`, `gitTrackedChanges`, `gitCommit`, `gitMerge`,
   `gitMergeAbort`, `gitLog`. Verified by grep: no live importer of a deleted
   name outside `checksums.json`, tests (U4/U5), and docs (B).
3. `git-config.ts` shrinks to `{ enabled: boolean }` (default true when the
   file is missing, unknown keys ignored). `loadGitConfig` and
   `invalidateGitConfigCache` keep their names. All `commit_on_*`,
   `merge_on_*`, `delete_branch_after_merge`, `co_author` references are gone
   from non-test code.
4. `hook-state-core.ts` loses the `git_state`/`git_queue` fields. Old state
   files carrying those keys still load (index signature tolerates them); no
   migration code.
5. `package.json` loses only the `hooks:git-drain` line.
6. `batch-lane.ts` is verified read-only: `create`/`repair` handoffs carry
   per-unit `path`/`output_path` in `work.items` (see `:169-200`). No writer
   change unless live code shows the paths missing, in which case return a
   mismatch with evidence instead of redesigning the handoff.
7. Typecheck clean on touched files; section 7 passes. (Selftest stays red
   until U4/U5 replace the deleted modules' tests; do not chase it.)

## 3. Read-first list

- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/AREA.md`.
- U1's landed `git-ops.ts` (keeper list lives there; verify each deleted name
  has no live caller with grep before deleting).
- `.claude/hooks/infrastructure/git-config.ts` (shrink target; sole non-test
  readers of the removed fields were the files deleted in AC1).
- `.claude/hooks/infrastructure/hook-state-core.ts:186-187` (field removal).
- `.claude/skills/_shared/scripts/batch-lane.ts:128-200` (read-only check).

## 4. Change list and needed interfaces

Owned paths: the 4 deleted files, `git-ops.ts`, `git-config.ts`,
`hook-state-core.ts`, `package.json`. Prerequisites: U1+U2 landed (no live
caller of the deleted surface remains). Downstream: U4/U5 migrate tests; B
updates checksums + docs.

No interface is added. `package.json` edit is one deleted line; confirm no
other script references `hooks:git-drain` or `git-executor`.

## 5. Do-not, reasons and exceptions

- Do not touch `step-commit.ts` or any U2 call site. Deletions only.
  Exception: deleting an import line that names a deleted module, if U2
  missed one (name it in the report).
- Do not touch tests, `checksums.json`, or docs. U4/U5/B own them.
  Exception: none.
- Do not redesign `batch-lane.ts`. It already emits the paths; AC6 is a
  verification. Exception: mismatch with evidence to B.
- Do not change scope or an interface on conflict; return a mismatch with
  evidence to B instead. Exception: a revised brief from B authorizing it.
- Restated: deletions only, no test/doc/checksum edits, batch-lane is
  read-only; mismatch with evidence rather than scope drift, unless B revises
  this brief.

## 6. Ordered steps

1. Grep every AC2 name across `.claude`, `integrations`, `shared`, `docs`
   excluding tests; record live callers (expect none outside AC1 files).
2. Delete the 4 files; strip `git-ops.ts`; shrink `git-config.ts`; remove
   state fields; delete the package script (AC1-AC5).
3. Read `batch-lane.ts` emit paths and run `bun test --isolate
   ./.claude/hooks/tests/batch-scripts.test.ts` read-only as the paths-present
   check (AC6).
4. Verify: repo-wide grep for deleted module names shows only
   tests/checksums/docs hits; typecheck clean on touched files; then
   section 7. About 8 paths, under 12 turns; beyond that return a mismatch.

## 7. Commands

Run from the worktree root only:

```sh
bun install
AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run hooks:parity && AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC7 hold and section 7 passes. Commit the deletions + edits
(owned paths only). Paste the final grep showing remaining hits confined to
tests/checksums/docs. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
