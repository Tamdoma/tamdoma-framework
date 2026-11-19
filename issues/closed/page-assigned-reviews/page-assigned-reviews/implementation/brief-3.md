# Brief 3: writer and review rules for carried reviews (U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-assigned-reviews-u3`, created detached at `ba73ef263`. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-assigned-reviews/page-assigned-reviews/plan.md` (D10, D11 lane line).

## 1. Goal

The website writer brief tells every writer how to use carried reviews, and the website review lane keeps them byte-identical. Decisions D10 and the lane line of D11.

## 2. Numbered acceptance criteria

1. `writer-brief.md` § 2 states: every `inputs.reviews` row in the unit spec is quoted word for word, once, with its reviewer as given, in the section whose brief asks for reviews or testimonials. When no section's brief asks for reviews or testimonials, quote none of the rows and name them under Open. A `voc/research.md` quote is never presented as this client's review. (Read by the reviewer on a rendered write-batch worker.)
2. `write-review-copy/subroutines/lanes/website.md` Step 6 "Keep byte-identical" list gains one bullet: every quote and reviewer from the unit spec's `inputs.reviews`. (Read by the reviewer.)
3. `bun test --isolate ./.claude/hooks/tests/website-writer-context.test.ts` still passes.

## 3. Read-first list

- `.claude/skills/write-content/libraries/writer-brief.md` (whole; § 2 "Customer words" is two lines today).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` (Input and Process Step 6).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-content/libraries/writer-brief.md`, `.claude/skills/write-review-copy/subroutines/lanes/website.md`. Nothing must land first. No shared test resource.

`inputs.reviews` shape (written by prep Step 5d in another unit): a list of `{reviewer, stars, quote, source}`, `[]` when the page has none. "Open" is the writer's existing open-items list in its log/handoff notes; use the word the brief already uses if it has one, else "under Open".

Keep § 2 short and plain, matching the brief's style (short sentences, no history wording). One bullet in the lane list, nothing else in the lane.

## 5. Do-not, reasons and exceptions

- Do not edit any other part of the lane (Input facts line, Step 12): the writers-write-full-unique-pages leaf owns that wording.
- Do not edit any test or fixture: planned tests are A's. Exception: none; return a mismatch.
- Do not touch `write-content/scripts/*`, `extract-unit-specs.md` or `test-verify/*`: other units own them.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside with a WIP commit, then before returning `git reset --soft ba73ef263` and make one commit.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.

Reasons and exceptions restated: the lane's wider wording belongs to another leaf; tests belong to A; other paths belong to other units; the stash is shared; scope changes need A's revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit writer-brief § 2 (criterion 1) and the lane list (criterion 2).
3. Run the section 7 command (criterion 3).
4. One commit, message `docs(write-content): writer and review rules for carried page reviews`. No co-author line.

Advisory size: 2 files, under 8 turns.

## 7. Commands

- `akrogon run-check --name u3-writer-context -- bun test --isolate ./.claude/hooks/tests/website-writer-context.test.ts`

## 8. Done-when, evidence and report

Done when both edits are made, the command exits 0 and one commit is made. Cite the `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
