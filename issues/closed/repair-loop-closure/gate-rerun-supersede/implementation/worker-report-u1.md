# Worker report — U1 gate-rerun-supersede

Commit: c9a8543797

Changed files and reasons: .claude/workflow/scripts/advance-phase.ts — extracted boundGateRepairs from checkGateRule verbatim (D2), added repairAcceptedByGateRerun and its call in recordSuperseded after liveHit (D1+D5), turned isRepairRecord into a type predicate so the envelope is provably non-null after the guard. One sketch deviation: the live-candidate scan is not .some(...); the committed tests require every non-repair live record opened after the failed record closed to be a qualifying rerun (the "different producer" and "null parsed handoff" refusal cases admit a clean g2 while still expecting refused), so the post-close window must qualify wholesale. Attempt-record candidates keep the sketch's .some scan. All other semantics match the sketch: frozen-basename prefix rule, null-handoff fail-closed, origin via envelope.gate_handoff_id, same skill/scope/route, candidateClear, repairs: [].

Tests run:
- akrogon run-check --name u1-pre -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/failure-path-close.test.ts: 20 pass / 4 fail (expected reds; hard-break case failed on message text, not status) — check u1-pre: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-loop-closure/gate-rerun-supersede/implementation/check-u1-pre-1795206020692-3405220.log
- akrogon run-check --name u1-tests -- same command post-change: 24 pass / 0 fail — check u1-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-loop-closure/gate-rerun-supersede/implementation/check-u1-tests-1795206814942-3877016.log
- akrogon run-check --name u1-typecheck -- bun run hooks:typecheck: clean — check u1-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-loop-closure/gate-rerun-supersede/implementation/check-u1-typecheck-1795206824333-3878095.log
- Regression: all 18 test files importing advance-phase/recordSuperseded/isRepairRecord — 435 pass / 0 fail; U2/U3 test files (close-attempt-records, gate-repairs-adapter, satellite-trial-ledger, batch-scripts) — 113 pass / 0 fail.

Known limitations: the un-isolated full hooks suite has ~286 failures on this base unrelated to this change (advance-phase-adjacent files are all green). Repair records opened after the failed record closed are excluded from the post-close window so multi-batch repair rounds do not self-poison; no test covers that case directly.

Unverified criteria: none.
