# Rebuttal B: review-loop merged notes

Five points. None on the admission key, route and inputs, the close fix, the repair direction or the build call. Paths are under `.claude/`. Facts marked (agent) came from my lookup agent and I did not re-read them. Nothing was run.

## D1. Timing: I withdraw "after every repair round". C's trigger is right, but its halt is placed too late

- My timing pays one scoped review per repair round. The merged note says #868 took 5 rounds. Rounds one to four would review pages that still had open findings and were rewritten again.
- C's cost as merged, "the judge reads pre-review text and must judge again", comes from where the halt sits, not from the trigger.
- In `skills/write-satellite-content/scripts/verify-network.ts` the script-found findings are complete once `networkTextFindings(buckets, ...)` returns. The copy verdict is demanded only after that, by `if (copyVerdict === null && buckets.size === 0)`.
- A review-due halt placed right after `networkTextFindings`, when `buckets.size === 0` and a page is due, runs before `loadCopyCycle` and before both verdict checks. Then no judge reads a due page, on the first judgment or on a recheck after a copy repair round.
- The merged claim that the halt "leaves `copy-judgment-state.json` unchanged" is true only at that position. `loadCopyCycle` writes the file when it is absent (agent).
- With this trigger the orchestrator cannot skip the halted gate run, because only the gate knows the script findings are clear. That is one short gate dispatch per review. Its failed record is superseded by the next clean gate record of the same skill (`workflow/scripts/advance-phase.ts` `recordSuperseded`).
- Evidence: better-than-training, repo code read by me, 2026-11-24. `verify-network.ts` (the block from `collectCopyEvidence` to the `COPY_VERDICT_STALE` check). The 5 rounds are from the merged note and I did not check them.
- Consequence if my timing is built: up to five paid reviews where one or two do the work.
- Consequence if C's is built after the verdict checks: a paid judgment on text the review then changes, and a second judgment.
- Correction: review when the script findings are clear and a page is due. The halt sits after `networkTextFindings` and before `loadCopyCycle`.

## D2. New bound: `review_rounds` has three defects as written

- The copy cycle schema lists its fields under `required` (`validateCopyCycle`). A new required field makes the state file of every walk already in `content-verify` fail validation. That halts `COPY_STATE_INVALID`, and the only recovery is to discard the state with its accepts (agent).
- The merged note says the halt leaves the state file unchanged, and also that the counter lives in that file and does not count repeat gate runs before a seal. A counter needs a write on some run. No counting event is named.
- A bound halt needs an exit. `VERIFY_COPY_BOUND` exits through operator decisions. After `VERIFY_COPY_REVIEW_BOUND` the pages are still due and the gate still refuses. The operator can only re-enter at `content-review`, the route all three slots rejected.
- The existing staging bound already holds the oscillation a second editor adds. `skills/_shared/scripts/gate-repairs.ts` `siblingRuns` skips a run directory with no `repairs.json`, and a halted gate run removes its own. So a review-due halt does not break the chain, and a review that restores what a repair removed reaches `HALT: INCOMPLETE` at the third staging of the same unit and kind.
- What stays unbounded is a finding that changes kind each round. That is true today with the repair worker alone.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `gate-repairs.ts` (`siblingRuns` comment and `consecutiveStagings`), `verify-network.ts` `validateCopyCycle`.
- Consequence if built as written: walks in flight lose their accepts, and the new halt has no route out except the rejected one.
- Correction: no new bound. The kind-changing loop is older than this chart and goes to a seed. If A keeps the bound, the field is optional with absent read as zero, the counting event is named, and the halt names its exit.

## D3. A's reading of `checkGateRule` is wrong for gate phases. C's extra refusal is needed

- The merged note says `checkGateRule` already scans unfinished and failed records, "the loop over `completed_at === undefined || failure_evidence`".
- In `checkGateRule` the loop is `records.filter((entry) => entry.record.failure_evidence !== undefined)`. `completed_at === undefined` is tested on the latest record only.
- The scan of unfinished records sits in the plain-close block of `decide()`, which runs only when the phase has no gate and no manifest (agent).
- A review session that seals and then dies before its completion is recorded leaves an unfinished record with no `failure_evidence` and no effort entry. Its entries are in the record, the gate passes, and the close passes.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `advance-phase.ts` `checkGateRule`. I did not check whether triage catches an orphaned dispatch.
- Consequence if built on A's reading: text sealed by a review whose effort and log were never checked reaches the build. This is the case review-binding R2 left open.
- Correction: the gate close refuses an unfinished record of the phase's review skill opened in this phase entry.

## D4. Paid run: the live replay recording is required, not one option of two

- `workflow/scripts/check-satellite-live-replay.ts` `checkRepairRound` matches the `content-verify` event sequence verbatim: a failed gate, one session, one script, an accepted gate. Any other sequence fails `repair-round-order`.
- After this change that phase also holds a review-due gate halt and a review session. The checker and the harness must change, and only a new recording shows they agree.
- C's narrow run on two synthetic pages proves less and costs a second launch.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `check-satellite-live-replay.ts` `checkRepairRound`.
- Consequence if only C's run is taken: the next live recording fails its own check after the spend.
- Correction: one paid run, the live replay recording through `akrogon run-check`, with `checkRepairRound` updated in the same leaf.

## D5. Approve and reject: I withdraw the call, and review-binding R4 must change with it

- A's check answers my own question: page files are build inputs, so a page changed after the build already stops approve.
- `forks/review-binding.md` Taken R4 says "Verify, build, approve, reject and the due-list printer import it".
- Evidence: the merged note (A's read of `build-record.ts`), and the review-binding lock text, 2026-11-24.
- Consequence if this fork drops the call and R4 stays: two locks name different readers, and a leaf builds the call from R4.
- Correction: no approve or reject call, and R4's reader list is corrected in the same pass.
