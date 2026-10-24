# Review A: repair-skill-admission

- Base: `f963877cc` (origin/main at implement refresh)
- Reviewed head: `24fddfa1b` (leaf commit `15d364dd4` + empty trailer commit)
- Verification: `akrogon verify` green on `15d364dd4` (`implementation/check-cheap-1792575782295-3875804.log`); all criterion proofs green on the same tree via `akrogon run-check` (logs in `implementation/`).

## What was reviewed

`git diff f963877cc..24fddfa1b` — 11 source files, 7 test files, 1 new test file (881 insertions, 58 deletions). Judged against plan decisions D1–D7, the brief's 9 done-criteria, and the design's exclusions.

## Criteria walk

- **C1**: `repair-skill-admission.test.ts` drives the real `batch-lane.ts repair` in a scratch repo and spawns the real `pretool-skill.ts` — exit 0 for `write-satellite-batch` at `content-verify`. Baseline red was the exact #317 refusal. Green: `check-c1-c2-content-verify` log.
- **C2**: own-skill admit, foreign-skill refusal naming both admitted skills at the hook entry and in `validateHandoffSchema`; unknown phase still refused. Green.
- **C3**: `resolveSkillPhase`/`resolveScopedPhase` untouched; skill-only pin green.
- **C4**: `normalizePhase` lowercases `repairs_with`; helper test green.
- **C5**: drafter admits the batch identity without contradiction; `phaseRouteForSkill` keeps `verify` off the batch draft; own skill keeps it; overlay wins. Green.
- **C6**: checkpoint-gate (priority 11, runs before phase-sequence) now judges the named gate phase via `phaseAdmitsSkill` before the skill-only loop. Later gate phase blocked with `checkpoint-gate` block; checkpoint's own gate phase admitted. Green.
- **C7**: route resolves only for the phase's own skill across all five readers (`resolveRouteEntries`, `resolveDispatchRoute`, `resolveRouteName`, schema route contract, draft copy). `GATE_ROUTE_UNRESOLVED` for a batch completion naming the gate phase; explicit `route` honored. Green.
- **C8**: `getMatchedPhaseIndex` untouched; `processProgression` pin shows no index/commit/gate change. Green.
- **C9**: `advance-phase.ts` untouched; existing `phase-advance-decisions` tests green.

## Source review notes

- `phaseAdmitsSkill` normalizes the skill argument to lowercase; `phase.skill` and `phase.repairs_with` are both lowercase at parse. `phase.skill === normalized` preserves prior matching for the phase skill.
- `resolveBlueprintPhase` (schema) previously compared `repairs_with` verbatim; the predicate now also normalizes — consistent with the plan.
- Checkpoint-gate: a named-but-unmatched phase leaves `requestedPhaseIndex = -1`, which the slot comparison treats as earlier — same effective result as the old fallback for this phase set (the old loop only set an earlier/same index for a unique skill; `getCurrentPhaseIndex` was never consulted). The remaining ambiguity/duplicate paths are unchanged.
- `resolveHandoffPhaseDetailed` consumers (`context-embed`, `parallel-execution`, `deliverable-verification`, `shared-promotion`, `log-facts`, `skill-completion`, `context-build`) all consume `.route`/`.entries` only; a previously-unresolvable batch phase returned `{route: null, entries: []}`, the same output `phaseRouteForSkill` now yields. No non-route phase consumers found (plan D6).
- `resolveExplicitPhaseIdentity` keeps its scope check before the predicate call.
- Upstream `slot-worker-identity` commits merged cleanly; `resolveDispatchIdentity(invokedSkill, source)` call sites already pass `handoff ?? handoffPath`.

## Tests

- Integration file uses the real pretool spawn + real batch-lane emit (no mocks); blueprint phases read from the real blueprint files.
- No existing expectation was weakened. `analytics-config-contracts.test.ts` changed six *caller expressions* (`{route: 'x'}` passed as the phase parameter → `null, 'x'`): the typed signature takes a `ParsedPhase`; the old calls relied on untyped duck-typing that the helper now reads as a real phase. Assertions unchanged; file green isolated.
- `handoff-route.test.ts` received no new case (plan proposed one); criterion 7 is covered by `gate-route-binding` completion tests — a plan-vs-test gap at the unit level, not a coverage gap for the criterion.

## Docs

`orchestrator/parallel.md` Repair Lane and `orchestrator.md` already document this flow (gate phase declares `repairs_with`, repair dispatch targets the gate phase, closes via `--gate-handoff`). No documented behavior changed; no stale claims found. No `AREA.md` in the diff.

## Findings

None.

## Verdict

`ready`
