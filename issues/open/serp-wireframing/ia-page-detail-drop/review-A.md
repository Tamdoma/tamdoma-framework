# Review A: ia-page-detail-drop

check.review, slot A, 2026-11-17. Base `34a89738c79a788c63351e4ebf89d56f108f6a27`. Reviewed head `ca2bd08a5d` (tree equal to `1959422c7b`, the verified head).

## Evidence

- Diff outside fixtures: the five scope templates (Page Summary and Page Details blocks removed), `SKILL.md` Step 4 row, `kit/contracts.md` (two role rows, the "page counts" line), `scripts/ia-plan.ts` (two roles, `hubProblems` tree-route hubs only), and the planned tests. Fixtures: `ia/{buffalo,national,ecommerce}`, `audit/accept`, `keyword-intent`, `stages.json`. Matches plan D1-D3, D8, D9; D4, D6 (no change to marks code or `architecture.md`) held.
- Criterion proofs on 1959422c7b (report): `[ipd-c1]`, `[ipd-c1a]`, `[ipd-c1b]`, `[ipd-c2]`, `[ipd-c3]` 1 pass each; stage 4 25 pass; whole `ia-spine.test.ts` 82 pass; `keyword-intent.test.ts` 16 pass, 2 skip (same 2 skips as base). `akrogon verify` green (`implementation/check-cheap-1794895515391-2710382.log`). Not rerun: no code change since, no specific concern.
- Recorded `ia.md` headings read directly: Buffalo Legend, Page Hierarchy, Handoff Notes; national Legend, Page Hierarchy, Solution Map, Industry Map, Handoff Notes; e-commerce and keyword-intent Legend, Page Hierarchy, Catalog Taxonomy, Content-Commerce Map, Handoff Notes. No page summary, count table, page details or sections.
- Readers (design "Open for the plan"): grep of `.claude/skills`, `docs`, `shared`, `integrations` for `Page Summary|Page Details` outside `arch-create-wireframe` returns nothing. Dropped role names remain only in transcripts of recordings (and `audit/refuse`, `ia/titles`, plan R2).
- Grant audit: 6 launches in report count lines; 6 `check-rec-*` logs; `issues/timings.jsonl` holds 6 `rec-*` names (2 rows each). All under the bound of 10; the 6th beyond the planned 5 is explained (launch 1 rejected for R1). Every run-check printed its `check` line; no abandoned capture pair.
- No `AREA.md` in the diff. Changed behavior is documented in `SKILL.md` Step 4 and `kit/contracts.md`, both updated in the diff; no other documented behavior changed.

## Fixes

None.

## Nits

- N1 `[ipd-c1]` matches the dropped sections by heading or column name. Launch 1 (real `capture-ia.ts --case buffalo` output, report line for launch 1) wrote the page summary as `## Page Counts`, which none of the five patterns match; it was caught by reading headings. Deferred: every committed recording is clean and the instruction cause is removed, so nothing is wrong today; IA is not re-recorded by a later leaf in this chart. Promote to Fix: a committed recording holding a renamed per-type count or per-page table that `[ipd-c1]` passes.
- N2 `SKILL.md` Step 4 says the document holds "the scope template's sections only (Legend, Page Hierarchy, the scope's maps, Handoff Notes)"; the national run wrote Solution Map and Industry Map, which are not template sections, from `mapping/solution-hierarchy` Step 4 "Document cross-links" (no destination named). Deferred: no reader of either section exists and neither is a dropped output. Promote to Fix: a reader that needs those tables in a fixed place, or a run that drops them because of the wording.

## Verdict

nits
