# Review A: walk-gates-carry-phase

- Base: `79ddb36cf274e794dc52a7617dc735103143c688`
- Reviewed head: `5a0663a86c4aa106b403679d64223e6f31d8d552`
- Verdict: **fix** (1 Fix, 2 Nits)

## Verification evidence audited

- `implementation/check-walk-gates-tests-1795358849909-2178348.log`: 5/5 green on the criterion file at head.
- `implementation/check-walk-gates-runbook-1795358867009-2191224.log`: 6/6 green.
- Regressions: resolver 141, gate-repairs-adapter 36, phase-seq+dispatch-outcome 48 — all green.
- `akrogon verify` green on `5a0663a86`. Report matches the runs; no skips, no filters. Harness commit `9161cd5ac` touched machinery only, expectations unchanged; `Test-Change` trailer present and cites the live-run source.

## Fixes

### F1 — `phase: completed` with an in-range `current_phase_index` is admitted as finished at both sites (validator + lookup)

- **Source (realistic):** an operator reconcile or a state-write bug leaving `phase: completed` beside a `current_phase_index` inside the blueprint range — the exact desync `reconcile-phase.ts` exists for. `hook-state-checkpoint.ts` itself only writes `completed` at index `phases.length`, so any in-range index under `completed` is desync by construction.
- **Defect:** `validateResolvedTarget` (`validate-phase-sequence.ts:641-644`) sets `finished` on `phase === 'completed'` alone, skipping the saved-phase tuple check and forcing `expectedNextIndex = phases.length`. A `completed` state with `current_phase_index: 30` — which on main lands in the tuple check and BLOCKs for reconcile — now validates any earlier-phase target. `resolveWalkRepairsPhaseMatch` (`handoff-route.ts`, the `snapshot.phase === 'completed'` clause) mirrors the over-admission: the same desynced state reads as "no current slot", so a walk derives and `runDir` carries earlier phases under state that should block.
- **Consequence today:** dispatches proceed on a state the reconcile guard exists to catch; the one diagnostic (`Saved phase "completed" does not match current_phase_index`) is bypassed for exactly the corrupt shape.
- **Boundary hit:** criterion 4's fixture is `current_phase_index = phases.length`; design admits the finished state "with index past the last phase". plan.md condition trace records "Other frontmatter shapes (`phase: completed` … with an in-range index) falls through to today's logic". The diff admits it instead. `implementation/report.md` "Known limitations" claims the opposite of the diff — folded into this Fix.
- **Bound:** validator — `finished` requires `phase === 'completed'` AND (`current_phase_index` absent OR `>= phases.length`). Lookup — drop the `snapshot.phase === 'completed'` clause so only a null or past-end index reads as no current slot; `completed` + in-range then slot-compares like any other state (phases before the stale index still derive, dispatch then hits the restored reconcile block).

## Nits

- **N1:** `fixtures/walk-gates/objective.txt` is committed but unused — `gateRepairHandoffs` writes its own scratch objective. Deferred: one dead line, removal is safe but adds a commit for no behavior. Promote if the fixture dir grows.
- **N2:** `deriveWalkRepairsIdentity` silently overwrites an explicit `--scope` on a direct draft with the matched phase's scope. Design permits it (derivation writes the four fields). Deferred: a `--scope` that disagrees with the match is corrected rather than refused; if operator confusion shows, refuse on mismatch instead.

## Docs/index

- `mini-blueprint-plan.md` Plan Walking + checkpoint line updated and consistent with `parallel.md` Repair Lane (`advance-phase.ts` close still named there for blueprint gates — different lane, correct).
- `test-verify/SKILL.md` epilogue `NOT_REPAIRS_GATE` wording remains accurate (it describes the phase's effective `repairs_with` declaration; the new direct-handoff earlier/current-or-later refusals are covered by runbook + refusal text itself).
- No `AREA.md` in the diff. No `learnings/LESSONS.md` claims. No `merge_checks` run or required (`run-check` refuses them; land owns it).

## Count audit

No paid or covered launches in this leaf (all proofs mechanical). Report records none. Consistent.
