# Office source joins (#710)

## Question

1. A page whose section ref starts `locations/` has no office: halt naming `plan-units.ts` (1a) or keep the locked fallback (1b)?
2. R1 multi-office landing: keep `offices[0]` (2a) or leave office unset (2b)?
3. R2 `hasRouteFacts`: keep keyed on `office` (3a) or key on `area` (3b)?
4. How does write-content learn the page's office: `PageBrief.office` (4a) or route facts or an IA stamp (4b)?
5. A one-office sidecar `resolution_brief` reaching every page after #713: Off route (5a)?

### Carries

Lock forks/seed-decision-710.md (O1, contract edits, Not in scope, Done when). Operator grant 2026-11-19T01:23:02Z (INTAKE.md). In flight: issues/open/page-briefs-take-the-stem-brief, issues/open/page-plan-carries-identity.

## Findings

Merged notes slots/map-merged.md K2; rebuttals slots/map-rebuttal-{B,C,D}.md.
- (B,C,D) Finding at the Fix bar against the locked snippet: `view.office === undefined ? section.source_name : …` keeps a concrete wrong ref (`locations/buffalo-ny/geo-areas.md`) on stale route facts, and `resolve` passes any existing file, so the #710 defect returns on a targeted rerun.
- (C) The locked stem-brief `<office>` resolve passes with zero offices on the stem.
- (D) Unset office on a multi-office landing plus 1a halts a correct plan with no fix. (B,C) `offices[0]` cites the first office for a second same-city office's children (`arch-create-ia/subroutines/mapping/local-pages.md`); occurrence unverified.
- (B,C rebuttals) Keying `hasRouteFacts` on `area` sends read-less office pages to the stem brief, whose ref holds literal `<office>` after the lock's §Local Area edit (`wireframe.ts` `joinRoute`, `sectionBriefs`). (D) Keeping `office` gives every local page a brief.
- (B,C,D) `carry-wireframe-briefs.ts` has no evidence-folder input; the page brief is on its path.
- (B rebuttal) After #713 the sidecar `resolution_brief` reaches every page brief, so a one-office text ("service area around Niagara Falls") reaches Sanborn pages; #710 Not in scope names this item.

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

1. 1a, a correction to the #710 lock under the operator's grant (recorded in seed-decision-710.md Taken). Reason: the locked fallback reproduces the reported defect on the path that exists today (stale route facts); fail loud (signposts 7a). Rejected 1b.
2. 2a, lock as written. Reason: no shown case; 2b with 1a stops correct plans. B, C dissent kept.
3. 3a. Reason: 3b re-creates the literal-`<office>` stem fallback. D dissent kept (more local pages get facts-only briefs; recorded brief counts move by script output).
4. 4a. `PageBrief` gains `office`, written by assembly from route facts (the #710 leaf owns it); prep and carry read it from the joined route view. Rejected 4b: a new input file, or a second copy of `officeOf`.
5. 5a. Off route with B's consequence recorded; owner: the #710 Not in scope list, unseeded.

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B): the halt gets its own message naming `plan-units.ts`; the `staleEvidence` helper's "rerun pool-cards.ts and count-topics.ts" text does not fit it.
