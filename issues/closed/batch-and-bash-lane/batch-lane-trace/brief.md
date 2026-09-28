# Brief: batch-lane-trace

## What
A checked-in trace script runs the write-content batch lane end to end in a disposable fixture consumer at one committed HEAD: prep, five pooled slot workers running at once, finalize, a clean gate baseline, one deterministic fault applied to one generated unit, a failing gate that names only that unit, a one-unit repair through the repairs file, and a passing gate rerun. A checker validates the receipt. The trace is run once in this leaf and its receipt is kept as evidence.

## Why
No same-HEAD blueprint run of the lane exists. The last five-slot live run was at an earlier commit (the closed batch-slot-pool slot-pool-dispatch review). The chart's destination is proven only by a real run, and satellite-network-simplify content production waits on this proof.

## Done-criteria
1. `.claude/workflow/scripts/run-batch-lane-trace.ts` refuses a dirty working tree, creates a disposable consumer from the committed HEAD, and seeds a write-content workspace with enough units for five batches.
2. (B) It runs real prep, writers and finalize, then the real content gate on the clean output. It then applies one documented deterministic mutation to one generated unit that the gate detects (for example removing a required section), records the mutation and before/after hashes, and runs the real gate again. No forced verdict and no mocked gate.
3. It drives every session through `claude -p` on the subscription, using the launcher helper extracted in criterion 6.
4. (B) The receipt binds every record to captured session, tool-use and agent identities, child transcripts, handoffs, logs and gate artifacts, and records the consumer's source revision. Slot overlap is derived from dispatch and terminal events, not claimed.
5. `.claude/workflow/scripts/check-batch-lane-trace.ts` exits 0 only when: the source revision equals the recorded HEAD, all five slots overlapped, every unit was covered exactly once in the initial round, the failing gate named only the mutated unit, the repair handoff held only that unit, the rerun accepted, and every worker ran at the pinned tier per its transcript.
6. (B) The session launch and model/effort capture in `.claude/workflow/scripts/run-slot-scratch.ts` move into one shared helper used by both scripts. `run-slot-scratch.ts` and `check-slot-scratch-run.ts` keep their current CLI and behavior, and their tests pass. The module path and exports in design.md "Session trace module" exist, and the batch-lane-trace receipt is `TraceReceipt<E>` with its slot-overlap events in `extension`.
7. (B) Checker negative fixtures each exit non-zero: an unrelated transcript, a wrong model or effort, non-overlapping slots, a duplicate or missing unit, a repair naming a second unit, stale gate evidence, a gate that passed after mutation, and an artifact changed after capture.
8. The trace has run once at the leaf's final HEAD. The receipt path and checker output are recorded in the implementation report.
9. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
- A logged-in Claude Code subscription on the machine running the trace. No API key and no env value.
