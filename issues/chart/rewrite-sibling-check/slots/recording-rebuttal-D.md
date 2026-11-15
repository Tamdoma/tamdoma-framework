# recording rebuttal, slot D (2026-11-14)

Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude`. `FX` = `hooks/tests/fixtures/client-voice-spine`. Read today, nothing run.

## Q1

No disagreement on the pick. Two corrections.

- Attribution: the merged line credits "(C,D)" for building the review handoff through `reviewHandoff`. I did not write that. I agree with it: `capture-website.ts` already imports it and uses it for the ecommerce review (`FX/scripts/capture-website.ts:96`, `:903`), so the rewrite case adds no new handoff builder.
- C's added point (the new frontmatter input is skill-wide, so landing, pitch and satellite review recordings need a stated reason): the reason can be evidence, not argument. The input description string "Voice-of-customer research, read when the file exists" (`skills/write-review-copy/SKILL.md:38`) does not occur in the recorded review child transcript `FX/review/website/01-review/transcript-child.jsonl` (grep, 0 matches). That indicates frontmatter input descriptions are not sent to the reviewer. Limit: one transcript, one string. The leaf should repeat the grep with the new `unit_ids` description on the re-recorded website review and state the result for the other three lanes.

Run limit: the two forms give the same ceiling of 2. None.

## Q2

I hold O2a, with one condition and one concession.

- Condition: O2a rests on the lane sentence being cross-page only. A's evidence (the ecommerce `good` review removed a list repeating the page's own sale quantity inside the page) is a within-page repeat. If the sentence exempts within-page repeats of a known purchase fact, that recorded edit contradicts the new rule and `good` must be re-recorded. If the sentence is cross-page only, the edit stays correct and `good` passes my free check. So the sibling-owner wording fix has to land before the recording list is final.
- Against O2b (C, add `equivalent-fact`): its criterion is that a reworded known fact is left untouched (`hooks/tests/capture-purchase-facts.test.ts:274`, as cited in the merged notes). That behavior comes from the lane's step 7, "a passage that states it in equivalent words passes untouched" (`skills/write-review-copy/subroutines/lanes/website.md:26`), which the leaf does not edit. The new sentence only adds a second reason to leave the passage alone. No changed input pushes toward an edit there.
- Concession: if the free check fails for any kept ecommerce case, `equivalent-fact` is the right first addition inside the ceiling, for C's reason.
- Against O2c (B, all six): B's own note says it does not fit N1. A seeded-stage path to make it fit is new driver machinery for recordings whose criteria the sentence does not touch.
- Against O2d (A, none): `review/website` asserts the `repeated_passage` plant (`FX/review-plants.ts:114-120`), and `FX/review/website/log.md:19` shows the planted line is record-sourced. The repeat rule is the changed input and the asserted property at once.

## Q3

I hold "recorded step before the review, expected set from a snapshot diff" against C.

- Moving the recorded `create` step after the review removes the only recorded proof that a rewrite alone leaves nothing for `create`. That is what the step was written for: the driver fails the capture if it prints anything (`FX/scripts/capture-website.ts:799-801`).
- Deriving the expected set from outcome-store hashes against the final pages repeats the computation `create` itself runs: `revisionsMatch` compares recorded `artifact_revision` hashes with file bytes (`skills/_shared/scripts/unit-outcomes.ts:633-637`), and `unfinishedUnits` returns the mismatches (`:714-731`). The test would compare the code with a copy of itself. A snapshot diff is independent of the outcome store.
- A's K9 observation supports the snapshot form: one edited page gives exactly that unit.

## Where slots differ

- Sibling-owner wording: still open, and Q2 depends on it (above).
