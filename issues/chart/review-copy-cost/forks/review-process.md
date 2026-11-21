# Website review process and re-record scope

## Question

Q1. Where do the review's process changes sit (stop reading siblings for repeats; review the whole page, then send all its fixes in one message), and which recorded review sessions are re-recorded?

### Carries

- Signpost 4a: a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant.
- repeat-decider Taken (selected-page rewrite runs scoped verify, a1).

## Findings

Merged notes: slots/map-merged.md Q6; rebuttals B R2, R4, R5; C.

- Research: better-than-training · SKILL.md Step 4 and lanes/website.md steps 1-5, read 2026-11-19; the cost was measured on the website lane only (INTAKE) · placing the lines in the website lane keeps landing, pitch and satellite recordings valid · B pick.
- Correction (C): the website `repeated_passage` plant is already within-page (review/website/before/core-pages/contact.md:29,36; review-plants.ts:344-353 checks contact.md alone); review-plants.ts needs no edit.
- B R2: rewrites keep a repeat check only once a1 lands; website/rewrite r4 and r5 (website-rewrite.test.ts:421-459) assert the --units review removes a cross-page repeat; the lane text change makes the website/rewrite review session stale anyway.
- B R5: the blocked-by on the verify leaf chains paid leaves; with a1 folded in here, this leaf runs scoped verify in the rewrite path and so consumes the verify leaf's repeat decision.
- C: if the pin flips, move the batching line to Step 4 for every lane. Not taken: the pin leaf tests on the website-lane process as built.

- Probe PR3 (Explore, 2026-11-19): capture-review.ts `--case record --lanes website` re-records the website review and its verify session as a pair (capture-review.ts:113,422,574); website/rewrite re-records only as the whole chain (capture-website.ts:876-891,1209-1211); local S6 cannot run alone (capture-local.ts:650-656). The verify text change (repeat-decider) and the lane text change stale the same recordings (review/website holds both sessions).

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: lanes/website.md only. The website review reads no other page for repeats (full and `--units` runs; within-page repeats stay its defect), reviews each page whole and sends that page's fixes as Edit calls in one message, and leaves a defect-free page untouched. parallel.md "Selected-page rewrite" gains the scoped evidence and verify step (repeat-decider a1).
- One paid leaf holds this change together with repeat-decider's verify text, so each affected recording is re-recorded once at the final text: review/website (review and verify pair), verify/website, and the website/rewrite chain, with r4 and r5 rewritten to the new rule; the plan lists any other recording holding a content-writing-verify or website-lane review session and re-records or states it. Blocked by the evidence-script leaf. Reason: both changes move one duty (cross-page repeats) from review to verify and stale the same recordings; two leaves would pay twice. Signposts: 4a, price.
- Rejected: SKILL.md Step 4 for all lanes (six stale recordings, unmeasured lanes); separate verify and process leaves (overlapping re-records, a chain of paid leaves, B R5).
- Standing dissent: C on moving the batching line to Step 4 if the pin flips.

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- With repeat-decider a2, the paid leaf edits no parallel.md text; the website lane's `unit_ids` comparison step reads the evidence list instead of untouched pages. The website/rewrite chain is still re-recorded because the lane text changes; its planted cross-page repeat stays the `--units` review's to remove (C point 4 answered by a2).
- repeats-move-to-verify is also blocked-by reviewed-pages-stay-complete (B C2, C 2): the re-recorded chain runs skill-completion.ts, so it must record after the supersede lands; this leaf updates website-rewrite.test.ts c2 against the new recording.

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): the captures of review/website and verify/website run one after another because capture-verify.ts places review/website/after as its input (:120) (C; B noted the earlier timestamp reason was wrong). The website review plant is already within-page (B D4), no plant change.
