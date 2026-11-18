# Brief U2: archive-unrecorded-shared-root.ts

## 1. Goal

Plan decisions D4, D5. New script `.claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <path>`: derives the shared roots from the handoff's `outputs.deliverable_dir` and renames the shared root to `.spec/shared/archived-deliverables/<category>/<name>-<UTC stamp>/` only when that root exists and has no `promotion.yaml` file; then prints the recheck command. Fixes done-criteria 2, 3 and the script half of 4.

## 2. Acceptance criteria

1. Parses `--handoff <path>` from `process.argv.slice(2)`; a missing/unknown arg prints `usage: archive-unrecorded-shared-root.ts --handoff <handoff-path>` and exits 2.
2. Refuses — prints `refused: <reason>` naming the shared root to stdout, exit 1, changes nothing — when: the handoff does not parse via `parseHandoffFile`; `outputs.deliverable_dir` is absent/empty; `deriveSharedDeliverableRoots` returns null; the derived `sharedRootPath` does not exist; `promotion.yaml` exists at the shared root; or the computed archive target already exists.
3. On the archive path: `mkdirSync(dirname(target), { recursive: true })` then `renameSync(sharedRootPath, target)` where `target = rootSpecPath('shared', 'archived-deliverables', category, name + '-' + stamp)` and `stamp = new Date().toISOString().replace(/[:.]/g, '')`. Then prints `archived: <repo-relative target>` and `Recheck: bun .claude/hooks/scripts/recheck-completion.ts --step <step>` where `step` is `handoff.phase` when non-empty else `handoff.skill`. Exit 0.
4. Planned tests turn green in `promotion-recheck.test.ts`: `the archive command moves every pack outside the discovery walk and the recheck promotes the local output`, `the archive command refuses, changing nothing, on a shared root that still holds a promotion record file`, `the archive command refuses a handoff whose outputs derive no shared root`.

## 3. Read-first

- `.claude/hooks/infrastructure/shared-promotion.ts` — `deriveSharedDeliverableRoots` (~:138) returns `{ category, name, sharedRootPath, sharedRootRelative, ... }`; `getPrimaryDeliverablePath` is private — read `handoff.outputs.deliverable_dir` the same way (string, non-empty trim).
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile(path)` returns `{ handoff, fullPath } | null`.
- `.claude/hooks/infrastructure/paths.ts` — `rootSpecPath(...)` (:52), `normalizeRepoRelative` (:61).
- `.claude/hooks/scripts/held-files.ts` — the one-function CLI-script shape to copy (header comment, small main, `import.meta.main` not needed there; `recheck-completion.ts:120` `parseArgs` for flag style).
- `.claude/hooks/tests/promotion-recheck.test.ts` — `runArchive()` helper and the three new cases (committed at `4eae53953e`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/scripts/archive-unrecorded-shared-root.ts` — owned, new file only.
- Interfaces used: `parseHandoffFile`, `deriveSharedDeliverableRoots`, `rootSpecPath`, `normalizeRepoRelative` (for the printed archived path), `fs.existsSync`, `fs.mkdirSync`, `fs.renameSync`.
- Chunks that must land first: none. Shared test resource: none. Consumed output: none (sibling U1's refusal names this file by string; existence is not needed for its tests).
- Worker worktree created at commit `4eae53953e` (leaf HEAD after rebase).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — leaf tests are committed and locked; a red planned test is a mismatch return, not a fix.
- Do not add an ownership check on the handoff — the design archives a record-less shared root regardless of who derived it; refusal covers only the listed cases.
- Do not write a lock or lease — the tool is operator-invoked once on a blocked step; the refuses-on-existing-target check is the collision bound.
- Do not promote, adopt or write `promotion.yaml` — that state machine lives in `shared-promotion.ts` and runs only through the recheck; the exception is a revised brief from A.
- Never run any `git stash` subcommand (every worktree shares one stash); to inspect base use a second worktree. To set work aside, commit it as WIP, then `git reset --soft 4eae53953e` and make the unit's one returned commit before returning.
- Return a mismatch naming the conflict, evidence and smallest brief correction instead of changing scope.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (deps are absent).
2. Write the script (~90 lines): header comment (usage + contract), arg parse, handoff read, roots derive, refusal list, rename + prints. Follow `recheck-completion.ts` report shapes: `refused: <reason>` exit 1, `usage:` exit 2.
3. Run the section-7 commands; all three archive cases green. A test red because its expectation is wrong returns a mismatch.
4. Commit as ONE commit on the detached HEAD. Message suggestion: `feat: archive-unrecorded-shared-root recovery command (#684)`. Return the commit ID.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "moves every pack"`
- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "archive command refuses"`
- `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts` (whole file must end green except `a shared root with no promotion record refuses naming the archive command`, which is U1's)

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All four acceptance criteria met; section-7 commands green (kept via run-check); one commit containing exactly the new script; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
