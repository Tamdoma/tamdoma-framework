# Brief U4: parallel.md "Selected-page rewrite" states the new rule

## 1. Goal
Brief criterion 4. Rewrite the last sentence of the "Selected-page rewrite" section in `.claude/workflow/orchestrator/parallel.md` (line 114) to the new rule.

## 2. Acceptance criteria
1. Today the closing sentence says: "After the review, writer `complete` is the status text from the pre-review sync, and the writer outcome record is stale for pages the review edited, as after a full-run review." Replace it so it states:
   - After a passing website review, the writer outcome record stays current for each page the review edited: the review completion supersedes it with the reviewed hash and the review log as source.
   - A page edited outside a review, a page whose recorded hash did not match its pre-review hash, or a unit whose spec input changed still reads pending.
   - A review that does not pass supersedes nothing.
2. The rest of the paragraph and file is unchanged. Use plain, short sentences in the file's existing style.

## 3. Read first
- `.claude/workflow/orchestrator/parallel.md` (the "Selected-page rewrite" section)
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and interfaces
- Owned path: `.claude/workflow/orchestrator/parallel.md` only.
- Must land first: nothing. Shared test resource: none. Worktree created at: 6fb1f5a3abcf3aa6f5225da9b2e005f7c63f2117.

## 5. Do-not
- Return a mismatch with evidence to A instead of changing scope, an interface or another unit's file. Exception: a revised brief from A.
- Write and edit no test. `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` is A's. If it is wrong or stays red once your code is right, return a mismatch.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make one unit commit.
- Stop no process by command-line pattern.
- Add no co-author line to the commit.
Reasons restated: scope stays in plan.md; tests are locked after planning; the stash is shared; pattern kills hit other runs. Exception for each is a revised brief from A.

## 6. Steps
1. Edit the sentence (criteria 1, 2).
2. Run section 7.
Advisory size: 1 file, under 4 turns.

## 7. Commands
- `git --no-pager diff` (shows a one-sentence change)

## 8. Done-when and report
Criteria shown by the diff.
Keep command output only through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
