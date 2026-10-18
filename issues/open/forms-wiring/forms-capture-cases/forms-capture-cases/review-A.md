# Review A — forms-capture-cases

Base: `214021e27` (origin/main at rebase). Reviewed head: `3020b544e`.
Diff: 5 files, +870/-28. `akrogon verify` green on the reviewed head.

## Verdict: fix

One Fix; two Nits.

## Fix

### F1 — `declareSensorProblems` reads a state path that never exists, so `declare-output-clean` passes unconditionally and the planned declare-sensor red is masked

Source: real run of `--case real-site-repeat-empty` on the proof-34b consumer (live evidence under `implementation/evidence/`).

`declareSensorProblems` (runner, `stateRel = '.spec/orchestrator/.hook-state.json'`) reads a file that does not exist — the consumer's `.spec/orchestrator/` holds only `state.md`. Triage problems are persisted per-workspace at `.spec/workspaces/<ws>/orchestrator/.hook-state.json` — the same path `acceptOpenCheckerProblems` (added in this diff) already uses at line ~1105. With the file absent the function returns `[]` early, so `declare-output-clean` is `problems.length === 0` → always pass, dead code.

Consequence today: the live workspace state at
`/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.spec/workspaces/website/orchestrator/.hook-state.json`
does contain a declare problem: `1de92510d8ee973d`, `kind: checker`,
`location: checker:deliverable-verification:9477a9605dfd2e5a`,
`dispatch: .temp/f3-handoffs/real-site-repeat-empty-declare.json`
(auto-accepted later, but `answer` is not filtered and should not be).
`declare-output-clean` should have failed on it; instead the saved
`implementation/evidence/f3-repeat-empty-report.json` records
`declare-output-clean -> True`. The D5/D12 verdict this case exists to record
(the declare leg writing nothing while its sensor records a complaint, or the
absence of that complaint as the sensor hole) is not represented in the
verdict at all — criterion 5 (verdicts state today's behavior) is unmet for
this assertion, and whatever the correct polarity is, the current check can
never observe it.

Criterion hit: D5/D12 declare-sensor capture on `real-site-repeat-empty`;
brief criterion 5.

Expected repair: read the workspace-scoped hook state (same path
`acceptOpenCheckerProblems` uses) and make the check fail when the sensor
surface is unreachable/absent rather than silently clean. If a `checker`
problem for `<case>-declare` exists the check must be able to see it; whether
its presence or its absence is the intended red is the product-gap judgment
D5/D12 leaves to the recorded verdict, but the check must read the real file.

## Nits

### N1 — `notificationEmails` compared order-sensitively

`checkRetainedReadBack` uses `JSON.stringify` equality on the provider's
email array. A provider-side reorder would read red with no real drift.
Deferred: the provider returned the fixture order in both live read-backs;
a set comparison can be added when a reorder is ever observed.

### N2 — `acceptOpenCheckerProblems` runs for every blueprint case, old ones included

Auto-accepting open checker complaints changes the existing-case path when a
complaint is present (old cases previously died at the verification gate).
Deferred: without it every blueprint lane halts at the first checker
complaint — it restores runnability, the complaint stays recorded in
`triage_problems` (still inspectable, as F1's evidence shows), and per-case
opt-in plumbing adds surface for no benefit observed today.

### N3 — `gate12` plants `binding {props:{}, shown:[]}` on non-form sections

Works today (Gate 12 exits 0, marker pages build), but if the binding gate
tightens, marker-case fixture sections may trip `binding-invalid`/n1 findings
unrelated to the marker itself. Deferred: no failure observed.

## Checks run

- `akrogon verify` on `3020b544e`: green (receipt in `implementation/`).
- `bun test` capture-cases + build-wiring suites: 31/31 pass (report).
- Live `--case` runs: repeat-empty pass (but see F1), first-form-status
  fail only on `status-pages-emitted` (intended #247 red), form-marker fail
  only on `gate-12-marker` (intended #248 red), landing-noform pass.
- `git diff origin/main...HEAD` inspected in full; AREA.md paths all exist.
