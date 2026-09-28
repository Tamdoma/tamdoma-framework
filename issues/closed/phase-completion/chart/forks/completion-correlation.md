# Completion correlation

## Question

### Q24 · Should a completion advance the phase named in its own dispatch, and only after that phase's declared units are all terminal, instead of advancing the current state snapshot?

### Carries
- issues/chart/skill-fork-lifecycle/forks/completion-contract.md:25 and batch-concurrency.md:70.
- invoke-contract.md:130: parallelizable phases emit parallel-worker-done and the orchestrator advances after aggregate completion.
- Operator 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."

## Findings
- (B) Aggregate owner: a phase advances when all its units are terminal, whatever the batching topology (satellite-network-simplify/slots/map-rebuttal-B.md D2).
- (A) The completion acts on the phase it was dispatched for, never the current snapshot. With per-item dispatch this is the same aggregate rule.
- (F, rejected by A and B) One dispatch per phase makes #48 obsolete. Stale completions and simultaneous sessions still break it (posttool-core.ts:385-392).
- Replay cases to carry: stale stop, partial output, retry of one unit, two concurrent sessions (lane-merged.md L3).
- Round 1 (A, B, F, B rebuttal D1-D6): slots/round1-merged.md.

## Taken
Operator 2026-09-26: "24a". A completion advances only its own dispatched phase, checked before any side effect, and only when that phase is current and was entered before the dispatch opened (`phase_entered_at` against `opened_at`). Per-item phases declare `parallelizable` and close through one `advance-phase --from <phase>` command that checks the manifest's units. Execution phases close on generation, gate phases on their verdict, checkpoints on operator approval. The orchestrator stops hand-editing the counter.
Reason: removes the stale, duplicate, out-of-order and restart classes with no new identity fields (A, F, B rebuttal D1-D3). Foreclosed: run and attempt ids on every dispatch record (24b), and the CAS-only patch.
