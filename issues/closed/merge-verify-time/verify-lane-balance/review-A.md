# Review A: verify-lane-balance

Base `c2d25d82c`, reviewed head `1520752bf` (1 commit, `package.json` only, 5 lines).

## Diff judgment

Membership-only edit inside the owned surface (four rest lists + core members). Verified independently:

- Script closure across cheap+core identical base↔head: no missing, added, duplicated or undefined members. `framework:verify:cheap` byte-identical.
- Pins hold: rest-b lacks `test:variant-parity`; emdash pair same lane, unit before e2e; four rest lanes sequential+disjoint; namespace unchanged. `verify-aliases` suite green (A's `aliases-r4` run, 28 pass).
- `test:satellite-network`+`test:version-migration` in core's direct set matches the design's explicit allowance (moves into/out of the direct set "measured like any other").
- No doc/AREA.md change needed: `.claude/skills/AREA.md` names `framework:verify:core` generically; no lane names are documented anywhere. No AREA.md in the diff to trace.

## Criteria

- C1: green evidence — `check-verify-head-cheap-1793199772334` (exit 0) + `check-verify-head-core-r6-1793199746271` (exit 0, rest-d `Done in 221.06s` is the wall). Total ≈237s < 240.6s and < base ≈325s. Before/after per stage and lane tables present in report.md, matching my own parse of the kept logs.
- C2: `Done in` sets base↔head identical (136 core + 21 cheap scripts), all pass in both. Verified by recomputation.
- C3: n/a.

## Proof-command correction

Recorded in report.md: `bun run framework:verify` → the two stage scripts, because run-check refuses configured merge_checks. Judged valid under the plan.synthesis rule: same scripts, same runner, identical observable result; the stage-split command is the criterion's literal wording. No widening.

## Nit

- N1: margin under the bound is ~3.5s (237.0 vs 240.6) on this host, and lane sums showed ±15% run-to-run variance during implementation (rest-a 212-292s across runs). A slightly louder ambient run could red criterion 1 at merge or later. Deferred: criterion names the measured run, not a margin; an always-green arrangement would need removing work, which the brief forbids. Would promote to Fix if a merge attempt reds on time, not on a content failure — at which point the fallback (criterion 3, report floor) applies.
- N2: `test:cf-workers-deploy` flaked 3x during implementation (matches `issues/seeds/470`, pre-existing capture race under parallel load) and `test:variant-parity` once (settle-timing fixture). All retried green; the r6 run proves the arrangement is not a deterministic break. Concern: the new t=0 parallel burst may raise their flake rate at merge time. Deferred for the same reason — not a defect in this diff; seed #470 tracks the root cause.

## Verdict: ready

Evidence: this file's recomputation of the diff's closure parity and the cited kept logs; `akrogon verify` green receipt on `1520752bf` recorded in report.md.
