# Brief 2: U2 select-mockup halts on a plan-less flat artifact

## 1. Goal
Plan D3, D4. `select-mockup.ts` `findPlanFile` throws U1's `MockupsLayoutError` when no candidate plan exists and the artifact sits directly in the flat `deliverables/design/mockups` dir, before any state.md write.

## 2. Acceptance criteria
1. `select-mockup.ts select flat-pick.html --words x --variants-dir <ws>/deliverables/design/mockups` with no plan exits non-zero, stderr contains `deliverables/design/mockups/<project>/`, workspace state.md bytes unchanged.
2. Same with `--source operator` (reaches `retiredPlanEntries` inside `withProgression`): same result.
3. Artifacts in project dirs (plan-less or not) and imports keep today's behaviour.
Planned test (committed, do not edit): last case of `.claude/hooks/tests/selection-fields.test.ts` ("writer: a flat-placed artifact with no plan halts..."). Target: all 14 cases green.

## 3. Read first
- `.claude/workflow/scripts/select-mockup.ts:150-230` (`findPlanFile`, callers), `:352-384` (`admitSelected`), main's catch at ~430.
- `.claude/skills/_shared/scripts/active-set.ts` exports `MockupsLayoutError` (constructor `(variantsDir: string)`, `code 'MOCKUPS_FLAT_DIR'`) and `isFlatMockupsDir(dir: string): boolean` (landed by U1).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
Owns: `.claude/workflow/scripts/select-mockup.ts` only. Prerequisite: U1 (landed on the lane; your worktree starts after it). Worktree created at commit 71c2e9639f44b79165472a79babc0b5c376372d2.
- Import both from `'../../skills/_shared/scripts/active-set'`.
- In `findPlanFile`: `const found = candidates.find(...)`; if `found === undefined && isFlatMockupsDir(path.dirname(artifactAbs))` throw `new MockupsLayoutError(path.dirname(artifactAbs))`; else return found. No new catch: main's existing catch prints `select-mockup: <message>` and exits 1.

## 5. Do-not, reasons and exceptions
- Do not touch active-set.ts (U1's) or add any catch for the new error (design: no consumer catches the halt).
Standing exclusions:
- Never run any `git stash` subcommand: every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, make a WIP commit; before returning, `git reset --soft 71c2e9639f44b79165472a79babc0b5c376372d2` and make the unit's one returned commit.
- Write and edit no test file. A planned test that stays red once your code is correct, or looks wrong, is a mismatch you return to A with evidence (failing output, the code, the smallest brief correction).
- Do not change scope, an interface, or files outside "Owns". Return a mismatch instead. Exception: a revised brief from A.
- Stop no process by command-line pattern (pkill -f, killall). Use `akrogon stop-run <run-id>`.
- No new dependency, no comments on unchanged code, no fallback or broad try/catch.
Reasons and exceptions restated: the stash is shared across worktrees (no exception); tests are locked after planning (exception: none for workers); scope is the plan's (exception: a revised brief from A).

## 6. Ordered steps
1. Edit findPlanFile (criteria 1-3). Run the targeted test. Commit.
Advisory size: 1 file, under 6 turns.

## 7. Commands
First: `bun install --frozen-lockfile --backend=copyfile` in the worktree.
- `akrogon run-check --name u2-select -- bun test --isolate ./.claude/hooks/tests/selection-fields.test.ts`
- `akrogon run-check --name u2-import -- bun test --isolate ./.claude/hooks/tests/selection-import.test.ts` (must stay green)

## 8. Done-when, evidence and report
Both commands exit 0. Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Commit one commit (no Co-Authored-By line, no Test-Change trailer needed since you touch no test). Return the commit ID and this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
