# Final-shape check B: review-loop (round of 2026-11-24)

Four problems. L7 [corr] says what it must and I found no conflict. Paths are under `.claude/`. Nothing was run.

## P1. L3 [corr B D1, C 2]: the halt cannot sit both "right after `networkTextFindings`" and "before `collectCopyEvidence`"

- In `skills/write-satellite-content/scripts/verify-network.ts` the order is `collectCopyEvidence`, the `atomicWrite` of `00-network/copy-evidence.json`, `networkTextFindings`, then `loadCopyCycle`.
- A halt right after `networkTextFindings` therefore runs after the evidence file is rewritten.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `verify-network.ts` (the block guarded by `sites.length > 0`).
- Consequence if built as written: the implementer must either reorder two calls the correction does not ask to move, or miss the stated position.
- Correction: L3 reads "after `networkTextFindings` and before `loadCopyCycle`". The evidence file is already rewritten at that point. That is harmless, because the judgment step opens only from the verdict checks further down.

## P2. L3: "no judge reads a due page" is false when script findings and an old verdict coexist

- The stale check has no `buckets.size` condition: `if (copyVerdict !== null && copyVerdict.bound_evidence_sha256 !== evidenceDocJson.evidence_sha256)` throws `COPY_VERDICT_STALE`. Only the missing-verdict check is limited to `buckets.size === 0`.
- A round that fits: the judge's findings routed repairs, the repairs rewrote pages, and the next gate run has a script finding. `buckets.size` is above zero, so L3 does not halt. The verdict on disk is stale, so the gate halts `COPY_VERDICT_STALE`, which opens the judgment step on pages that are due.
- After the later review edits those pages, the verdict is stale again and the judge runs once more.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `verify-network.ts` (the two verdict checks). `subroutines/phases/verify.md` Collect says these exits open the judgment step (agent).
- Consequence if built as written: one paid judgment on text the review then changes, in every round of that shape, while L3 says none happens.
- Correction: L3 limits its claim to runs with no script findings and names this round as a known cost. Removing it would mean a script-finding run emits its repairs without the stale halt, which changes the copy cycle and is not part of this correction.

## P3. L9 paid [corr B D4]: the harness throws on the review-due halt before the checker is reached

- `workflow/scripts/run-satellite-live-replay.ts` `runGatePhase` throws when the gate script exits non-zero, and again when no `repairs.json` exists. A review-due halt exits 1 and removes its `repairs.json`.
- `workflow/scripts/check-satellite-live-replay.ts` `checkGates` destructures exactly three receipt gates, and each must have a repairs file with a matching hash. A halted gate has no such file.
- The harness has no step that dispatches a review under `content-verify`.
- L9 names only `checkRepairRound`.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `runGatePhase` (the two `throw` branches), the repair-round block that builds `failedGate` and `acceptedGate`, `checkGates`.
- Consequence if built as written: the recording stops at the halted gate, after the paid content sessions before it have run.
- Correction: L9 names three harness changes with the checker update. `runGatePhase` gets an expected review-due halt that records the failed event and no receipt gate. The repair round gets a review dispatch between the halted gate and the accepted one. `checkGates` keeps three receipt gates.

## P4. L4 [corr B D3, C 1]: the unfinished-review refusal names no exit

- The existing unfinished refusal for the latest record prints `runningWorker`, `recordPositionHint` and `recordReplayHint`. L4 says only "refuses".
- A review session that died will never finish on its own.
- Evidence: better-than-training, repo code read by me, 2026-11-24. `workflow/scripts/advance-phase.ts` `checkGateRule` (the latest-record branch). I did not check that the replay hint completes a record whose session is gone.
- Consequence if built as written: a dead review blocks the `content-verify` close with no printed way forward.
- Correction: L4's refusal prints the same hints as the latest-record branch, and the close test for an unfinished review asserts the hint is present.
