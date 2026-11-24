# Thin collection state

## Question

Q3 How does a collection section with 0 or 1 items render? (a) component-owned declared states in `_component-map.json`, one library specimen per state, default `section-note`; (b) one build-level swap with per-component overrides; (c) composition drops or swaps per member.

Q5 How does the review read thin states? (a) library specimens and map states, already review inputs, with `data-state` joining `structure_signature`; (b) `_component-notes.md` as review input.

Q7 What does N3 hold? Only the thin-state leaf.

### Carries

Seed decision #805 (forks/seed-805.md). Signposts 2a, 3a, 5a, 6a, N3. K1 Off route (the shown rule). Merge Q3, Q5, Q7; rebuttals B 4, 7; C 2, 5.

## Findings

- No framework thin rule; Buffalo's lives in `_component-notes.md` mode notes "Thin-state rule", "trust-signals thin state" and site components (`SectionNote.astro` falls back to split prose above one paragraph group; eight section components fall back to it) (A, B, C).
- `blankShownCovered` (`_shared/libraries/binding-resolution/index.js`) callers: `check-extracted-entries.js`, `scripts/lib/composition/section-contract.js` `shownFieldErrors` (B, C).
- `finished-site-review.md` reads `_component-library.html`, `_component-map.json` (A, B, C). Open leaf review-capture-by-unit picks members by `structure_signature` section names (its plan.md D2), so a thin member looks identical to a full one (B).
- `declared-surfaces.test.ts` components recording checks no thin state (C rebuttal 5).

## Taken

A's pick under full autopilot, 2026-11-22: Q3a, Q5a, Q7a.

Reason: one home for the rule (signpost 3a): the component declares, renders and shows its states, which is how the walk built it (6a port). A build swap would hold the count rule in two places. The "0 or 1" bound's named source is the #805 decision; it holds only after N3; empty needs no source. The review keeps its inputs; `data-state` lets capture tell a thin member from a full one.

Rejected: Q3b (two homes, A's map, withdrawn), Q3c (per-member templates, a source for N), Q5b (prose review input drifts).

Binding mechanisms: a blank collection prop on a member is a declared state, a blank heading stays a finding, `blankShownCovered` is deleted; no word limit, the thin form is a prose layout with no capacity and long thin copy falls back to prose; specimens are built from the longest and shortest real member; `conditional` and the writer marker rule unchanged. The `data-state`-into-`structure_signature` change is its own leaf after review-capture-by-unit; the thin leaf states the sampling gap as unproven until then. No paid re-record of the components recording: if the plan finds a replayed stage the change breaks, that re-record is cut into its own leaf under N2. "A correct thin state is not a finding" is a model judgment read on review-by-template's `site-review-rerecord-by-unit` recording, unproven until then.

N3 asks, as part of the operator's verification: which walk lines become canonical (the `section-note` default, the trust-signals exception, note stacking, the prose fallback) and whether the crammed-note defect is accepted.

Dissent: none standing.

## Charting observation 2026-11-22

- Command: read `issues/open/review-by-template/review-capture-by-unit/brief.md` and `plan.md` D2, step 4, D6, D7. Identity: local operator shell. Version: framework main 154753429c.
- Result: `EXPR_STRUCTURE` moves into `_shared/libraries/page-measure.mjs`; selection takes, per page file and template pair, the smallest member set covering every `structure_signature.sections[].section` name; D6 compares `structure_signature` for unchanged renders; `REVIEW_EVIDENCE_FIELDS` includes `structure_signature`. A thin member has the same section names as a full one, so the sample can skip it.
- Interface fixed at charting (A's): a component in a declared thin state writes `data-state="<state name>"` on its section root element; a section without the attribute is in its normal state. The capture leaf reads it; the thin leaf writes it.
- Cleanup: none. Limits: review-capture-by-unit is at plan stage; its final code names are read at the capture leaf's base.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md FS3, C1, C2, TS1 to TS6 and leaves-review-C.md thin-state-in-capture, thin-states-declared 1, 2):
- `EXPR_STRUCTURE` already lives in `_shared/libraries/page-measure.mjs` on main (B FS3).
- A thin section root keeps its component's own `data-section` and adds `data-state`; an empty `data-state` counts as absent (B TS4, C).
- The `_component-map.json` state field is optional; absence means no declared state, so recorded component maps stay valid (B TS3).
- The generated component code is built by `dev-build-astro` from model-facing guidance; the thin leaf owns that guidance and proves on a real build that a declared-state collection with 0 or 1 items in page data renders a root carrying the matching `data-state` (B TS1, TS2).
- The prose fallback for long thin copy is the walk's structural rule (more than one paragraph group, `SectionNote.astro`), canonical once N3 confirms it (C 2).
- Deleting `blankShownCovered` waits on page-data-by-script's removal leaf as well as its derivation leaf (C 1).

Correction 2 2026-11-22 (A's, after ../slots/final-shape-B.md D5): the real-build proof has two parts. A check script finds a built section root with the matching `data-state` wherever page data gives a declared-state collection 0 or 1 items, proven red and green on hand-written dist and page data. The generated component is read on the next build recorded under N2, stated unproven in the thin leaf.
