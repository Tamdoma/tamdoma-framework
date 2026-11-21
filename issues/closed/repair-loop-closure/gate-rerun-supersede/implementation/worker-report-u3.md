# Worker report — U3 gate-rerun-supersede

Commit: 5fb7a233f1d886593e2e72600243913d81d3fbc8

Changed files and reasons: .claude/skills/_shared/scripts/batch-lane.ts — in repair, copy the validated envelope to <gate handoff id>.<basename(rAbs)> in the bound receipt dir right after GATE_RECEIPT_UNBOUND passes, and point emitted handoff manifestRel at the frozen copy in both fitFields and emitHandoffs; added basename to the node:path import. batchesAbs unchanged (<source>.batches.yaml); source envelope untouched.

Tests run:
- akrogon run-check --name u3-pre -- bun test (3 files): 96 pass / 3 fail, expected reds (check u3-pre: 1 .../check-u3-pre-1795205937924-3382466.log)
- akrogon run-check --name u3-tests -- bun test (3 files): 99 pass / 0 fail (check u3-tests: 0 .../check-u3-tests-1795205953481-3386645.log)
- akrogon run-check --name u3-typecheck -- bun run hooks:typecheck: clean (check u3-typecheck: 0 .../check-u3-typecheck-1795205963478-3391022.log)

Known limitations: none known.

Unverified criteria: none.
