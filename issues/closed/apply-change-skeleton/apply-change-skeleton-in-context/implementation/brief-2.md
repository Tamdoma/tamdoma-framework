# Brief 2: no-change rule in the shared apply-change skeleton

## 1. Goal

Plan decision D6 (brief done-criterion 3). The shared skeleton `.claude/skills/_shared/subroutines/targeted/apply-change.md` gains two things. First, a rule that a run which finds nothing to change still writes the standard log, with no affected files, and returns its parent's reply format. Second, Step 5 is narrowed so `HALT: AFFECTED_FILES_UNAVAILABLE` applies only when the changed list cannot be determined, not when it is empty.

## 2. Acceptance criteria

1. The skeleton states that a run changing nothing skips no step. It writes the Step 6 log with an empty `## Affected Files` section and returns the parent skill's reply format.
2. Step 5 says an empty changed list is a valid result, and `HALT: AFFECTED_FILES_UNAVAILABLE` applies only when the list cannot be determined.
3. The heading line `### Step 6: Write the Standard Log` stays exactly as written, appearing once in the file. The planned test counts the text `Step 6: Write the Standard Log` in rendered context.

The planned tests in `.claude/hooks/tests/apply-change-routes.test.ts` are committed and must stay green with your edit alone. The 11 wrapper cases there fail on your worktree until unit 1 lands. That is expected and not yours to fix. The arch-research-keywords case and all older cases must pass.

## 3. Read first

- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (whole file, 66 lines)
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` (an example wrapper, showing that the parent owns the reply format)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list

- Step 5: replace the halt sentence with wording where an empty list is valid and the halt is only for an undeterminable list.
- Add the no-change rule in one or two sentences. Put it where a worker reads it before deciding to stop, for example at the end of Step 4 or in Purpose. Say the run continues to Step 5 and Step 6, writes the log with an empty `## Affected Files`, and returns the parent skill's reply format.
- Do not move any reply format into the skeleton. The design locks the parent as the reply owner (2a).
- Owned path: that one file only. No prerequisites. No shared live test resource. Created at commit `511349c9de286624ca4dcbee3cd98c781fc5c679`.

## 5. Do not

- Do not edit any other file: tests, wrappers, parent SKILL.md files, `context-build.ts` (unit 1 owns it), `_shared/common-boilerplate.md`, or the log-facts contract. The design excludes them, and unit 1 runs in parallel.
- Do not rename or reword the Step 6 heading, because the planned test counts it. Do not add a reply format or facts header. The design rejected 2b.
- If something conflicts, return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.
- Never run any `git stash` subcommand. Worktrees share one stash. To set work aside, make a WIP commit, then `git reset --soft 511349c9de286624ca4dcbee3cd98c781fc5c679` before returning and make one commit for the unit.

Reasons restated: scope is locked by the design, unit 1 owns the builder, the test depends on the Step 6 text, and the stash is shared.

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit the skeleton (criteria 1-3).
3. Run the command in section 7. Expect 11 known wrapper failures (unit 1's), and every other test passing.
4. Commit once, without a Co-Authored-By line.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name u2-routes -- bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts`

## 8. Done-when and report

The edit is committed. The run shows only the 11 `wrapper route renders the shared skeleton` cases failing. Cite the `check <label>: <exit> <path>` line and paste the new wording.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
