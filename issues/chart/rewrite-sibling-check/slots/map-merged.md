# Merged opening map: rewrite-sibling-check (#617)

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md (blind, HEAD 0d1b788387, 2026-11-14). Tags name the slots that wrote the line.

## State at HEAD

- Reproduces. `batch-size-fit.ts` `siblingHeroes` (from `rewriteBatchItems`, reached through `batch-lane.ts` `emitDeclared`) throws `SIBLING_HERO_MISSING:<id>` when an unselected route-parent sibling page has no `hero` section, before any handoff is staged (A,B,C,D). B reproduced it on the committed ecommerce fixture `fixtures/client-voice-spine/ecommerce/good/review/before/` (`SIBLING_HERO_MISSING:cooler-tote`). `batch-lane-rewrite.test.ts` passes 11/11 and its test 5b pins the refusal as intended (C,D).
- Wider than ecommerce: product pages open with `product-title` (`write-content/subroutines/units/product-page.md`), ecommerce and national section libraries name no `hero`, local `section-patterns.md` offers `hero-centered` and `hero-minimal`, `commerce-functional.md` uses `cart-hero`, legal pages carry no markers (B,C,D). The wireframe is the one source of section names (`write-content/kit/contracts.md`) (D). The report's "category pages never have hero" is too broad: the committed camp-kitchen category has one (B).
- Only reader of `sibling_heroes`: `write-batch/SKILL.md` section Work (repeat no sibling hero passage, copy each sibling hero verbatim into `## Rewritten units`); no script reads the key or the log section (A,B,C,D). Four test files read it: `batch-lane-rewrite` 4 and 5a to 5d, `website-rewrite` c4, `output-dir-identity` one rewrite test, `client-voice-spine` rewrite links 1 and 2 over recorded files (A,B,C,D).
- Size: each selected item carries its own copy of every unselected sibling's text, no cap; flat routes give every product every other product, and every top-level page shares `/` (B,C,D). An unclosed `hero` runs to the next marker or end of file (D). `fitSlot`/`checkFit` (10 pages of 28,000 characters) on emit is the backstop; `batch-lane.ts fit` measures create items only, so prep fit does not cover rewrite (B,C).
- Extraction manifests carry no `route`, so the extraction rewrite gets no key today, by accident (C,D).
- Create-lane repeat protection is the review phase `content-writing-review` (`write-review-copy`, all three website blueprints): batches by frontmatter `page_type`, up to 8, distinctive passages carried forward, a repeat on a sibling page is a concrete defect; agent judgment, no script (A,B,C,D).
- Rewrite lane: `parallel.md` Selected-page rewrite runs no review (A,B,C,D). `lanes/website.md` Process 1 in selection mode batches only selected pages, so untouched siblings are never read (A,B,C); no `write-review-copy` input key declares the selection the lane reads (D). `ecommerce-website.md` principle 14 lists the rewrite path with no review (D). Closed chart content-unit-change (fork inventory-route, Taken) already asked for "finalize, review and verify scoped to those units" and the procedure never got it (D).
- Origin mismatch: `sibling_heroes` came from client-voice-writing F5 (a services hub's rows stale against its children's heroes); route-parent siblings never include a hub's children, and no fork recorded a reason for hero-only, route parent or refusing (A,D). In #617 (66 selected products) the likeliest repeats are selected pages against each other, which the payload excludes (D).

## Forks and positions

- Owner of "a rewritten page repeats no sibling": remove `sibling_heroes`, `siblingHeroes`, `routeParent`, the refusal, the write-batch rule and its log section, and add the existing review as a step of Selected-page rewrite before extraction (A,B,C,D). Repaired hero extraction, first-section substitute, skip, or a cap rejected: silent loss or arbitrary cap, two owners (A,B,C,D).
- Change to what blocks: removing `SIBLING_HERO_MISSING` is the operator's (B,C,D; the operator's 2026-10-16 decision, agent-latitude check-retirement Taken 2a, "the operator decides every change to what blocks"). A argued signpost 3a's guard clause covered it; A withdraws, since 3a is A's own pick and 2a is the operator's. Adding the review step, whose structure check can stop a rewrite, is also a change to what blocks (C,D). One needs row for both (C).
- Comparison scope: selected pages plus untouched pages of the same `page_type`, read-only, edits only on selected pages (A,B,C); selected only (D, least sure; untouched-sibling coverage was only ever heroes named `hero`).
- Sibling set: `page_type`, not route parent (B,C,D; A implied).
- Recording: re-record under N1 (A open, B); hand-edit recorded handoff and assertions with the edit recorded, as leaf rubric-content-pin did (D); compare minus the key and drop the sibling assertions (C, either).
- Split: one outcome, one leaf; the removal and the review step land together, since removal first leaves a gap (A,B,C,D). D: two leaves only if K1 and K2 are answered differently.

## Pitfalls and what removes them

- Review edits after the writer `sync --units` may void writer outcome records; place review before the sync, or prove sync accepts reviewed pages (C,D).
- Extraction before review carries pre-review text into JSON; review sits before the extraction rewrite (A,B,C,D).
- Reviewer edits an untouched page whose JSON is never redone; lane text says selection-mode edits land only on selected pages, and the proof shows untouched pages byte-identical; `check-review-edit.ts --units` guards selected structure only (B,C).
- Whole-page comparison flags required repeated facts (purchase facts, shipping, legal, approved text) on product pages; lane text exempts required facts, reviewer judgment (B,C).
- Reading ~140 untouched product pages per rewrite costs time and tokens; carry rule, stated as cost (A,B,C).
- Selected pages in different batches never see each other (B,D); the review compares across batches.
- Merge order with merged leaf check-review/review-promise-alignment (#626) on the same skill files; it is merged, so the leaf rebases on it (B,C,D).

## Key parts to prove before handoff

- `check-review-edit.ts record`/`check website ... --units` accept a selection (A,B,C,D).
- `batchItems` gives rewrite the create item (test 4) (B,D).
- `sync --units` re-evaluates only selected rows; behavior after a review edit (C,D).
- A selected `write-review-copy` handoff can be built and dispatched from the rewrite walk (C,D).
- `emitHandoffs` fit backstop measures rewrite handoffs (B,D).
- A paid model run only if the recording is re-recorded (A,B,C,D).

## Recorded only

- The client-voice-writing F5 hub-row staleness (a hub summarizing its children) is a different defect; not this report (A,D).
- `batch-lane.ts fit` measuring create items only stops mattering once rewrite items equal create items (C,D).
