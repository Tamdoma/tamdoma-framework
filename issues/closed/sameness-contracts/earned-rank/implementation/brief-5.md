# Brief 5 — U5 writer/repair/audit prose: earned-rank wording (plan D10)

## 1. Goal

Update the prose contract so no instruction tells a writer, repairer or auditor that the client ranks first or links item 1. Plan decision D10, criterion 5. Leaf: earned-rank.

## 2. Numbered acceptance criteria

1. After the edits, `grep -n "item 1\|order\[0\]\|first <li>\|strictly first\|first place\|client.name first" .claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md .claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md .claude/skills/write-satellite-content/subroutines/targeted/page-kind-provider_review.md .claude/skills/write-satellite-content/subroutines/targeted/repair-links.md .claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md .claude/skills/write-satellite-content/subroutines/targeted/repair-review.md .claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` prints no remaining client-first rule (heading lock phrases like "ends in ranked list" must stay).
2. The ranked-list part text in `page-kind-topn_list.md` reads: a contiguous run of `ranking.order` from rank 1, truly numbered, length is the writer's choice; `[[BODY_LINK_HOST]]` goes in the client's own item (the client's position in `ranking.order`), never item 1 by rule; on the planned page the run reaches the client's rank.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` — lines 9-10, 28, 36, 46-48.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md` — line 20.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-provider_review.md` — line 30.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` — line 26.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — line 30.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-review.md` — line 26.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — step 3 line 38.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own (prose only, no code or tests):
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-provider_review.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-review.md`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`

Edits:
1. `page-kind-topn_list.md` L28: rewrite the rank-item link rule — on the planned top-N page the client URL links inside the client's own ranked item (its position in `ranking.order`) and nowhere else; rank items carry no other link on any top-N page.
2. `page-kind-topn_list.md` L36: `the ranked list` part — numbered entries print a contiguous run of `ranking.order` starting at rank 1, numbered truly; the client sits at its position in `order` (no `order[0]` claim); `[[BODY_LINK_HOST]]` replaces the client's own entry on the planned page; keep the "heading ends in ranked list" sentence verbatim.
3. `page-kind-topn_list.md` L48: `except the client link inside item 1` → `except the client link inside the client's ranked item of the planned top-N page`.
4. `page-kind-comparison.md` L20: `still table every ranked provider` → table the providers the page prints — the same run `the ranked list` defines (or equivalent single phrase conveying the printed prefix).
5. `page-kind-provider_review.md` L30: `as the reason for first place` → as the reason for its rank (evidence value and position in `ranking.order`).
6. `repair-links.md` L26, `repair-paragraphs.md` L30, `repair-review.md` L26: `rank_item_link_forbidden` → "no link in top-N rank items except the client URL inside the client's own ranked item of the planned top-N page — the slug the brief names as `planned_topn_slug`"; `client_link_misplaced` → "the client URL in any other rank item, or inside the client's item of a non-planned page". In `repair-links.md` only, also update `ranked_list_first_item_not_client` → `ranked_list_client_link_wrong_item` (planned client link belongs inside the client's own numbered item — move it there via `[[BODY_LINK_HOST]]` or the item order) and add sibling entries `ranked_list_numbering` (list numbering starts at 1), `ranked_list_item_wrong_provider` (item i names `ranking.order[i-1]` — fix the run's order or missing provider), `ranked_list_extra_item` (the list printed past `ranking.order`), `ranked_list_stops_before_client` (on the planned page the run must reach the client's rank) — same parenthetical style as `ranked_list_section_missing`.
7. `check-link-payload.md` L38: `inside the first <li>` → `inside the <li> at the client's rank — the client's position in the top-N page's sitemap `providers` order —`.

## 5. Do-not, reasons and exceptions

- Prose only: do not touch `.ts`, `.json`, tests or fixtures.
- Do not weaken the "ranked list" heading lock or the sentinel mechanics — the rule is earned rank, not free placement.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Reasons and exceptions restated: prose-only diff; plan is the contract; mismatches return, they do not self-fix.

## 6. Ordered steps

1. Read the seven files; apply edits 1-7.
2. Run the criterion-1 grep; confirm no client-first wording remains.

Advisory size: 7 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name prose-grep -- sh -c 'grep -nE "item 1|order\[0\]|first <li>|strictly first|first place|client\.name first" .claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md .claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md .claude/skills/write-satellite-content/subroutines/targeted/page-kind-provider_review.md .claude/skills/write-satellite-content/subroutines/targeted/repair-links.md .claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md .claude/skills/write-satellite-content/subroutines/targeted/repair-review.md .claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md; test $? -eq 1'`

(grep finding nothing exits 1, which the `test` turns into exit 0.)

## 8. Done-when, evidence and report

Commit the seven prose files. Report the commit ID, the `check prose-grep:` line, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
