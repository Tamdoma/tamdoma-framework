# Brief U1: before file stores each website page's sha256

## 1. Goal
Plan D1. `check-review-edit.ts record website` stores each page's pre-review sha256 in the before file. `check` never compares it.

## 2. Acceptance criteria
1. `record website <pages> <out.json>` writes `pages[<page>].sha256`: lowercase hex sha256 of the page's file content (the same raw-hex format `unit-outcomes.ts` stores in `artifact_revision`).
2. `check` output and exit are unchanged for any edit: sha256 is not compared, so a reviewed page whose text changed but whose structure held still exits 0.
3. Planned test case "the before file stores each page pre-review sha256" in `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` passes. The other cases of that file need units U2/U3 and are not yours.

## 3. Read first
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`WebsitePage`, `websitePage`, `comparePage`)
- `.claude/hooks/tests/check-review-edit-selection.test.ts` (existing behavior that must stay)
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and interfaces
- Owned path: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` only.
- `type WebsitePage = { kind: 'website'; sha256: string; frontmatter: string; section_ids: string[]; metadata_delimiters: number; approved_spans: string[] }`.
- In `websitePage(text)` add `sha256: createHash('sha256').update(text).digest('hex')` (import `createHash` from `node:crypto`). `comparePage` stays as is.
- Must land first: nothing. Shared test resource: none. Worktree created at: 6fb1f5a3abcf3aa6f5225da9b2e005f7c63f2117.

## 5. Do-not
- Return a mismatch with evidence to A instead of changing scope, an interface or another unit's file. Exception: a revised brief from A.
- Write and edit no test. `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` is A's. If it is wrong or stays red once your code is right, return a mismatch.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make one unit commit.
- Stop no process by command-line pattern.
- Add no co-author line to the commit.
Reasons restated: scope stays in plan.md; tests are locked after planning; the stash is shared; pattern kills hit other runs. Exception for each is a revised brief from A.

## 6. Steps
1. Edit `check-review-edit.ts` as in section 4 (criteria 1, 2).
2. Run the section 7 commands.
Advisory size: 1 file, under 6 turns.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/check-review-edit-selection.test.ts ./.claude/hooks/tests/review-copy-edit.test.ts` (must stay green)
- `bun test --isolate ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts -t 'pre-review sha256'` (must pass)

## 8. Done-when and report
Criteria 1-3 shown by the commands above.
Keep command output only through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
