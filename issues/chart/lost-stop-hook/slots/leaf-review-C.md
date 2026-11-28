# Leaf review: close-lost-stop (Slot C)

Two concrete issues to fix before planning:

1. **Contradiction with `Taken` (`slots/leaves/close-lost-stop/design.md:37` vs `:11` and `brief.md:8`):** `Taken` (`design.md:11`) and `brief.md:8` explicitly delete the unreachable refusals in `rejudgeLatestWorkerStop` (`recheck-completion.ts:312, :314-316`), yet `design.md:37` lists *"Open for the plan: whether `rejudgeLatestWorkerStop` keeps any start-after-stop branch once the gate routes those entries to the transcript rule."* Remove that open item so the plan cannot re-open a settled deletion.

2. **Impossible cross-product in Done-criterion 1 (`slots/leaves/close-lost-stop/brief.md:19`):** Criterion 1 states *"This holds for a transcript ending on the worker's handback and for one ending on a never-offered final reply followed by a `hook_cancelled` SubagentStop trailer (the #533 recorded shape), through an unbound record, a claimed record and a deferred taskstop record."* `replayDeferred` is strictly handback-only (`recheck-completion.ts:478-482`, pinned by `phase-advance-replays.test.ts:2513` `trailer-c4b`), so a final-reply transcript cannot close through a deferred record without breaking that standing rule. Scope the final-reply case to unbound and claimed records, and the deferred case to handback transcripts.

Everything else passes: criterion 4 is provable within owned surfaces without sleeps/timeouts (no lock-order inversion between `recordAgentStop` and `refreshLease`), every binding decision in `Taken` has a home or exclusion, no criterion names test files/counts, and all pre-existing parts are covered by `readiness.yaml` or cited findings.
