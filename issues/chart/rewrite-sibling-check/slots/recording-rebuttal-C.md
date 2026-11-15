# Rebuttal: recording (slot C)

## Q1

One disagreement: the B,D run limit ("one more only for a failure outside the leaf's code") cannot be enforced as stated. At failure time nobody can cleanly classify a driver or session failure as outside the leaf's code, since the leaf edits the driver itself (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:792`). Keep a plain cap: at most 2 invocations counting every one that reaches a model session, second failure stops regardless of cause.

## Q2

- Disagree with re-recording `equivalent-fact` unconditionally (my O2b) and with D's free-check pass rule as worded. Recorded repeat removals routinely keep one copy on the same page: the good review removed a Features list while the purchase fact stays in hero, description, specs and CTA (`.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/review/log.md:17`), and the equivalent-fact review removed third repeats while the hero and spec table keep the fact (`.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/review/log.md:20`). So "none removed a required passage" fails every case as written. The workable check is: every required fact removed as an extra copy is still stated at least once on that page in `after/` (the verdict already checks fact presence per page, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:844`). Re-record an ecommerce variant only when that check fails for it, inside D's ceiling.
- The same rows show the precedence exception must be scoped to one kept occurrence per page (cross-page repetition), not to any statement of a required fact. The `review/website` parking plant is a word-for-word repeat inside one page (`.claude/hooks/tests/fixtures/client-voice-spine/review/website/log.md:19`) and must still be removed for `at_most_once` to pass (`.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts:119`). Without that scoping in the sibling-owner wording, no Q2 option is sound: the re-recorded website review may keep the plant.

## Q3

No disagreement with the B,D split-by-checkpoint pick. One wording defect: the snapshot must be post-writer-sync and pre-plant, in that order. The writer artifact hash is recorded from the writer's own bytes at dispatch evaluation (`.claude/skills/_shared/scripts/unit-outcomes.ts:521`), and the plant is inserted after the sync, so if the snapshot were taken after the plant, a review that removes the plant and restores the writer bytes would differ from the snapshot while a real create emits nothing for that unit. The merged Q1 line ("snapshot pages before the plant") has it right; the Q3 line ("post-writer-sync snapshot") alone leaves the order guessable.
