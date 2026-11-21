# Re-record order: local/recording between review-pin-test and local-recording-tie-rerecord

## Question

Does taking local/recording out of review-pin-test's re-record set break a criterion, and what is the cheaper correct shape?

## Findings

- review-pin-test criterion 3 (brief.md) and its plan's criterion-3 boundary walk every `NN-*/session.json` under client-voice-spine dispatching write-review-copy and run `checkChildTier` against the live pin (plan.md, `## Criteria → observation`, criterion 3). Its plan already showed a recording left at the old pin turns the walk red (`pin-test-red-basis`).
- So, when the pin moves, local/recording's S6 stays at the old pin until local-recording-tie-rerecord lands, and review-pin-test cannot pass criterion 3 or merge. When the pin stays, the walk passes either way.

## Taken

A's pick under the relayed delegation ("take the cheaper correct shape"): keep the operator's order and one paid local capture. review-pin-test's walk skips `local/recording` by one named exemption naming local-recording-tie-rerecord. local-recording-tie-rerecord gains criterion 4 (its S6 at the live pin, the exemption removed, the walk passes) and owns removing it. Rejected: review-pin-test re-recording local and the tie leaf reusing that capture (wider than the decision, and both leaves would still write local/recording); an exemption by pin comparison or date (a rule that can drift); merging review-pin-test red.
