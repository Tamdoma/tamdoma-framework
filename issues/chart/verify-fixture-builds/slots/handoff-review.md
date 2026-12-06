# Handoff review (A, full autopilot, 2026-12-05), charts verify-input-cache and verify-fixture-builds

## Tree

- issues/open/verify-input-cache/ISSUE.md
  - verify-lane-ledger (blocked by verify-area-collapse, hook-cli-trim-area)
- issues/open/verify-fixture-builds/ISSUE.md
  - emdash-shared-setup (blocked by emdash-trim-area, verify-lane-ledger)

Registered repo: framework (/home/ivan/Work/infra/tamdoma/framework), lifecycle route. Direct route refused: the door runs under Full autopilot.

## Scope and operator choices

- Operator 2026-12-05: "V1 yes, V2 yes, V3 yes, V4 later". V1 is a machine setting (akrogon-land.slice CPUQuota=1600%), judged by the V1 trial in verify-fixture-builds Pending steps, no leaf.
- Operator via t4vv: "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent", "ok, yeah, let's go with v3", "scrap your plan and clean it up": the full framework:verify stays at every merge (merge-run-shape Taken (b)).
- Seed-decision forks: none. No seed matches this scope (seed titles checked after `akrogon pull` 2026-12-05).
- Signposts: A's picks 1a 2a 3a 4a 5a (verify-fixture-builds/forks/signposts.md).
- Skipping itself (`verify-lane-skip`) is not handed off. It waits for the operator's turn-on answer on ledger data (verify-input-cache Pending steps).
- Boundary agreed with the framework door t4vv: V3 keys each direct child of the core stage and of the one `--sequential` member inside it.

## Grants and seats

- Grants: none on either leaf. No paid launch, no outside write. readiness.yaml `grants: []`, presence check `[]` for both drafts.
- Seats: the repo's configured seats. No model-sensitive work named, so no `slots:` block.

## Live-run lines

- verify-lane-ledger: no live run. Criterion 9 is local paired runs (6 or more short fixture-root runner invocations), estimate under 10 minutes.
- emdash-shared-setup: no live run. Criterion 2 is local paired `bun test` runs of the affected files only when a change is made, at least 6 runs. Estimate from the emdash test seconds in the B recount: up to about 2,000 CPU-seconds per run pair set if every heavy file is affected (estimate).

## Pre-existing key parts

- verify-lane-ledger: (1) a scope reads its own `cpu.stat` before exit and the status-preserving wrapper keeps a red exit: proofs entry 1 (scope probe and exit-3 probe); (2) `Bun.spawn(...).resourceUsage()` counts waited grandchildren: proofs entry 2; (3) akrogon's `verify-runs.jsonl` `path` ends in `verify-<run>`: read by B on row a497df3d (leaf-review-B.md G1), not a proofs entry because it is a file read, not an operation.
- emdash-shared-setup: (1) the scope wrapper, proofs entry 1; (2) `verify-lane-ledger` rows, delivered by its blocked-by.

## Usage

chart verify-fixture-builds - operator wait 38.5 min, operator turns 2; A=82270, B=134713, D=10867, C=unmeasured output
chart verify-input-cache - operator wait 2.0 min, operator turns 1; A=10996 output
outcome partial

Closed reports: none.

## A's answer

Approved as drafted, after the leaf review corrections (leaf-review-B/C/D.md, tagged in the drafts). Write order: verify-lane-ledger after t4vv confirms `verify-area-collapse` exists, then emdash-shared-setup.
