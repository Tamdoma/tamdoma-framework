# Design: photo-sides

## Binding decisions, verbatim

From issues/chart/satellite-visual-misses/forks/visual-misses.md `## Taken` (A's, not operator words):

> - **3a photo sides (#1017).** Where photos are planned, a subject showing bare hands or feet asks for both, toes or fingers toward the camera, big toes inside. The photo rule, version 1.4.0, names a wrong-side body part; before a pass the judge looks at the whole image to count each person's limbs and find each hand's and foot's side from the limb it joins, then crops and counts digits; the review's `shows` line says what it found. No script reads that line's words, and only a visibly wrong side fails. Cost: placed photos are judged again once. Rejected 3b, only the rule word: the three legs broke a rule that was there.
>
> Dissent: B would also remove "from the shoulders down" from photo-generate.ts; left out, since nothing shows that prompt made the bad photos.

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Excluded here: 1a and 2a (header room, menu place) belong to header-in-view.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Here: judging a photo is the reviewer's choice, so it gets no new test, no expected answer and no paid call; what stays unproven is how often the new words catch a wrong side.

## Leaf architecture

- `PHOTO_RELEVANCE_RULE_TEXT` and `PHOTO_RELEVANCE_RULE_VERSION` in `.claude/skills/_shared/libraries/satellite-review-records.ts`, and their word-for-word copies in `dev-render-satellite/subroutines/phases/photo-gate.md` and `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (with the version strings in its example JSON). The last bump is a0b43833fb. Also moving: in `test-audit-satellite-network/test/photo-carry.test.ts`, the `rule_version` in `verdict()` and the expiry case, where 1.3.0 replaces 1.2.0 (that kept case proves criterion 4); and `rule_version` in `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/08-review/prior-review.json`. (B,C)
- The crop paragraph below each copy says the same order: whole image first, then crops.
- `photo-gate.md` step 3 (the generation plan) gets the framing sentence.
- The `shows` sentence goes in `rendered-satellite-review.md`, where the verdict's fields are described; its example JSON shows one such line. (B)
- The recorded reviewer runs under `fixtures/unit-outcome/rendered-review/*/recording/` stay at 1.3.0: the test that tied them to the live instructions is gone (4efcf7fd1c), and the test that reads them uses only its own copies. No paid run.
- Criterion 4 needs no product code: the rule's version and text are already in the key a carried verdict must match.
- Excluded: `photo-generate.ts` and its prompt text; the photo carry; any check on what `shows` says; photos already live.
