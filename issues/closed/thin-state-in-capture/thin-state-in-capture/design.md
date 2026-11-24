# Design: thin-state-in-capture

## Binding decisions, verbatim

### Seed decision #805 (issues/chart/thin-and-geo-templates/forks/seed-805.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) added a thin-state rule to the site's own library notes. That rule becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#805, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Thin collection state (issues/chart/thin-and-geo-templates/forks/thin-state.md)

A's pick under full autopilot, 2026-11-22: Q3a, Q5a, Q7a.

Reason: one home for the rule (signpost 3a): the component declares, renders and shows its states, which is how the walk built it (6a port). A build swap would hold the count rule in two places. The "0 or 1" bound's named source is the #805 decision; it holds only after N3; empty needs no source. The review keeps its inputs; `data-state` lets capture tell a thin member from a full one.

Rejected: Q3b (two homes, A's map, withdrawn), Q3c (per-member templates, a source for N), Q5b (prose review input drifts).

Binding mechanisms: a blank collection prop on a member is a declared state, a blank heading stays a finding, `blankShownCovered` is deleted; no word limit, the thin form is a prose layout with no capacity and long thin copy falls back to prose; specimens are built from the longest and shortest real member; `conditional` and the writer marker rule unchanged. The `data-state`-into-`structure_signature` change is its own leaf after review-capture-by-unit; the thin leaf states the sampling gap as unproven until then. No paid re-record of the components recording: if the plan finds a replayed stage the change breaks, that re-record is cut into its own leaf under N2. "A correct thin state is not a finding" is a model judgment read on review-by-template's `site-review-rerecord-by-unit` recording, unproven until then.

N3 asks, as part of the operator's verification: which walk lines become canonical (the `section-note` default, the trust-signals exception, note stacking, the prose fallback) and whether the crammed-note defect is accepted.

Dissent: none standing.

Exclusions: declaring states, library specimens, rendering and the shown rule belong to thin-states-declared; the split check to template-files-are-stems.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: reading an attribute and covering a set have one right answer, so scripts decide them. Criteria 1 to 3 are proven with the capture's existing stub and fixture pages and, for criterion 1, the existing Playwright measurement path on a fixture page; criterion 2 is new behavior shown red by one deliberate break. No model stage; the review's judging is unchanged.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md FS3, C1, C2, TS1 to TS6 and leaves-review-C.md thin-state-in-capture, thin-states-declared 1, 2):
- `EXPR_STRUCTURE` already lives in `_shared/libraries/page-measure.mjs` on main (B FS3).
- A thin section root keeps its component's own `data-section` and adds `data-state`; an empty `data-state` counts as absent (B TS4, C).
- The `_component-map.json` state field is optional; absence means no declared state, so recorded component maps stay valid (B TS3).
- The generated component code is built by `dev-build-astro` from model-facing guidance; the thin leaf owns that guidance and proves on a real build that a declared-state collection with 0 or 1 items in page data renders a root carrying the matching `data-state` (B TS1, TS2).
- The prose fallback for long thin copy is the walk's structural rule (more than one paragraph group, `SectionNote.astro`), canonical once N3 confirms it (C 2).
- Deleting `blankShownCovered` waits on page-data-by-script's removal leaf as well as its derivation leaf (C 1).

## Leaf architecture

Owned: `EXPR_STRUCTURE` in `page-measure.mjs`, the member selection step review-capture-by-unit builds in `_shared/libraries/finished-site-review/site-capture.ts`, and their tests. The unchanged-render comparison already compares `structure_signature` (`REVIEW_EVIDENCE_FIELDS`), so criterion 3 needs no edit there, only proof.

Interfaces: `data-state` on the element the structure measurement already treats as a section root, which keeps its component's own `data-section` (fixed at charting, forks/thin-state.md "Charting observation"); the value is a state name the component map declares; the capture copies it verbatim and judges nothing about it.

Changed state and consumers: `structure_signature.sections[]` gains an optional `state`; readers that ignore it are unaffected (`satellite-site-capture.ts`, `test-audit-design-impeccable/kit/scripts/review-variants.mjs` reads only `section_order`); consumers are the selection, the unchanged-render comparison (D6) and `REVIEW_EVIDENCE_FIELDS` readers in `finished-site-review.md` Step 2 (the model reads it as evidence; no prose change). `site-review` recordings captured before this leaf hold no `state`; review-by-template's `site-review-rerecord-by-unit` re-records after it.

Open for the plan: the final names of the selection and comparison functions at this leaf's base (review-capture-by-unit is at plan stage).
