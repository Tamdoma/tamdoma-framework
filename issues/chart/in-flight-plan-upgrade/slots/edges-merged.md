# Merged notes, fork edges

Sources: slots/edges-A.md, slots/edges-B.md. Tags name the slot that wrote the line. A and B picked 1a and 2a independently. B corrected two facts A had wrong, and A accepts both.

## Corrections to the fork's background and to A's notes (B, measured)

- A plan run with no cycle history does not drift-check anything today. In that mode the draw preview never reads the snapshot and `planSites` never calls the drift check. It regenerates every configured site's plan, deployed or not. B's free probe: a published snapshot with a corrupted pointer did not stop a no-cycle plan run (B). A's line "drift-checks the deployed site and replans the sibling" was wrong (A).
- The tests A named for the drift check both open a cycle first. No inspected test protects a deployed network on a no-cycle run (B).
- A retry after a kill is not always byte-identical to an uninterrupted run (B, measured, see Q2).

## Q1. Where the refusal sits

Recommended: 1a (A,B), reworded.

Today's three routes (B):
- Last cycle has open sites: an update run over those sites only. Snapshot-covered sites keep recorded persona and titles and are drift-checked.
- Cycle history exists and the last cycle is all closed: no site is processed. The run reads common inputs and appends a completed phase entry.
- No cycle history: every configured site gets a fresh plan. Deploy evidence is not consulted.

Reworded 1a (A, from B's correction): the fresh full plan is allowed only for a network that is not live. "Live" is one test in the shared calculation: any deployed site by `deployedSiteIds`, or any pending deploy record. A live network never takes the fresh path. With cycle history it takes today's update path unchanged. With no cycle history it is refused before any write.

Agreed:
- The test also gates the dropping of early records, so a live network's update history is never erased (A,B).
- An open repair cycle on a never-deployed sibling inside a live network stays an update run, untouched. The leaf needs a mixed-network test arm so the new test cannot clear that history (A,B).
- The refusal sits before any mutation: before early records are dropped, before persona temp files, before the failure handler that appends a phase entry. The proof compares the whole tree and the ledger bytes (B).
- Evidence reads propagate errors. A completed deploy entry in the ledger already establishes "live" without reading the snapshot. A present pending record is enough to refuse. No new schema validation of snapshots or pending records (B).
- A leftover pending record is resolved by the existing deploy reconciliation on the next network deploy run. The refusal names that step. The record is never deleted by age or by hand as part of replan (A,B).
- Rejected: 1b blanket halt, because it breaks the pinned test "a drifted ledger whose last cycle is closed writes only its phase entry" and blocks more than the operator decided (A,B). 1c no halt, because it keeps the sibling replan and the unprotected no-cycle write path (A,B).

Where A and B differ: a live network with no cycle history.
- B: let that run complete with no targets and write nothing new to site files. A halt there changes what blocks and needs the operator (B).
- A: refuse it. The operator's scope answer says the route refuses the whole network and leaves every byte unchanged. A no-target completion appends a phase entry, reports success for a run that did nothing, and lets the walk move on to paid steps. Today that same invocation rewrites a live plan with no check, which is the outcome the operator ruled out. Outcome prevented: a live network's plan is regenerated. Valid variation accepted: a never-deployed network, and every run on a live network that has cycle history (A).

Cost: one network test over existing evidence, one named refusal, the proofs above.

Pitfalls and what removes each:
- Refusal leaves a failed phase entry or temp files: placement before the logging handler, whole-tree and ledger byte proof (B).
- A leftover pending record looks permanent: the refusal names the existing reconciliation (A,B).
- A deploy starts after the evidence is read: no whole-run lock exists between plan and deploy. The preview is not a lock. This is a stated limit. A new mutual-exclusion stop would be the operator's decision (B). A: the supported walk runs one phase at a time and deploy comes after the human gate, so the case needs a second session working against the walk.

## Q2. An interrupted replan

Recommended: 2a (A,B), with its promise corrected.

Measured (B, free kill probe on a prepared temp copy of the fixture, SIGKILL injected at each boundary, same clock value, temp deleted):
- Kill before or after the early-record drop: retry equals the uninterrupted run.
- Kill after each final rename: equal, except one boundary.
- Kill between a site's link-plan rename and its dilutors rename: the retry keeps the old time stamp in the dilutors file, because the pair is compared with stamps masked and kept when equal. Meaning equal, bytes different.
- Kill after the completed phase entry: plan files equal, the ledger gets a second entry.
- Kill inside a ledger write: the lock directory `ledger.json.lock` stays, and the next run fails `LEDGER_LOCK_TIMEOUT`. The lock has no stale-owner recovery. This affects every ledger writer, not only replan.

Corrected 2a:
- Recovery is running the replan again. It is judged by the plan's meaning, with time stamps masked the way the existing pair comparison masks them. Exact bytes are not promised (B). A's "equal bytes" proof is withdrawn (A).
- The recovery text names the one exception: a lock left by a killed writer is removed by the operator after confirming no writer is active, then the replan is run again (B).
- Order: the full proposed result is calculated read-only first. The early-record drop is committed before any code re-reads ideas from the ledger (B). A's "drop in the same write as the phase entry, after the renames" is withdrawn, because code between would re-read the old ideas (A).
- Recover the interrupted plan first, then continue the walk. That is an instruction. Nothing mechanically stops a build started from half-written plan files, and build freshness does not catch an incomplete plan. It catches a plan changed after a build (B).

Agreed:
- Rejected: 2b all or nothing, a journal and switch states for a state a rerun repairs, and it does not fix the stale lock (A,B). 2c a run marker, new state with its own stale case. Its extra block is beyond the operator's decision (A,B).
- Existing approval and deploy freshness refuse a build made before the plan changed. No second stale-plan checker (A,B).

Cost: free interruption proofs and the recovery text. No new file, check or state.

Recorded only, not this chart (A): the ledger lock has no recovery from a killed writer. It is a general ledger weakness found here. This chart can hand off without fixing it, and the session takes no new work.

## Questions the fork does not ask

- Is hand removal of a dead writer's lock accepted as part of recovery (B)? A: yes for this chart, as today's only way, stated in the recovery text.
