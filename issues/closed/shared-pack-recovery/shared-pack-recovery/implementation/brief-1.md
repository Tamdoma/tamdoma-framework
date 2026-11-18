# Brief U1: record-state export, command-naming refusal, archive emit, doc

## 1. Goal

Plan decisions D1, D2, D3, D6. `shared-promotion.ts` exports a record-state read that distinguishes absent / unreadable / present `promotion.yaml`; the record-less refusal names the `archive-unrecorded-shared-root.ts` recovery command only for absent; `posttool-core.ts` emits one `shared-promotion-archive` WARN line when `promotionResult.unrecordedRoot` is set; `invoke-contract.md` gains one clause. Fixes done-criteria 1 and 4 (the `shared-promotion`-side half).

## 2. Acceptance criteria

1. `sharedPromotionRecordState(sharedRootPath: string)` is exported from `.claude/hooks/infrastructure/shared-promotion.ts`, returning `{ state: 'absent' | 'unreadable' | 'present', record: PromotionRecord | null }`; `record` non-null iff `state === 'present'`. `'absent'` = no `promotion.yaml` file; `'unreadable'` = file exists but does not parse or is not a mapping; `'present'` = parses to a mapping.
2. `readPromotionRecord` is re-implemented as a wrapper returning `sharedPromotionRecordState(path).record`; `sharedRecordMatches` and `validatedPromotionRoots` keep their collapsed behavior.
3. In `promoteSharedDeliverableForHandoff`, the `record === null` branch splits on state: `absent` sets `unrecordedRoot: true` on the returned `PromotionResult` and its error ends with the literal `Recover: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <inputPath> (archives every pack under the root; the recheck then promotes the local output)`; `unreadable` keeps today's message verbatim and sets no flag. `PromotionResult` gains `unrecordedRoot?: boolean`.
4. `posttool-core.ts` emits `emit('WARN', 'shared-promotion-archive', \`Archive: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff ${params.handoffPath}\`, { skill: skillName, logPath: params.logPath })` immediately after the existing `shared-promotion-recheck` emit, guarded by `promotionResult.unrecordedRoot`.
5. `.claude/workflow/orchestrator/invoke-contract.md` line ~127 (`shared-promotion-failed` recovery sentence) gains one clause naming `archive-unrecorded-shared-root.ts --handoff <handoff>` as the recovery the refusal names when the shared root has no `promotion.yaml`, before the recheck.
6. Planned tests turn green: in `promotion-recheck.test.ts` — `a shared root with no promotion record refuses naming the archive command and every pack under the root` and `a promotion refusal over a present record file names no archive command`; in `shared-promotion.test.ts` — `sharedPromotionRecordState distinguishes an absent record file from an unreadable one and a readable one` and `a shared-owned handoff whose outputs derive no shared root refuses without naming a recovery command`.

## 3. Read-first

- `.claude/hooks/infrastructure/shared-promotion.ts` — `readPromotionRecord` (~:200), the `record === null` refusal (~:326), `PromotionResult` (~:31), `sharedRecordMatches`, `validatedPromotionRoots`.
- `.claude/hooks/posttool/posttool-core.ts` — the `promotionResult` failure block (~:258-275) with the `shared-promotion-recheck` emit.
- `.claude/hooks/tests/promotion-recheck.test.ts` — the new cases at the end of the file (committed at `4eae53953e`).
- `.claude/hooks/tests/shared-promotion.test.ts` — `promotionModule` require block and the new cases.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/shared-promotion.ts` — owned. Add export + `unrecordedRoot` field; split the refusal.
- `.claude/hooks/posttool/posttool-core.ts` — owned. Add the one guarded emit.
- `.claude/workflow/orchestrator/invoke-contract.md` — owned. One clause.
- Paths owned: exactly those three files. Shared test resource: none. Consumed output: none (sibling U2 writes the script file this refusal names; the string is the contract, not the file's existence).
- Chunks that must land first: none.
- Worker worktree created at commit `4eae53953e` (leaf HEAD after rebase).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — leaf tests are committed and locked; a red planned test is a mismatch return, not a fix.
- Do not change the foreign-record or any other refusal branch — criterion 4 requires no command named there; the exception is a revised brief from A.
- Do not reorder `sharedRecordMatches`/`validatedPromotionRoots` to the three-way read — absent and unreadable are equally non-matching there; changing them widens the diff for nothing.
- Do not rename the emit code `shared-promotion-failed`/`shared-promotion-recheck` or message shapes other than specified — existing tests pin them.
- Never run any `git stash` subcommand (every worktree shares one stash); to inspect base use a second worktree. To set work aside, commit it as WIP, then `git reset --soft 4eae53953e` and make the unit's one returned commit before returning.
- Return a mismatch naming the conflict, evidence and smallest brief correction instead of changing scope or an interface.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (deps are absent).
2. `shared-promotion.ts`: add `SharedRecordState` type + `sharedPromotionRecordState` export; rewrite `readPromotionRecord` as the wrapper; add `unrecordedRoot?: boolean` to `PromotionResult`; split the `record === null` branch on `sharedPromotionRecordState(roots.sharedRootPath).state` — `absent` returns the Recover-suffixed error with `unrecordedRoot: true`, `unreadable` returns today's error. (~30 lines)
3. `posttool-core.ts`: add the guarded `shared-promotion-archive` emit after `shared-promotion-recheck`. (~5 lines)
4. `invoke-contract.md`: add the one clause to the shared-promotion-failed recovery sentence. (~1 line)
5. Run the targeted commands in section 7; all must go green. A test red because the expectation is wrong returns a mismatch.
6. Commit all changes as ONE commit on the detached HEAD. Message suggestion: `feat: shared-pack-recovery refusal names archive command for absent promotion record (#684)`. Return the commit ID.

Advisory size: 3 files, under 20 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "no promotion record refuses naming"`
- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "names no archive command"`
- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "stays refused"` (must stay green — C5 guard)
- `bun test ./.claude/hooks/tests/shared-promotion.test.ts -t "sharedPromotionRecordState"`
- `bun test ./.claude/hooks/tests/shared-promotion.test.ts -t "derive no shared root"`
- `bun test --isolate ./.claude/hooks/tests/shared-promotion.test.ts` (whole file must stay green)

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All six acceptance criteria met; every section-7 command green (kept via run-check); one commit containing exactly the three owned files; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
