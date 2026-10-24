# Implementation report: late-failure-supersede

## Changed files

- `.claude/workflow/scripts/advance-phase.ts` — added
  `recordSupersededByRerun` (units-path predicate: clean completion of the
  same worker matched by `handoff.skill`, same blueprint and phase, opened
  after the failed record opened; `attempt_records` branch mirrors it with
  `handoff.skill` identity) and pointed `unitsProvenComplete` at it; the
  hard-break `replacements` filter inside `unitsProvenComplete` now matches
  `handoff.skill` (D3). `recordSuperseded` is untouched for every other
  caller (manifest no-units branch, gate rule, plain-phase loop, triage
  `replaced` set) per D2/D4.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — four decide() cases
  covering C1–C4, committed red-first as `b2d8870c9`.

## Base / head

- Base (`AKROGON_BASE`): `5ccdda904cb41179a619325d85014d653f77c198`
- Committed head: `8a80781b477f487c012ab16da67aec112b40190e`
- Refresh: `git fetch origin` + rebase onto `origin/main` — already at base,
  no movement.

## Proof results

| Criterion | Command | Commit | Result |
| --- | --- | --- | --- |
| C1 late-close supersede | `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'a failed slot-dispatched units record'` | base `5ccdda9` (test commit) | red: `Expected "advanced" Received "refused"` — `check c1-late-rerun-red: 1 implementation/check-c1-late-rerun-red-1792570782456-2275617.log` |
| C1 | same command | head `8a80781` | green — inside `check c1-c2-green: 0 implementation/check-c1-c2-green-1792570890834-2290244.log` |
| C2 worker identity across slots | `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'worker identity is handoff.skill'` | base (test commit) | red on the cross-slot half: `Expected "advanced" Received "refused"` — `check c2-worker-identity-red: 1 implementation/check-c2-worker-identity-red-1792570784844-2275762.log` |
| C2 | same command | head `8a80781` | green — inside `check c1-c2-green: 0` (same log above) |
| C3 unproven unit still blocks | `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'not complete at the current revision'` | base | green (preservation) — `check c3-unproven-unit: 0 implementation/check-c3-unproven-unit-1792570791195-2276083.log` |
| C3 | same command | head `8a80781` | green — `check c3-c4-green: 0 implementation/check-c3-c4-green-1792570897285-2290544.log` |
| C4 gate record keeps opened-after-closed | `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'opened-after-closed supersede rule'` | base | green (preservation) — `check c4-gate-closed-rule: 0 implementation/check-c4-gate-closed-rule-1792570791333-2276150.log` |
| C4 | same command | head `8a80781` | green — `check c3-c4-green: 0` (same log above) |
| Regression | `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` | head `8a80781` | 88 pass 0 fail — `check adv-decisions-full: 0 implementation/check-adv-decisions-full-1792570900212-2290786.log` |
| Regression | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` | head `8a80781` | 37 pass 0 fail — `check adv-replays-full: 0 implementation/check-adv-replays-full-1792570913770-2291116.log` |
| Configured checks | `akrogon verify` (runs `checks.cheap`) | head `8a80781` | green — `verify leaf 8a80781b477f487c012ab16da67aec112b40190e: green`, cheap log `implementation/check-cheap-1792570949589-2294133.log` |

All commands ran in seconds; no wall-time table needed.

## Decisions applied

- D1 `recordSupersededByRerun` split (no mode flag) as planned.
- D2 `recordSuperseded` unchanged.
- D3 `replacements` filter moved to `handoff.skill`.
- D4 gate paths keep `record.skill`; open limitation recorded below.
- D7 note stands in plan.md: inside `recordSupersededByRerun` the
  `attempt_records` identity is `handoff.skill` (not `attempt.skill ??`), so
  preserved slot-rerun attempts can actually match; `recordSuperseded` keeps
  its original fallback verbatim.

## Known limitations / unverified criteria

- Failed *repair* records in a `repairs_with` phase keep the old rule inside
  `checkGateRule`'s failed-record loop (a pure gate phase has no
  `manifestDir`, so no units path applies). Matches the design's caller
  list; flagged in plan.md for review.
- `checks.cheap` passed via `akrogon verify`; `merge_checks` (`verify`) runs
  at merge, per plan.
- No env/credential requirements; no operator blockers; no slow runs.
- Doc audit (D6): `orchestrator/halt.md` and `orchestrator/parallel.md:120`
  remain accurate — unchanged.
