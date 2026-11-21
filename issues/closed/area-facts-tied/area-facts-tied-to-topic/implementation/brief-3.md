# Brief 3: website review lane steps 8 and 12 (U3, D3, D4)

## 1. Goal

Add the area-facts tie test to `.claude/skills/write-review-copy/subroutines/lanes/website.md` so review ties or removes an untied row and never restores a left-out one as a brief miss. Plan decisions D3, D4. Lock #724: "area facts have to be tied into the content so they're not sticking out on their own. They have to be in the context of the main topic of the page."

## 2. Numbered acceptance criteria

1. Step 8 keeps its existing text and adds: a passage stating an area row with no link to the page subject is tied honestly from the row and the records, or removed, with an `## Edits` row whose reason names the row (its id, or its place and `source_path` for a folder row, which has no id). The tie adds no claim beyond the row and the records.
2. Step 12 keeps its existing text and adds: an area topic left uncovered because its rows could not be tied, with those rows named under Open in the page's Handoff Notes, is not a brief miss, and the review does not put those rows back.
3. No other line changes. Steps stay numbered 1-12.

No planned test touches this unit.

## 3. Read-first list

- `.claude/skills/write-review-copy/subroutines/lanes/website.md` (whole).
- `.claude/skills/write-review-copy/SKILL.md` Step 4 (the four questions, `## Edits` row fields).
- `.claude/skills/write-content/kit/contracts.md` area_facts shape (folder rows: no `id`, have `source_path`) and Handoff Notes (Completed, Decisions, Open).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/write-review-copy/subroutines/lanes/website.md` only.
- Prerequisites: none. Shared test resource: none.
- Worktree created at commit: 67719bec063763f27bf95d2e6abd4a167984019b, path `/home/ivan/.akrogon/worktrees/framework/area-facts-tied-to-topic-u3`.

## 5. Do-not, reasons and exceptions

- Do not change `check-review-edit.ts` or any script. Reason: the tie is a model choice; no script decides it.
- Do not touch any file outside your owned path. Reason: the other two wave-1 units own the other files. Exception: none; return a mismatch to A with evidence.
- Do not restate or change any sourcing rule ("Facts only from records", "Area rows", "Every area claim comes from an `inputs.area_facts` row"). Reason: design Q1 keeps the new rule separate so a later rewrite of the area rule does not cover it.
- Do not write or edit any test. Reason: the design binds "no test pins the new wording". Exception: none; a test that goes red returns a mismatch.
- Do not add a script check on page prose or a count/keyword match for "tied". Reason: the tie is a model choice (standing-design model-choice line).
- Never run any `git stash` subcommand. Reason: every worktree shares one stash. To set work aside, make a WIP commit; before returning, `git reset --soft <creation commit>` and make the one returned commit.
- If the brief conflicts with the file you find, return a mismatch with evidence and the smallest brief correction instead of changing scope.
Reasons and exceptions restated: owned-path only (sibling units), no sourcing-rule change (Q1), no tests (design), no prose check (model choice), no stash (shared stack), mismatch instead of scope change (exception: a revised brief from A).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit step 8 (criterion 1) and step 12 (criterion 2).
3. Run the section 7 command; confirm both additions appear under `## Subroutine: lanes/website`.
4. Commit once: `docs(write-review-copy): tie or remove untied area rows (#724)`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

`akrogon run-check --name u3-render -- bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json website --page 1`

## 8. Done-when, evidence and report

Done when criteria 1-3 hold. Cite the `check u3-render: <exit> <path>` line, paste the two rendered steps, return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
