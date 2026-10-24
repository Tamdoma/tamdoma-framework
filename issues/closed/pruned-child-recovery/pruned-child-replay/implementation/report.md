# Implementation Report — pruned-child-replay

## What landed

The shared stop re-judge `rejudgeLatestWorkerStop` in `recheck-completion.ts` replaced `ledgerRefusal` on all three replay routes (deferred, fork-completion, suspended). For a launched child whose `agent_lifecycle` entry is absent, an `absentChildJudge` on `evaluateAgentStopBefore` (new optional parameter; live callers pass none) consults `proveAbsentChildTerminal`, which proves the child from its own transcript only: strict per-line parse, non-unknown offer resolution, no open launches, last attributed entry a successful `SubagentHandback` tool_result stamped strictly before the worker stop it was judged against. Proofs land on the verdict and flow through `CompleteDispatchContext.recovered_children` onto the effort-evidence record; no ledger entry or event is created or rewritten.

## Criteria

| # | Proof | Result |
|---|-------|--------|
| 1 | `pcr-criteria` criterion 1 | pass — all three routes verified |
| 2 | `pcr-criteria` criterion 2 | pass — every failure mode unresolved, naming the child |
| 3 | `pcr-criteria` criterion 3 | pass — retained child judged by ledger only |
| 4 | `pcr-criteria` criterion 4 | pass — still-running / missing-evidence refusals unchanged |
| 5 | `pcr-criteria` criterion 5 | pass — no ledger write; record carries the proof |
| 6 | `pcr-c6` (locked exclusion + typecheck in verify) | pass — C2e unchanged |

## Check runs

- `pcr-criteria` — 5 pass, red-then-green. Logs: `implementation/check-pcr-criteria-1792758778357-1670479.log` (red), `check-pcr-criteria-1792759090449-1703337.log` (green on head)
- `pcr-c6` — 7 pass — `check-pcr-c6-1792759090570-1703766.log`
- `pcr-adjacent` (lifecycle-prune, fork-terminal-stop, subagent-stop x2, effort-evidence x2) — 118 pass — `check-pcr-adjacent-1792759029369-1684129.log`
- `pcr-replays` (phase-advance-replays) — 39 pass — `check-pcr-replays-1792759040852-1690937.log`
- `akrogon verify` — **green** on `2fea010578747fcdcb273524262d362b71e4e785` — `check-cheap-1792759123651-1703931.log`

## Commits

- `c0aec1d34` red proofs (`Test-Change:` trailer)
- `2fea01057` implementation

## Residuals

None known. `RecoveredChildProof` comments note the field is evidence-only and never written to the ledger. `conditionReason` passes `child-not-terminal` details through verbatim so each refusal names the child.
