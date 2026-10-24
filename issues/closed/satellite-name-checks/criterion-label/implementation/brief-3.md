# Brief 3 — U3 writer/repair instruction text (criterion-label)

Worktree: `/home/ivan/.akrogon/worktrees/framework/criterion-label-u3` (detached at leaf HEAD).

## 1. Goal

Writer-facing subroutine docs teach `ranking.label`, never tell the writer to print `ranking.criterion`, and enumerate `label` in the `ranking` input list. Plan decision D8. Criterion 7.

## 2. Acceptance criteria

1. `page-kind-topn_list.md`, `page-kind-comparison.md`, `page-kind-provider_review.md`: the `ranking` input enumeration lists `label` alongside `criterion`, `direction`, `evidence`, `order`; the `methodology-note`/`verdict` step names `ranking.label`.
2. `repair-links.md`, `repair-paragraphs.md`, `repair-review.md`: the `methodology_note_missing` line says the methodology note names `ranking.label`.
3. None of the six files contains the literal `` `ranking.criterion` `` or the phrase "naming the ranking criterion".

## 3. Read-first

- The six files under `.claude/skills/write-satellite-content/subroutines/targeted/`.
- The proof test `.claude/skills/write-satellite-content/test/writer-instructions-label.test.ts` (read-only for you; do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the six markdown files only. Prereqs: none. Shared test resource: none.

Concrete edits (smallest diff):
- In each page-kind file: `` `ranking`: the geography `ranking` (`criterion`, `direction`, `evidence`, `order`) `` → add `` `label` `` to the enumeration, e.g. `` (`label`, `criterion`, `direction`, `evidence`, `order`) ``.
- topn_list/comparison step 2: `methodology-note: required; name `ranking.criterion`, the client's evidence value, and its source.` → name `` `ranking.label` ``.
- provider_review step 2 `verdict`: `state `ranking.criterion`, its direction, and the client's evidence value` → `state `ranking.label`, its direction, and the client's evidence value`.
- In each repair file, the bullet ending `add or fix the methodology note naming the ranking criterion` → `add or fix the methodology note naming `ranking.label``.

Do not change `write-satellite-batch/SKILL.md` — its `dossier_ref.key` wording keys on the criterion by design (criterion 6).

## 5. Do-not

- Do not edit the test file or any `.ts` file.
- Do not change wording beyond what this brief names — minimal diffs.
- Do not write under `issues/` and no `.env` access.
- A conflicting requirement returns as a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit the three page-kind files.
2. Edit the three repair files.
3. Run the section 7 command; iterate to green.

## 7. Commands

- `akrogon run-check --name u3-writer-docs -- bun test ./.claude/skills/write-satellite-content/test/writer-instructions-label.test.ts` — expect all 12 green.

## 8. Done-when, evidence and report

The command is green with the cited `check` line. Commit one commit on the detached HEAD, e.g. `docs(criterion-label): writer and repair text name the ranking label`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
