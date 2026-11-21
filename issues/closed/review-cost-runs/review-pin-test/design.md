# Design: review-pin-test

## Binding decisions, verbatim

Copied from the chart `issues/chart/review-copy-cost/`. A's picks are A's under the operator's full-autopilot grant (operator door message 2026-11-19), never operator words. #729 has no operator decision section.

### Reviewer pin (forks/review-pin.md, Taken)

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: keep claude-opus-5-5 medium now. A separate paid leaf runs the Q2-2a planted-error test on the new review process across all four lanes, with claude-sonnet-5-5 high added to the candidates, and pins the cheapest model that catches the planted defects without damaging clean or approved text, recording actual tokens and wall time. The packet is discarded. A's reading of Q2-2a: the planted repeat is a within-page repeat, since cross-page repeats are no longer the review's defect (repeat-decider). Reason: the operator's own pin rule; the consumer run reviewed pre-cleaned pages on one lane. Signpost that decided it: 4a (re-record under a grant only when input changes; the test is that grant's run).
- Rejected: move now (overrides Q2-2a with a log the operator called never sufficient on its own); keep Opus with no test (leaves the operator's measured saving untested).

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- When the test picks a pin other than claude-opus-5-5 medium, the oracle row moves to basis `paired_check` with the leaf's pin record file (contracts-verify.ts:675-681); the frozen operator-2026-10-07 list (:496) is not edited, so `unknown-operator-basis` (:670-674) cannot fire (B note). When Opus medium stays, the row keeps its basis and the record states the result.

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): a pin move re-records nothing: under recorded-pin-tests each recording is checked at its own recorded pin, and the recorded-output rule re-records only when model-facing input changes. The review recordings, website/rewrite, local/recording s6-review and verify/website stay at their recorded pin (answers C's leaf-review point 3 by removal). The grant covers pin-test invocations only.

Correction 2026-11-19 (A's, after the focused check slots/leaf-final-check-{B,C}.md): the previous correction is withdrawn (C: standing-design's recorded-output rule names the model pin as a model-facing input). When the pin moves, every recording holding a write-review-copy session is re-recorded at the new pin, with each consumer of its output, under this leaf's grant: review/{website,landing,pitch,satellite} (capture-review.ts --case record), verify/website (capture-verify.ts, consumes review/website/after :120), the website/rewrite chain (capture-website.ts, whole chain) and local/recording (capture-local.ts, s6-review); the plan lists any other. When the pin stays, nothing is re-recorded.

Correction 2026-11-20 (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/capture-local-wipe/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (local re-record order)`)): local/recording leaves this leaf's re-record set, so the local recording is captured once, after this leaf merges, by local-recording-tie-rerecord. The withdrawn-correction rule above still holds for every other recording.

Correction 2026-11-20 (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/review-copy-cost/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (pin revert, B2)`)): the pin stays claude-opus-5-5 medium (F2: Sonnet medium missed a planted brief miss that Opus medium caught; the chosen pin must also pass the existing spine checks). With the pin unchanged no re-record runs, grants[1] and the record side stay unspent, and the criterion-3 walk holds no exemption: local/recording's S6 ran at claude-opus-5-5 medium.

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: repeat-decider, pin-tests, review-process, writer-outcomes, agent-launches, ledger-order, split (other leaves).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the pin is a model choice under the operator's Q2-2a rule, read from the record by the reviewing seat; the record gets function checks only; the planted packet is discarded and never becomes a repo test (Q2-2a). A's reading of Q2-2a: the planted repeat is within-page, since cross-page repeats are no longer the review's defect.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` (`PIN_TESTS` gains claude-sonnet-5-5 high, :114-118), `.claude/skills/write-review-copy/SKILL.md` frontmatter, a pin record file the `paired_check` basis names, `.claude/workflow/scripts/contracts-verify.ts` (`EFFORT_ORACLE` write-review-copy row only), and the re-record set below when the pin moves.

Re-record set when the pin moves: review/{website,landing,pitch,satellite} (`capture-review.ts --case record`), verify/website (`capture-verify.ts`, consumes review/website/after :120, after review/website), website/rewrite (`capture-website.ts`, whole chain); the plan lists any other. local/recording is not in the set: local-recording-tie-rerecord, blocked by this leaf, records it once on the final website lane and final pin under its grant N4. This leaf launches no `capture-local.ts`.

Exclusions: the frozen operator-2026-10-07 list (contracts-verify.ts:496) is not edited; `unknown-operator-basis` (:670-674) stays as it is.

