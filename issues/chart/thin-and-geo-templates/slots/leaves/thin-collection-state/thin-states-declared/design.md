# Design: thin-states-declared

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

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md FS3, C1, C2, TS1 to TS6 and leaves-review-C.md thin-state-in-capture, thin-states-declared 1, 2):
- `EXPR_STRUCTURE` already lives in `_shared/libraries/page-measure.mjs` on main (B FS3).
- A thin section root keeps its component's own `data-section` and adds `data-state`; an empty `data-state` counts as absent (B TS4, C).
- The `_component-map.json` state field is optional; absence means no declared state, so recorded component maps stay valid (B TS3).
- The generated component code is built by `dev-build-astro` from model-facing guidance; the thin leaf owns that guidance and proves on a real build that a declared-state collection with 0 or 1 items in page data renders a root carrying the matching `data-state` (B TS1, TS2).
- The prose fallback for long thin copy is the walk's structural rule (more than one paragraph group, `SectionNote.astro`), canonical once N3 confirms it (C 2).
- Deleting `blankShownCovered` waits on page-data-by-script's removal leaf as well as its derivation leaf (C 1).

Correction 2 2026-11-22 (A's, after ../slots/final-shape-B.md D5): the real-build proof has two parts. A check script finds a built section root with the matching `data-state` wherever page data gives a declared-state collection 0 or 1 items, proven red and green on hand-written dist and page data. The generated component is read on the next build recorded under N2, stated unproven in the thin leaf.

Human-only prerequisite: need N3 (forks/signposts.md `## Needs`), the operator's verification of the Buffalo walk's results for #805, stating which walk lines become canonical and whether the crammed-note defect is accepted; pending. This leaf opens only after it is recorded.

Exclusions: capture of `data-state` belongs to thin-state-in-capture; the split check to template-files-are-stems; `conditional` and the writer marker rule are unchanged.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the "fewer than 2 items" bound has its named source in the #805 decision after N3, so a script may decide it; empty needs no source. Criteria 1 to 3 are mechanical, proven by a fixture build and the page-data check on the committed snapshot; criterion 1 needs a browser build because rendering is the behavior; criterion 2's check is the only guard that a generated component honours the state. The specimen's look is the designer model's choice, read, not tested.

## Leaf architecture

Owned: `dev-build-astro` component guidance (`subroutines/phases/component-library-analysis.md`, `kit/pattern-section-container.astro`); `design-create-components` contract (`_component-map.json` schema state field) and component-construction guidance; the page-data check's blank-collection rule in page-data-by-script's schema module; deletion of `blankShownCovered` and its callers (`check-extracted-entries.js` if still present, `scripts/lib/composition/section-contract.js` `shownFieldErrors`).

Interfaces: state names `empty`, `single`; `data-state` on the section root (forks/thin-state.md "Charting observation").

Blocked on page-data-by-script's `page-data-derivation` and its blank-rule removal leaf. Open for the plan: the exact caller set of `blankShownCovered` at this leaf's base after page-data-by-script's removal leaf; whether changed `dev-build-astro` or `design-create-components` guidance invalidates a replayed recording (then that re-record is cut into its own leaf under N2); whether page-data-by-script's Buffalo snapshot can show criterion 3 once its component map declares no states.
