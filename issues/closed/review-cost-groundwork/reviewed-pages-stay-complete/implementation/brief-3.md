# Brief U3: passing website review completion calls the supersede

## 1. Goal
Plan D2, D3, D6, D7. In `skill-completion.ts`, a passing `write-review-copy` completion whose before file is the website lane supersedes reviewed writer records through U2's `supersedeReviewedArtifacts`.

## 2. Acceptance criteria
1. After the final `result` is computed in `completeDispatchResult` and before `return finalizeDispatchRecord(...)` (around `:415-431`), and only when `result.outcome === 'passed' && skillName === 'write-review-copy' && handoff` (D3: not beside `evaluateAttempt` at `:278-284`, where pass/fail is still unknown):
   - read `<result.log stem>.before.json`: `resolveRepoPathField(result.log)` with its extension replaced by `.before.json`
   - if `lane !== 'website'`, do nothing
   - otherwise build a map from `path.join(pagesDir, page)` to `sha256` for page entries with `kind === 'website'` and a string `sha256`. Entries without one are skipped (D6, the older before shape). `pagesDir` is `resolveRepoPathField(handoff.outputs.deliverable_dir)`.
   - call `supersedeReviewedArtifacts(pagesDir, map, { attempt_id: <handoff.id as string>, log_path: result.log })`.
2. D7: an error thrown by that path (missing or unparseable before file, store error) is caught at the call site, as `evaluateAttempt` errors are at `:278-284`. It is recorded with `recordDispatchSkillFailure(dispatch, 'review supersede error: ' + message, true)`, and the result becomes `blockedResult(skillName, 'SKILL_FAILURE', <before path>, null, 'review supersede error: ' + message, logPath)`. The dispatch is then finalized with that result. A passing result never hides the error.
3. Add `supersedeReviewedArtifacts` to the existing `require('../../skills/_shared/scripts/unit-outcomes')` block at `:93` with its typed signature: `(manifestDir: string, preReview: ReadonlyMap<string, string>, review: { attempt_id: string; log_path: string }) => string[]`.
4. All 11 cases of `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` pass. Existing completion tests stay green.

## 3. Read first
- `.claude/hooks/posttool/skill-completion.ts` `:90-100`, `:270-290`, `:400-432`
- `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts`
- U2's function in `.claude/skills/_shared/scripts/unit-outcomes.ts` (already on your base)
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and interfaces
- Owned path: `.claude/hooks/posttool/skill-completion.ts` only. Use one small private helper that returns the before path and does the read and call, typed strictly.
- Must land first: U1, U2 (on your base). Shared test resource: none. Worktree created at: 257223a3cabdcc5f6c9f2fd9b43d992323100656.

## 5. Do-not
- Return a mismatch with evidence to A instead of changing scope, an interface or another unit's file. Exception: a revised brief from A.
- Write and edit no test. `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` is A's. If it is wrong or stays red once your code is right, return a mismatch.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make one unit commit.
- Stop no process by command-line pattern.
- Add no co-author line to the commit.
Reasons restated: scope stays in plan.md; tests are locked after planning; the stash is shared; pattern kills hit other runs. Exception for each is a revised brief from A.

## 6. Steps
1. Edit per criteria 1-3.
2. Run section 7 (criterion 4).
Advisory size: 1 file, under 8 turns.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts`
- `bun test --isolate ./.claude/hooks/tests/unit-outcome-consumers.test.ts ./.claude/hooks/tests/failure-path-close.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when and report
Criteria 1-4 shown by the commands above.
Keep command output only through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
