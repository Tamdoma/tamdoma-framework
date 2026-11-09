# withdrawn-link-check: rebuttal B

The coverage sentence applies “a healthy non-withdrawn replacement” too broadly. A `dilutor_choice_stale` repair exists precisely because no current valid choice is available. It needs a nonempty, usable, withdrawal-free candidate list and the correct source group, not an already selected replacement. Require a healthy selected replacement for `dilutor_swap_pending`. Otherwise the new check blocks the choice judgment that is supposed to establish that replacement.

Evidence: tier `better-than-training`, inspected 2026-11-08: `verify-network.ts` `updateFindings` emits `dilutor_choice_stale` when `resolveDilutorEntry` returns `choice === null`. Only its later branch has a selected URL. `dilutor-choice.md` instructs that unit to choose one candidate or null against the supplied source bodies.

B R6 also needs an explicit removal mechanism: do not emit an impossible choice/swap repair for an empty or tainted candidate list or a selected withdrawn replacement. Merely classifying its body hit as uncovered is insufficient. The existing update code can still emit that repair bucket, and the proposed late halt waits for no buckets. The unusable bucket would repeatedly send work to the writer and prevent the named opener halt from running. Suppress only those non-actionable update repairs, retain unrelated actionable findings, and carry the blocked withdrawal row to the late halt.

Evidence: tier `better-than-training`, inspected 2026-11-08: `updateFindings` currently emits stale-choice findings without testing candidate availability against withdrawals. `isValidChoiceFile` also does not know the network withdrawal set. The overlap-style halt requires `buckets.size === 0`, so blocked work must not remain classified as an ordinary repair.

I accept both open-question dispositions: metadata-only withdrawal residue and live served-site auditing stay outside this body-output fork. No other disagreement.
