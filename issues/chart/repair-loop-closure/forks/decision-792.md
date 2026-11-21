# Seed decision #792: A passing gate rerun cannot supersede failed repair-batch records, and recheck restamps completed_at

## Question

Tamdoma/tamdoma-framework#792, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; body editor ivanjuras (admin); `lastEditedAt` 2026-11-20T14:34:49Z; `userContentEdits.totalCount` 2, every edit before the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:792){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login. Edit times re-read 2026-11-20T19:16Z at folder creation: unchanged.

- Map 2026-11-20 (A,B,D): lands adapted to main's `HandoffView`; both Not verified items checked on main, no finding. Extra cases in forks/supersede-cases.md.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

1. A failed repair-lane record (`isRepairRecord`: `inputs.manifest_path` parses as a repairs envelope) is superseded by a later clean run of the gate that wrote its repairs. The gate is the record whose handoff id equals the envelope's `gate_handoff_id`. The later run must have the same skill, scope and route, the same phase and blueprint, must open after the failed record's `completed_at`, must be `candidateClear`, and must have a bound `repairs.json` with `repairs: []`. It is implemented as `repairAcceptedByGateRerun` in `.claude/workflow/scripts/advance-phase.ts`, called from `recordSuperseded`. Both readers get it: the gate-rule loop and the leftover filter in `triageRefusals`, so the batch's leftovers go stale with no operator answer. The repairs.json lookup moved out of `checkGateRule` into `boundGateRepairs`, which both callers use.
2. `finalizeDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts`) stamps `completed_at` only when the record has none, or when the outcome changes. A same-outcome recheck keeps the original stamp, because recheck never reruns the worker. Re-stamping on an outcome change stays, because `residue-triage.ts:779` needs it.
3. Kept as they are:
   - An operator acceptance still voids when its bound artifact changes (`residueDisposition`).
   - The ordering stays "gate opened after the repair closed", not "after it opened", so a gate that read files while a worker was still writing never counts.
   - Hard breaks still need unit proof.
   - A different producer's success still never supersedes.

Rejected:
- Recording shared-file units as `not_run`. That hides a real failed attempt and leaves every other cross-skill repair stuck.
- An apply-change record naming the units it repaired. That is a second ledger, and the gate is already the acceptance authority (parallel.md:197).

Consulted: AGY (Neon) and Claude Code Fable 5.2 high. Both proposed fix 1. Fable proposed the narrowed fix 2. AGY's alternative (`??=`, plus ordering by `opened_at`) was not adopted.

Verified on Buffalo Exterminators:
- `failure-path-close.test.ts` has 3 new cases: the gate rerun supersedes; a rerun that still lists repairs refuses; a rerun over a different scope refuses. The positive case fails without the fix.
- `close-attempt-records.test.ts` has 1 new case: a same-outcome recheck keeps the stamp, and an outcome change restamps.
- hooks:verify: 5503 pass, 0 fail.
- Live: render-verify was rerun once on the unchanged build (60c61783: PASS, `repairs: []`). `advance-phase.ts --from development-render-verify --gate-handoff <60c61783>` then advanced to seo-validation with no operator answer for the failed batch records.

Done when: a #778 shared-file repair round (repair batch reports failed, parent repairs via apply-change, rebuild, gate rerun passes with `repairs: []`) closes with `advance-phase.ts --gate-handoff <rerun>` and no operator answer, including after the failed record was rechecked.

seed decision from Tamdoma/tamdoma-framework#792, taken at import on 2026-11-20, not asked, decided by ivanjuras
