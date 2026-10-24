# Brief: gate-log-facts

## What

`verify-rendered-review.ts` writes the gate handoff's `outputs.log_path` as a log-facts contract log: frontmatter `skill: test-audit-satellite-network`, `result: DONE`, `coverage: complete`, with the existing JSON stamp line kept as the body. The rendered-review-verify subroutine says the script writes this facts log, so the worker writes no second log. A dispatched gate run whose script exits 0 is then a clean completion, and `advance-phase.ts --from network-review-verify --gate-handoff <handoff>` closes the phase once the envelope has no repairs.

## Why

Today the script writes a JSON-only stamp. The completion hook parses it with the dispatch context, gets `skill: ""` and records `LOG_FACTS_UNRESOLVED` as failure evidence on every gate run, so no run is clean, no failed record is superseded and advance-phase refuses to close the phase (Tamdoma/tamdoma-framework#341).

## Done-criteria

1. After a successful verify run, the written gate log parses through `parseLogFacts` with the dispatch context built by `contextFromHandoff` for the gate handoff and skill `test-audit-satellite-network` as DONE with complete coverage. Before the change the same parse throws the unresolved `skill` fact.
2. The same written log still carries the stamp's `gate_handoff_id` and `repairs` count, and contains no `HALT:` or `status: failed` text.
3. A successful run whose envelope lists repairs still writes `result: DONE`, and `batch-lane.ts repair` against that gate handoff accepts the log and stages repair handoffs.
4. `rendered-review-verify.md` step 6 and the `gate_handoff_path` input description name the facts log the script writes and tell the worker not to write its own.
