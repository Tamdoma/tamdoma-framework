# Reviewer pin

## Question

Q1. Does write-review-copy move from claude-opus-5-5 medium to claude-sonnet-5-5 high now, on the consumer's live run, or only after the operator's planted-error test picks it?

### Carries

- Operator decision 2026-10-07 writer-model Q2-2a (issues/chart/client-voice-writing/forks/writer-model.md, Taken): the pin is the cheapest that catches planted defects without damaging clean or approved text, chosen by one planted-error test; a run's review log is later evidence, never sufficient on its own.
- Signposts 4a, 7a; need N1 (paid launches) pending.

## Findings

Merged notes: slots/map-merged.md Q2; rebuttal B R1.

- Research: operator · writer-model.md Taken Q2-2a, read 2026-11-19 · the operator's own rule picks the pin by a planted-error test · removed "move now" as an A pick.
- Research: practitioner · INTAKE.md table (consumer run): Sonnet high 128 edits, $16, 8 spot-checked record edits backed; caveat: Sonnet reviewed pages Opus had already cleaned, website lane only · evidence for the test's candidate list, not a result.
- Research: better-than-training · capture-review.ts:114-118 `PIN_TESTS` has no Sonnet high row · the pin leaf adds it.
- B moved from b to a (R1). B pitfall: Q2-2a's planted "repeated sibling passage" fails every pin once the review stops removing cross-page repeats; the packet uses a within-page repeat on the website lane, A's reading of Q2-2a, not a change to it. Run all four lanes since the pin is per skill.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: keep claude-opus-5-5 medium now. A separate paid leaf runs the Q2-2a planted-error test on the new review process across all four lanes, with claude-sonnet-5-5 high added to the candidates, and pins the cheapest model that catches the planted defects without damaging clean or approved text, recording actual tokens and wall time. The packet is discarded. A's reading of Q2-2a: the planted repeat is a within-page repeat, since cross-page repeats are no longer the review's defect (repeat-decider). Reason: the operator's own pin rule; the consumer run reviewed pre-cleaned pages on one lane. Signpost that decided it: 4a (re-record under a grant only when input changes; the test is that grant's run).
- Rejected: move now (overrides Q2-2a with a log the operator called never sufficient on its own); keep Opus with no test (leaves the operator's measured saving untested).

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- When the test picks a pin other than claude-opus-5-5 medium, the oracle row moves to basis `paired_check` with the leaf's pin record file (contracts-verify.ts:675-681); the frozen operator-2026-10-07 list (:496) is not edited, so `unknown-operator-basis` (:670-674) cannot fire (B note). When Opus medium stays, the row keeps its basis and the record states the result.

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): a pin move re-records nothing: under recorded-pin-tests each recording is checked at its own recorded pin, and the recorded-output rule re-records only when model-facing input changes. The review recordings, website/rewrite, local/recording s6-review and verify/website stay at their recorded pin (answers C's leaf-review point 3 by removal). The grant covers pin-test invocations only.

Correction 2026-11-19 (A's, after the focused check slots/leaf-final-check-{B,C}.md): the previous correction is withdrawn (C: standing-design's recorded-output rule names the model pin as a model-facing input). When the pin moves, every recording holding a write-review-copy session is re-recorded at the new pin, with each consumer of its output, under this leaf's grant: review/{website,landing,pitch,satellite} (capture-review.ts --case record), verify/website (capture-verify.ts, consumes review/website/after :120), the website/rewrite chain (capture-website.ts, whole chain) and local/recording (capture-local.ts, s6-review); the plan lists any other. When the pin stays, nothing is re-recorded.
