# page-copy merged notes (A, B, C)

Sources: page-copy-A.md, -B.md, -C.md, all 2026-11-23.

## Q1 H1 variety in a family (#843)

Makers: meta-tag-generation "H1 (P4)" is a per-page rule; one session writes every H1 with no family view (A,B,C). `meta-plan-summary.js` checks title and description only, `check-seo-plan.ts` faults a blank H1 only (A,B,C). Late sensor: operator item 10 (A,B,C). Buffalo's defect had 0 exact duplicates (134 distinct), so a duplicate check alone would not have caught it (B E3). All 12 committed mappings and Buffalo's have 0 duplicate H1s (B,C).

Options:
- Exact duplicate H1, one right answer: `duplicates(record => record.h1, 'META_PLAN_H1_DUPLICATE')` in `meta-plan-summary.js` (A,B,C); also `SEO_PLAN_H1_DUPLICATE` in `check-seo-plan.ts`, the planning exit gate, plus `META_` code parity rows in `meta-content-coverage.md` (C). `plan_violations` is data and the script exits 0, so only the exit gate stops anything (B K4, QA1).
- Same form in a family, the planner's choice: rule in "H1 (P4)" (A,B) or in `kit/planning-meta-mapping-template.md` with one-line pointers from the three planning subroutines (C; B K2 notes three copies of the H1 sentence). Rule parts: family members do not share one sentence form with names swapped (A,B,C); each keeps its main keyword words and place (A,B,C); every qualifier comes from a business record (B, Buffalo rewrote 11 "Top-Rated"/"Trusted"). Not canonical: "8-10 forms per family", "at most 3 per pest", an "H1 Forms Applied" table (B).
- Evidence for the planner: H1s grouped by template, `h1_by_template` from a new optional `template` field in `meta-mapping.js` (C); grouped by page-plan `page_role`, then service, then area, built only if the planner cannot hold a large family (B); optional (A). B X3 probe: Buffalo's mapping files 17 town pages under HOME, 11 under LOCATION, service hubs and 76 geo pages under SERVICE-LOCATION, so template is not the family the operator saw.
- Rejected (A,B,C): a script that fails "same form" (text-match or count proxy; Buffalo's approved plan repeats forms up to 3 times in one pest); a keyword-and-town presence check (B X2).

Pitfalls: `test-meta-tag-batch` writes in batches of 3, no worker sees a family (B K3). The 2026-11-22 ruling that no H1 repeats the hero badge has no home before the mockup (B QA2). Planner recordings go stale in content only; the proof of the family rule is a paid re-record of `ia-spine/seo-planning/buffalo` (B,C), cut under N5.

Leaf: one, no dependency (A,B,C).

## Q2 links inside sentences (#844)

B finding: the writer-brief line the fork quoted ("place every `inputs.internal_links` entry...") is not on HEAD; it is Buffalo's installed copy of the unlanded writer-follows-spec drafts for #721 and #722 (Buffalo commit 61909e327). Buffalo's defect and fix both ran under that brief. #722's town-page rule ("points to the parent page for the rest") instructed pointer copy (B M3).

Options:
- One rule in `writer-brief.md` § 7 beside "Real links only": links sit inside a sentence about the reader's need, `anchor_text` is a hint, copy never talks about the site or its pages (A,B,C); one link is a sentence, never a table, a brief that asks for a list stays a list (B); reword #722's parent-page rule (B); reword `kit/templates.md` "Canonical Service Area Grid Framing" subheads that talk about the site (B K6).
- Delete the per-unit copies: 11 unit "Insert links" steps with minimums, `location-page.md` Step 8 and its own-line links, `custom-page.md` and `core-homepage.md` placement lines (A,B,C; 14 places, B,C). `internal_links` is required from the IA in every unit spec (A probe, `kit/contracts.md`).
- Placement: a leaf here against HEAD (A,C, no dependency) vs fold into the writer-follows-spec #722 draft before its handoff, since both edit the same brief section and #721's pending paid proof re-records the same writer session (B), or a leaf here blocked by #722.
- Rejected (A,B,C): port Buffalo's `meta_page_copy` regex census; a script failing lone-line links or link text equal to `anchor_text`; rename `anchor_text`; a copy of the rule in write-review-copy.

Pitfall: item 12's lone bottom section comes from town pages reusing the home section list; no fork here owns it (B K7).

## Points where slots differ

1. D1 duplicate H1 home: `meta-plan-summary.js` (A,B) vs that plus `check-seo-plan.ts` and parity rows (C).
2. D2 family rule home: "H1 (P4)" (A,B) vs the shared mapping template with pointers (C).
3. D3 evidence grouping: none or conditional (A,B, by page_role) vs `h1_by_template` (C, by template).
4. D4 #844 placement: leaf here (A,C) vs fold into the #722 draft (B).
