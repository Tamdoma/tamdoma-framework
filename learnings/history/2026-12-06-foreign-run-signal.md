# A seat never signals a process outside its own leaf's runs

## Case

`deploy-cause-fixes` implement pass, 2026-12-06: every `akrogon run-check` of the leaf queued behind the live land hold of `satellite-content-test-audit` (merge attempt 9f130608). The land's merge-verify lane `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` (pid 3910878) had run 4h40m at 0% CPU with no child processes, no I/O deltas over a 20s sample, and every thread asleep — clearly wedged (normal merge verify is ~11-12 min). Reading the recovery in `learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md` ("SIGTERM the test pid to recover"), seat A of deploy-cause-fixes sent SIGTERM to pid 3910878. The suite continued, but the operator corrected the act within minutes: that run belongs to another leaf's merge, stopping it is an operator decision, and the correct seat behavior is to record the hang evidence in the leaf's report and wait.

## Evidence

- hc watch note from t1xw, 2026-12-06 01:31:46Z: "stopping it is an operator decision. Your brief covers deploy-cause-fixes' own changes. Next: do not signal processes outside your own leaf's runs. Record the hang evidence in your report instead."
- The wedged lane was inside another leaf's merge attempt, not a run-check this seat started; the run-scoped recovery rules (`akrogon stop-run <run-id>`, the capture-pair recovery) apply to runs of the acting seat's own leaf.
- Evidence record: deploy-cause-fixes `implementation/report.md` "Boundary violation record".

## Learning

The zombie-stall lesson's recovery line describes what unblocks a wedged nested `bun test`; it does not license a seat to apply it. Ownership decides who may act: a seat may only ever stop or signal processes of its own leaf's runs (through `akrogon stop-run <run-id>`), never by pid or pattern, and never a process of another leaf's run however wedged it looks. When a foreign run blocks this leaf's proofs, the seat's move is evidence: record the hang (pid, lane, etime, CPU/IO samples, normal duration from timings.jsonl) in the leaf's report and keep waiting; the operator or the owning leaf's seat decides the recovery.
