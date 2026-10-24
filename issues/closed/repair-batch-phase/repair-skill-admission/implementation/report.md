# Implementation report: repair-skill-admission

## Base and head

- Base at implement: `f963877cc` (origin/main after refresh; the leaf commit rebased onto it, prior head `9c55ed2ea`, new head below).
- Committed head: `15d364dd4` (`feat(repair-skill-admission): named-phase admission accepts phase.repairs_with`).
- Handoff to check.fix: prior reviewed base `f963877cc`, prior reviewed head `24fddfa1b`; handed-off base `325740ab8`, handed-off head `e39f71d04` (see refresh below).
- Head after check.fix: `455af5b51` on base `325740ab8`.

## Refresh

- Fetched `origin/main`: three `slot-worker-identity` commits landed since the leaf branched. They touch `resolveDispatchIdentity` (now resolves the worker from `handoff.skill`, dropping `slot_dispatches.worker`) in `enforcement/rules/phase-sequence.ts` and `handoff-schema.ts`, `skill-completion.ts`, `pretool-skill.ts`. Rebase applied cleanly; the leaf's call sites already pass `invocation.handoff ?? invocation.handoffPath`, so no semantic conflict. All proofs rerun on the rebased head.

- check.fix pass 2026-10-21: the branch was already rebased onto `325740ab8` when this pass opened (prior head `24fddfa1b` -> new head `e39f71d04`, base `f963877cc` -> `325740ab8`); the leaf diff is byte-identical modulo hunk offsets in `skill-completion.ts` caused by upstream additions. This pass's refresh fetched `origin/main` (unchanged, `325740ab8`) so the rebase was a no-op; the two repair commits land on top as `9fd3b25f` and `455af5b51`.

## What changed and why

One exported predicate, one route helper, one formatter in `phase-actor.ts`; every named-phase site takes the predicate; every phase-route reader takes the route helper. `repairs_with` lowercased by `normalizePhase`.

| File | Change |
|---|---|
| `.claude/hooks/infrastructure/phase-actor.ts` | `phaseAdmitsSkill`, `phaseRouteForSkill`, `formatPhaseSkillRefusal`; `normalizePhase` lowercases `repairs_with`. |
| `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` | `skillPhaseDeclarationError` uses predicate + formatter. |
| `.claude/hooks/validation/validate-phase-sequence.ts` | `resolveNamedPhase` uses predicate + formatter. |
| `.claude/hooks/validation/validate-handoff-schema.ts` | `skillMatches` uses predicate; `skill-not-allowed-in-phase` uses formatter; `phase-route-required` reads route through `phaseRouteForSkill`. |
| `.claude/hooks/infrastructure/handoff-route.ts` | `resolveHandoffPhaseDetailed` uses predicate. |
| `.claude/hooks/infrastructure/handoff-resolver.ts` | `resolveExplicitPhaseIdentity` uses predicate; draft route copy uses `phaseRouteForSkill`. |
| `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` | Named-phase lookup via predicate (plus scope when given) hoisted above the priority loop; loop stays `phase.skill`-only for phase-less dispatches. |
| `.claude/hooks/infrastructure/subroutine-registry.ts` | `resolveRouteEntries` reads route via `phaseRouteForSkill`. |
| `.claude/hooks/posttool/skill-completion.ts` | `resolveDispatchRoute` reads route via `phaseRouteForSkill`. |
| `.claude/skills/_shared/scripts/context-build.ts` | `resolveRouteName` reads route via `phaseRouteForSkill`. |
| `.claude/hooks/tests/*` | Criterion tests: new `repair-skill-admission.test.ts` (C1, C2 hook entry, C6); helper tests in `phase-actor.test.ts` (C4); sequence tests in `validate-phase-sequence.test.ts` (C2, C3); schema tests in `validate-handoff-schema.test.ts` (C2); draft tests in `handoff-resolver.test.ts` (C5); route tests in `handoff-route.test.ts` + `gate-route-binding.test.ts` (C7); progression pin in `posttool-progression.test.ts` (C8). `analytics-config-contracts.test.ts`: six `resolveRouteEntries` callers pass `null` phase + route override matching the typed signature (they passed `{route}` as the phase, which the helper now reads as a real ParsedPhase). |

Unchanged per locked decision: `posttool-core.ts` `getMatchedPhaseIndex` (primary-only attribution), `advance-phase.ts`, `orchestrator/parallel.md` (Repair Lane doc already describes this flow).

## Proof results (all on head `15d364dd4`)

| Criterion | Command | Log | Result |
|---|---|---|---|
| C1 (repair handoff admitted at content-verify) | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/repair-skill-admission.test.ts -t "content-verify"` | `implementation/check-c1-c2-content-verify-1792575696471-3816681.log` | green, 3/3 |
| C6 (checkpoint gate judges named gate phase) | `bun test ... -t "checkpoint"` | `implementation/check-c6-checkpoint-1792575700062-3820970.log` | green, 2/2 |
| C2 schema half (foreign refused naming both; own admitted; unknown phase refused) | `bun test ... validate-handoff-schema.test.ts -t "skill-not-allowed"` | `implementation/check-c2-schema-refusal-1792575703781-3825323.log` | green, 2/2 |
| C3 (skill-only inference unchanged) | `bun test ... validate-phase-sequence.test.ts -t "skill-only"` | `implementation/check-c3-skill-only-1792575708416-3832407.log` | green, 1/1 |
| C4 (mixed-case repairs_with lowercased) | `bun test ... phase-actor.test.ts -t "repair-skill-admission"` | `implementation/check-c4-phase-actor-helpers-1792575712375-3836887.log` | green, 4/4 |
| C5 (draft admits batch identity, no gate route; own skill keeps 'verify'; overlay wins) | `bun test ... handoff-resolver.test.ts -t "repair"` + `-t "overlay route wins"` | `implementation/check-c5-resolver-draft-1792575718431-3840254.log`, `implementation/check-c5-resolver-own-overlay-1792575727067-3850169.log` | green, 3/3 |
| C7 (repair dispatch resolves no route from gate phase; explicit route honored) | `bun test ... handoff-route.test.ts -t "route"` + `gate-route-binding.test.ts -t "repairs_with"` | `implementation/check-c7-route-binding-1792575731148-3852165.log` | green, 4/4 |
| C8 (repair completion changes no phase/checkpoint state) | `bun test ... posttool-progression.test.ts -t "repair"` | `implementation/check-c8-progression-1792575735062-3856797.log` | green, 2/2 |
| C9 (gate close advances on clean rerun, refuses non-empty envelope) — existing tests | `bun test ... phase-advance-decisions.test.ts -t "repairs.json"` | `implementation/check-c9-advance-decisions-1792575739366-3862098.log` | green, 4/4 |
| Typecheck | `bun run hooks:typecheck` | stdout | clean |
| Full suite | `akrogon verify` (checks: `cheap` = install + guard + `framework:verify:cheap`) | `implementation/check-cheap-1792575782295-3875804.log` | `verify leaf 15d364dd4: green` |

Baseline reds recorded during plan.synthesis against the stashed diff: C1 exit 2 `Unknown phase "content-verify" for skill write-satellite-batch`; C2b refusal lacked `write-satellite-batch`; C5 draft threw `Handoff phase identity contradiction`; C6a/b blocked at phase-sequence; C4 predicate absent; C7 gate leaked the `build` route. C3/C8/C9 green at baseline by design (regression pins).

## Check.fix repairs (fix round 1, head `455af5b51`)

B's check.repair handed three items to A: F1 (proof-command correction record), F2 (checkpoint+repairs_with completion case), F3 (resolved repair-carrier route case).

### F1 — proof-command correction (plan.synthesis rule)

- Old command: `bun test --timeout=30000` + the nine test files listed in plan.md "Verification at implementation end", run without `--isolate`.
- Corrected command: `bun test --timeout=30000 --isolate --parallel=8` + the same nine files. `--isolate` is the repo's configured runner semantics for hooks tests (`hooks:selftest` = `bun test --timeout=30000 --isolate --parallel=8 --timings=...`); `--timings` is omitted because it rewrites the committed `selftest-timings.json`.
- Reason: the nine files mutate process-wide workspace/spec-root state, so a combined non-isolated run is red for a cause outside the leaf (shared-process bleed), not from any criterion result. B's diagnostic run confirmed: 563 pass / 31 fail non-isolated, 594 pass / 0 fail isolated on the reviewed head. The criterion-level commands in the table above already carried `--isolate` and stay unchanged.
- Same scope: same nine files, same cases — 599 pass / 0 fail on `455af5b51` (`check fix-nine-file-isolated: 0 implementation/check-fix-nine-file-isolated-1792576568652-4159340.log`), up from B's 594 only by the five new F2/F3 cases.
- Deliberate-break evidence (run under the corrected command, breaks reverted):
  - `subroutine-registry.ts` route expression reverted to `routeOverride ?? phase?.route ?? null` -> red on `repair-skill-admission route ownership > the repair skill resolves no route or subroutine entries from the gate phase` (`check fix-f1-break-route-leak: 1 implementation/check-fix-f1-break-route-leak-1792576537277-4142636.log`).
  - `posttool-core.ts` `getMatchedPhaseIndex` widened to match `repairs_with` -> red on `processProgression ... checkpoint+repairs_with gate completing under the batch skill arms no gate and changes no state` (`check fix-f1-break-posttool-match: 1 implementation/check-fix-f1-break-posttool-match-1792576546418-4149174.log`).

### F2 — criterion 8 checkpoint completion case

`posttool-progression.test.ts` gains `checkpoint+repairs_with gate completing under the batch skill arms no gate and changes no state`: a `checkpoint: true, repairs_with: dev-assemble-batch` phase (site-client-review shape, own skill dev-lens-connector) completed as the batch skill asserts state.md bytes unchanged, `checkpoint_gate` and `cohort_tracker` absent, no step commits. The non-checkpoint repair case gained byte-equality plus hook-state assertions. Break evidence above. Green on `455af5b51`.

### F3 — criterion 7 resolved repair-carrier case

`handoff-route.test.ts` gains a `repair-skill-admission route ownership` block over a `gate` fixture phase (`skill: test-verify, route: writing, repairs_with: test-repair-batch`): the carrier resolves the gate phase for the repairs_with skill, resolves no route/entries for the repair skill, keeps route+entries for the own skill, and an explicit `route` wins. The three `resolveHandoffRouteEntries` calls bind `setRepoRootOverride(DUP_OPTS.repoRoot)` with `invalidateCache()` from skill-registry (the registry is not keyed by root), and the temp root plants `test-verify`/`test-repair-batch` SKILL.md manifests — without this the carrier never resolves and the no-route assertion passes vacuously. Break evidence above. Green on `455af5b51`.

### Repair commits

- `9fd3b25f` — criterion-7 route ownership cases (`Test-Change` trailer on handoff-route.test.ts).
- `455af5b51` — criterion-8 checkpoint completion case (`Test-Change` trailer on posttool-progression.test.ts).

### Post-repair proof

- Corrected nine-file command: 599 pass / 0 fail — `check fix-nine-file-isolated: 0 implementation/check-fix-nine-file-isolated-1792576568652-4159340.log`.
- `akrogon verify` on `455af5b51`: green — `implementation/check-cheap-1792576599273-4161407.log`.
- All criteria C1–C9: the isolated nine-file run covers every criterion's cases on the committed head.

## Fixture notes (discovered during test bring-up)

- Scratch-repo tests must not set `CLAUDE_PROJECT_DIR` in-process: `detectRepoRoot` refuses an env checkout that differs from cwd. Only spawned hooks get it.
- `activeWorkspace` caches in-process: `activateWorkspace` test helpers must call `resetWorkspaceCache` or hook-state writes land under the previous test's workspace.
- Lane-check log paths need the `logs/<category>/<skill>/<date>-<task>.md` shape; `.spec/testing/logs/<skill>` and `.spec/workspaces/<ws>/logs/<category>/<skill>` are the accepted families.
- The session lease is per-checkout at `.spec/orchestrator/session-lease.json`; each test session clears it.
- `validate-phase-sequence.test.ts` `beforeEach` wipes `.claude`; the seo package is re-copied inside `activateSeoState`.

## Known limitations

- None. All nine done-criteria verified green on the committed head.
