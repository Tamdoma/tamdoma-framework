# Final shape: recording picks + sibling-owner Q4 wording (A, 2026-11-14, autopilot)

Check this one shape. Reply only with a concrete defect (wrong file fact, contradiction, a recording this leaves invalid, a property no proof reaches), each with path:line. Write to slots/recording-final-check-<X>.md and message `done X: <path>`.

## C1 sibling-owner Q4, corrected (replaces the Q4 sentence)

One sentence in lanes/website.md, taking precedence over SKILL.md Step 4's repeat rule: **across pages**, these are not repeat defects: a sentence stating that page's own `state: known` purchase fact, legal source text on a legal page, an approved span, and a structural output the writer brief requires (a repeated CTA keeps its CTA, its wording may change; a required shared label may stay). **Within one page** each is still a repeat defect: keep one occurrence. Discretionary or sales copy repeated across pages stays a defect, and so does a business-record fact that is not one of the above (review/website log.md:27 "Self-pay is $145 per visit" is still removed). Dropped: "record facts that page must state".

## Q1 rewrite recording

- Re-record the whole rewrite case once. `runRewrite` (capture-website.ts:792-810) gains the review between the writer sync (:797) and the extraction rewrite (:803), its handoff built by the existing `reviewHandoff` (:96, :903) with `unit_ids` = writer dispatch set and `previous_phase_handoff_path` = lowest-batch write-batch handoff of the round.
- Plant: after the writer sync, snapshot the pages (post-sync, before the plant), then copy one discretionary paragraph with no business-record value from untouched pelvic-floor into selected sports-injury, recorded in plants.json. Replay asserts the review removed it from sports-injury and pelvic-floor is byte-identical to the snapshot.
- Run limit: at most 1 capture invocation, counting every invocation that reaches a paid session, whatever its outcome (B). A failure ends the attempt as an operator blocker; a second run needs a new grant.
- Free preflight before the paid run: bun test batch-lane-rewrite, output-dir-identity, check-review-edit-selection; validate-handoff VALID on the built review handoff; check-review-edit record/check --units exit 0; grep sibling_heroes over the driver and skills empty. Driver and test commit lands before the recording commit.
- The leaf greps the re-recorded review child transcript for the new `unit_ids` description and states the result for landing, pitch and satellite (D: SKILL.md:38 description absent from review/website/01-review transcript-child.jsonl).

## Q2 other website reviews

- Re-record review/website only, run limit 1 (D): `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website`. It is the one recording whose edits reach C1's boundary: a cross-page business-record repeat (log.md:27) and a within-page planted repeat (log.md:19, review-plants.ts:114-120).
- Kept with this reason: C1 only narrows the defect set, and the selection and untouched-page text acts only when `unit_ids` is set, which whole-dir reviews never carry, so a kept recording changes only through a recorded removal or rewording C1 now forbids. Free check at charting, every repeat row read:
  - ecommerce good log.md:15,17,18,21,23; omit-fact :18,20-29,31; contradict-fact :19,22-25,27; equivalent-fact :14,15,17,19-23: all within-page, or a link kept with new wording (omit-fact :29; equivalent-fact :19,:23 remove a second link on the same page, the CTA link stays). Each removed required fact is still stated on that page (the row names where).
  - local/recording/review/log.md:16,18-20,22-24,26: within-page, or cross-page discretionary service-page copy (:19, :24); local has no purchase facts, no legal page, no approved span in those rows.
  - No row removes a cross-page purchase-fact sentence, legal text, approved span or required structural output.
- Spend: Q1 about USD 3.8 + Q2 about USD 1.25, ceiling about USD 5.1, inside N1.

## Q3 website-rewrite.test.ts:237

- The recorded `create` step stays right after the writer sync and prints nothing (capture-website.ts:799-801).
- After the review, a live `create` on the final pages emits exactly the selected units whose bytes differ from the post-writer-sync, pre-plant snapshot, and no untouched unit, comparing `work.items` ids (A's K9: one edited page gives exactly that unit).
