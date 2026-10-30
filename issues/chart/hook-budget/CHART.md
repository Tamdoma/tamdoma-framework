# Chart: hook-budget

## Destination

Hooks do bounded bookkeeping only: Skill admission cost does not grow with transcript length, hook-state size, registry size or network size, and a dispatch's declared verification gates run to completion and leave run records outside the 8 s hook budgets, so long sessions keep dispatching and gate-bearing phases can close.

Route: lifecycle

## Forks taken

- [hook-work](forks/hook-work.md): admission reads only transcript bytes appended since each record's stored position (one outside-hook reconcile command for records without one); whole-file tail reads and the catalog walk removed, 75% timing warning added; no hook executes gate scripts, the worker runs a resumable attempt-bound gate-runner and completion consumes (A's picks 1a 2a 3a, with two correction batches)

## Open forks

none

## Fog

none

## Off route

- Moving dispatch-record creation from admission to receipt (C's open question in slots/hook-work-C.md): would delete the denied-record class, but no evidence shows no reader needs the record during the run, and it reshapes the dispatch lifecycle beyond this destination.
- Historical attempt-record retention in hot state: rule and implementation belong to the phase-validity chart (Taken Q2).
- Baseline hashing under a `deliverable_dir` root: unchanged; a named residual watched by the admission timing warning (Correction Q2 baseline).

## Pending steps

none

## Mode record

- mode 2026-10-29T07:34:42Z wA:pMT db276aa6-045c-47f3-b845-d0b785cac07d: on autopilot, handed list [26 open framework reports #434 #471-#495, split at the opening map into hook-budget, phase-validity, satellite-package-seams, website-checkers, satellite-content-output, website-page-weight], consultants [B wA:p1PH codex, C wA:p1PJ pi]. Operator words in INTAKE.md Source: operator 2026-10-29T07:14Z.

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-29T07:14Z
- consultant: B wA:p1PH codex; C wA:p1PJ pi
- route: lifecycle
- handed off: issues/open/hook-budget/ (transcript-positions, admission-reads, gate-runs-outside-hooks); akrogon status validated 2026-10-29
- pick against recommendation: none; B's opening Q3 timeout pick withdrawn by B (HB-R1), no standing dissent
- recorded only: none
- friction: two final-shape correction batches before leaf review; each added mechanism found in source (inline admission path, attempt identity, resumable runner)
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-29
