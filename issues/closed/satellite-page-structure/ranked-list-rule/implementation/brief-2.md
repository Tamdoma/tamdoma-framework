# Sub-brief 2 — ranked-list-rule U4: template heading sentence + repair-links fix line

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: /home/ivan/.akrogon/worktrees/framework/ranked-list-rule-u4

## 1. Goal

State the ranked-list heading rule in the topn_list writer template and name the fix for the two new assembly findings in `repair-links.md` (plan D5).

## 2. Acceptance criteria

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` gains one sentence stating that the `ranked-list` section's `##` heading ends in the words "ranked list" (assembly and the audit locate the section by that heading). Placed inside output-structure step 3 (`ranked-list`), so the writer sees it where the section is described.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` names both new `links` findings and their fixes: `ranked_list_section_missing` (add or repair the `##` heading ending in "ranked list" directly above the numbered list, with no other `##` between them) and `ranked_list_first_item_not_client` (the planned client link belongs in item 1 of that numbered list — move it there via `[[BODY_LINK_HOST]]` or the item order). Added to the `unsourced_number: <detail>` item line alongside the other link findings it already lists.
- No test is run and no code is touched.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (step 3 text).
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` (the `unsourced_number` item line listing link findings).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `page-kind-topn_list.md`: in numbered output-structure item 3 (`ranked-list`), append a sentence such as: "Give the section a `##` heading that ends in the words "ranked list"; assembly and the audit locate the ranked list by that heading." Adapt the wording to fit the paragraph; the required content is the heading ends in "ranked list" and that the checker finds it by heading.
- `repair-links.md`: extend the `unsourced_number: <detail>` resolution line's finding list with `ranked_list_section_missing` and `ranked_list_first_item_not_client`, each with a parenthetical fix clause in the file's existing style.
- Owned paths: the two files. No prerequisites, no shared test resource. Another open leaf (writer-page-headings) edits the same files later; keep this leaf's diff minimal and untouched elsewhere.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file — including `SKILL.md`, `quickref.md`, `repair-paragraphs.md`, `repair-review.md` or `check-link-payload.md`; the plan scopes docs to these two.
- Do NOT restate the audit's walk in the template beyond the one heading sentence — the template teaches the writer the rule, not the algorithm.
- Do NOT add, rename or reformat surrounding lines — minimal diff; the sibling leaf's section-id removal must survive a rebase.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

Advisory: 2 files, under 8 turns.

1. Read both files.
2. Edit `page-kind-topn_list.md` step 3.
3. Edit `repair-links.md` item line.
4. `git add` the two files, commit (message: `docs: topn_list ranked-list heading rule and repair fixes (ranked-list-rule U4)`), return the commit ID plus the two new sentences verbatim.

## 7. Commands

None — doc-only unit; no test command is named.

## 8. Done-when, evidence and report

Both sentences landed verbatim in the two files and are pasted in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
