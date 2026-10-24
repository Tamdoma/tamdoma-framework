# Plan: repair-skill-admission

One definition of "may this skill act in this named phase": `phase.skill` or `phase.repairs_with`, exported once from `phase-actor.ts` and consumed by every named-phase admission site. A second rule, also exported once: a phase's `route:` belongs to the phase's own skill only, so an admitted repair worker resolves no route from the gate phase. Posttool progression stays primary-only, so a repair completion produces no progression record.

## Decisions

- **D1** — `phase-actor.ts` exports `phaseAdmitsSkill(phase, skill)`: `phase.skill === skill.toLowerCase() || phase.repairs_with === skill.toLowerCase()`. `normalizePhase` lowercases `repairs_with` as it already does `skill` (via `phaseIdentity`). Skill-only inference (`resolveSkillPhase`, `resolveScopedPhase`, checkpoint-gate priorities 2-3, posttool `getMatchedPhaseIndex`) stays `phase.skill`-only by locked decision.
- **D2** — `phase-actor.ts` exports `phaseRouteForSkill(phase, skill)`: `phase.route` only when `phase.skill === skill.toLowerCase()`, else `undefined`. Every phase-route reader uses it: `resolveRouteEntries` (subroutine-registry), `skill-completion.ts` `resolveDispatchRoute`, `context-build.ts` `resolveRouteName`, `validateRouteContracts` `phase-route-required` and `resolveRouteEntries` call, and the drafter's route copy in `handoff-resolver.ts`. `resolveHandoffPhaseDetailed` may now resolve a `repairs_with` phase for a batch worker; the helper keeps `resolveRouteEntries` yielding `{route: null, entries: []}` for that worker, identical to the pre-change unresolved result.
- **D3** — `phase-actor.ts` exports `formatPhaseSkillRefusal(phase)`: `uses ${phase.skill}` plus ` (repairs_with ${phase.repairs_with})` when set. All three named-phase refusal sites use it: `skillPhaseDeclarationError` (phase-sequence rule), `resolveNamedPhase` `phase-skill-mismatch` (validate-phase-sequence), `skill-not-allowed-in-phase` (validate-handoff-schema).
- **D4** — Admission sites take the predicate: `skillPhaseDeclarationError`, `resolveNamedPhase`, `skillMatches` in `resolveBlueprintPhase` (already matches `repairs_with` verbatim — the predicate adds the normalization and the formatter rewrites the refusal), `resolveHandoffPhaseDetailed` skill filter, `resolveExplicitPhaseIdentity` skill check, and checkpoint-gate's named-phase lookup.
- **D5** — Checkpoint gate: when the handoff names a phase, look it up across the whole phase list with `phaseAdmitsSkill` (plus scope equality when `handoff.scope` is given) before the priority loop. The loop, its duplicate-skill count, and skill-only matching stay `phase.skill` and run only when no phase is named or none matches. This is the design correction: priority 3 stops at the batch skill's own earlier phase before priority 1 can see the gate phase (checkpoint-gate.ts:119-144).
- **D6** — Open for the plan (resolved): `validateResolvedTarget`'s consumers — slot position and `currentPhaseDoneLogPath` — use only `target.phaseIndex` and phase names; nothing assumes `phase.skill === requestedSkill`. `resolveHandoffRouteEntries` callers (`context-embed`, `parallel-execution`, `deliverable-verification`, `shared-promotion`, `log-facts`) read only `.route`/`.entries` from the resolved phase; none uses phase name/scope/actor. `phase-route-required` for a non-batch `repairs_with` skill without `route` is correct and dead in practice: all `repairs_with` targets are batch skills (no `routes:`), and the one non-batch owner (`dev-build-astro`, `component` kind) dispatches `mode: 'direct'` handoffs that skip these guards.
- **D7** — No changes to `posttool-core.ts` `getMatchedPhaseIndex` or `advance-phase.ts` (locked). `phaseRequest` in `enforcement/rules/phase-sequence.ts` is unchanged: the canonical target for a `content-verify` repair resolves the gate phase, and slot position passes because the gate is current during repairs.

## Read-first

- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase`, `normalizePhase`, `computePhaseSlots`)
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` (`skillPhaseDeclarationError`, `phaseRequest`)
- `.claude/hooks/validation/validate-phase-sequence.ts` (`resolveNamedPhase`, `resolveScopedPhase`, `resolveSkillPhase`)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`resolveBlueprintPhase`, `validateRouteContracts`)
- `.claude/hooks/infrastructure/handoff-route.ts` (`resolveHandoffPhaseDetailed`, `resolveHandoffRouteEntries`)
- `.claude/hooks/infrastructure/handoff-resolver.ts` (`resolveExplicitPhaseIdentity`, draft route copy ~line 1098)
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` (priority loop)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`resolveRouteEntries`)
- `.claude/hooks/posttool/skill-completion.ts` (`resolveDispatchRoute`, `gateBindingMatches`)
- `.claude/skills/_shared/scripts/context-build.ts` (`resolveRouteName` ~line 155)
- `.claude/skills/_shared/scripts/batch-lane.ts` (`repair` ~line 415) and `batch-size-fit.ts` (`batchHandoffJson`)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/workspaces/website/blueprints/local-business-website.md`
- Tests: `.claude/hooks/tests/{slot-dispatch,checkpoint-skip,validate-phase-sequence,handoff-route,handoff-resolver,phase-advance-decisions,posttool-progression,gate-route-binding,batch-lane-fixtures}.test.ts`, harness `temp-project-root.ts`, `scratch-repo.ts`

## Interfaces

```ts
// phase-actor.ts
export function phaseAdmitsSkill(phase: ParsedPhase, skill: string | null | undefined): boolean;
export function phaseRouteForSkill(phase: ParsedPhase, skill: string | null | undefined): string | undefined;
export function formatPhaseSkillRefusal(phase: ParsedPhase): string; // "uses X (repairs_with Y)"
```

## Units and waves

- **W1U1** — owns `.claude/hooks/infrastructure/phase-actor.ts` + `.claude/hooks/tests/phase-actor.test.ts`. Predicate, route helper, formatter, `repairs_with` lowercase. Prerequisite: none.
- **W2U1** — owns `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` + tests `validate-phase-sequence.test.ts`, `validate-handoff-schema.test.ts`. Prerequisite: W1U1 exports. Covers criteria 2, 3, 6 (schema + rule call sites).
- **W2U2** — owns `.claude/hooks/infrastructure/handoff-route.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/skills/_shared/scripts/context-build.ts` + tests `handoff-route.test.ts`, `gate-route-binding.test.ts`. Covers criterion 7. Prerequisite: W1U1 exports.
- **W2U3** — owns `.claude/hooks/infrastructure/handoff-resolver.ts` + `handoff-resolver.test.ts`. Covers criterion 5. Prerequisite: W1U1 exports.
- **W2U4** — owns new test file `.claude/hooks/tests/repair-skill-admission.test.ts` (scratch-repo pretool spawn harness over real `satellite-network-v2` and `local-business-website` blueprints) + `posttool-progression.test.ts` additions (criterion 8). Covers criteria 1, 2 (hook entry), 6 (checkpoint gate), 8. Prerequisite: W1U1 exports. Shared test resource: none disjoint from other units; its scratch repo is its own.
- **W3U1** — docs/checksum pass if required (none expected — see checklist). Prerequisite: W2 units.

Wave 1: U1. Wave 2: U1, U2, U3, U4 — wait, waves cap at 3. Reorganize: Wave 2 = W2U1 (admission guards), W2U2 (route readers), W2U3 (drafter). Wave 3 = W2U4 (integration tests only, disjoint paths).

Docs checklist: `orchestrator/parallel.md` Repair Lane already documents `batch-lane.ts repair` dispatching to the gate phase's `repairs_with` — the behavior this leaf enables, so it names the fixed flow, no stale claim found; `orchestrator.md`/`invoke-contract.md` describe the lane generically. One line: no agent or human doc is affected.

## Criteria → proof mapping

Each criterion lists the test file, the assertion boundary, and the `akrogon run-check` command. Baseline expectation recorded after running.

### C1 — batch-lane repair handoff admitted through a slot at `content-verify`

Test: `repair-skill-admission.test.ts` — in a `createScratchRepo` root with `TAMDOMA_TEST_SPEC_ROOT` pointing inside it: copy `seo` workspace manifest + `satellite-network-v2.md`, write `.spec/workspaces/seo/orchestrator/state.md` at `content-verify` (its phase index) with `phase_entered_at`; write a gate handoff `{id, outputs.log_path}` + DONE gate log; write a repairs envelope (`blueprint: seo/satellite-network-v2`, `gate_handoff_id` matching, one `paragraphs` repair entry); run `bun .claude/skills/_shared/scripts/batch-lane.ts repair` with `<phase>=content-verify <skill>=write-satellite-batch` inside the scratch root's `.temp`; then spawn `pretool-skill.ts` with `tool_input: {skill: 'meta-batch-slot-6', args: <emitted handoff path>}` (sonnet-group slot matching the worker pin, no transcript so guard/version checks skip). Assert exit 0. Baseline (red): exit 2 with `Unknown phase "content-verify" for skill write-satellite-batch`.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/repair-skill-admission.test.ts -t "content-verify"`. Observation: hook exit code and stderr. Failure caught: dispatch blocked end-to-end as #317 reports. Size: seconds. Rerun: any change to admission rules or `batch-lane.ts` emit shape.

### C2 — own-skill admitted; foreign skill refused naming both admitted skills; unknown phase refused

Tests: (a) `repair-skill-admission.test.ts` — same fixture as C1 but handoff `skill: write-satellite-content` (own skill, batch-lane emit is per-skill: rerun `batch-lane.ts repair` with `<skill>=write-satellite-content`? No — `batch-lane repair` requires the skill's `batch:` block for `workerPoolCapacity`; write-satellite-content has no `batch:`. Instead: craft the handoff JSON directly in the same shape as `batchHandoffJson` output, `skill: write-satellite-content`, and assert pretool admits it); (b) same spawn with `skill: test-rendered-satellite-batch` (a batch skill not admitted to `content-verify`) asserts exit 2 with stderr naming `write-satellite-content` and `write-satellite-batch`; (c) `validate-handoff-schema.test.ts` new case: a `content-verify` blueprint-mode handoff with `skill:` naming neither admitted skill pushes `skill-not-allowed-in-phase` naming both; a `skill: write-satellite-content` control still resolves; a `phase: no-such` handoff still gets `phase-not-in-blueprint`.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/repair-skill-admission.test.ts -t "admission"` and `bun test --timeout=30000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "skill-not-allowed"`. Observation: block messages and resolved-phase status. Baseline: (b) red on missing `repairs_with` naming; (c) the `skill-not-allowed-in-phase` message lacks `repairs_with` (formatter absent).

### C3 — phase-less handoff resolves the batch skill to its own phase only

Test: `validate-phase-sequence.test.ts` addition in `phase-sequence-done-log` style: workspace `seo/satellite-network-v2`, state at `content-writing`, `validatePhaseSequence({skillName: 'write-satellite-batch'})` (no phaseName) resolves `content-writing`, and `resolveCanonicalPhaseTarget({skillName: 'write-satellite-batch', phaseName: undefined})` never lands on `content-verify`. Green at baseline (regression pin), stays green.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/validate-phase-sequence.test.ts -t "skill-only"`. Observation: resolved target phase name. Failure caught: `repairs_with` widening skill-only inference. Size: seconds. Rerun: predicate or inference change.

### C4 — mixed-case `repairs_with` admits the lowercase skill

Test: `phase-actor.test.ts` addition: parse a fixture blueprint phase with `repairs_with: Write-Satellite-Batch` and assert `ParsedPhase.repairs_with === 'write-satellite-batch'` plus `phaseAdmitsSkill(phase, 'write-satellite-batch') === true`. Baseline red (no predicate; `repairs_with` unlowered).
Command: `bun test --timeout=30000 ./.claude/hooks/tests/phase-actor.test.ts -t "repairs_with"`. Observation: parsed field and predicate. Failure caught: case-sensitive admission of #318-class data. Size: seconds. Rerun: normalizePhase or predicate change.

### C5 — draft admits repair identity, inherits no gate route; own skill still inherits

Test: `handoff-resolver.test.ts` addition: `setBlueprintState('seo/satellite-network-v2', 'content-verify')`, `draft({skillName: 'write-satellite-batch', mode: 'blueprint', blueprint: 'satellite-network-v2' wait — qualified 'seo/satellite-network-v2', phase: 'content-verify', manifest: {required: []}, dependencyRegistry})` returns a draft handoff carrying `phase: 'content-verify'` and `route === undefined`; `draft({skillName: 'write-satellite-content', ..., phase: 'content-verify'})` carries `route: 'verify'`; and a `route` supplied via overlay survives.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/handoff-resolver.test.ts -t "repair"`. Observation: thrown `Handoff phase identity contradiction` (baseline red) vs `draft_handoff.route`. Failure caught: drafter still contradicting the admission the guards now allow, or leaking the gate's `verify` route into a repair dispatch. Size: seconds. Rerun: drafter identity or route-copy change.

### C6 — checkpoint gate judges the named gate phase's slot

Test: `repair-skill-admission.test.ts` — scratch root with `website` workspace manifest + `local-business-website.md`: (a) seed `checkpoint_gate` hook state for `information-architecture` (or a synthetic pending gate at an earlier checkpoint phase) and spawn pretool with a `dev-assemble-batch` repair handoff naming `site-client-review` — assert exit 2 naming `checkpoint`; (b) seed the gate at `site-client-review` itself (`phaseIndex` = its index) and run the same spawn — assert the checkpoint rule admits (dispatch proceeds past checkpoint-gate; assertion is on the block not being `checkpoint-gate`, with the whole spawn admitted).
Command: `bun test --timeout=30000 ./.claude/hooks/tests/repair-skill-admission.test.ts -t "checkpoint"`. Observation: pretool exit and block code `checkpoint-gate`. Baseline red: (a) blocks with `Unknown phase ... phase-sequence` instead (wrong gate); (b) blocks `Unknown phase`. Failure caught: repair admitted past a pending checkpoint or refused at the checkpoint's own gate. Size: seconds. Rerun: checkpoint-gate match-order change.

### C7 — repair dispatch resolves no route from the gate phase

Tests: (a) `handoff-route.test.ts` addition: `resolveHandoffRouteEntries(repairCarrier, 'write-satellite-batch', dupRoot)` on a fixture phase with `route:` + `repairs_with:` returns `{route: null, entries: []}` while the own-skill call returns the phase route; explicit `route` override on the repair handoff is used. (b) `gate-route-binding.test.ts` addition: extend `test-bp` blueprint with a `gate-phase` carrying `route: build`, `repairs_with: test-repair-batch`; complete a `test-repair-batch` dispatch naming `gate-phase` with no `route` — assert the `routes: ['build']`-bound gate does NOT run (dispatchRoute null) and an explicit `route` handoff is used per existing binding rules.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/handoff-route.test.ts -t "route"` and `bun test --timeout=30000 ./.claude/hooks/tests/gate-route-binding.test.ts -t "repair"`. Observation: resolved `{route, entries}` and gate marker files absent. Baseline: (a) red only in part — route resolves for admitted `repairs_with` skill post-D4 but pre-helper the gate route leaks: the red half asserts `route === null` for the repair skill. (b) red: gate would run on leaked `build` route. Failure caught: verification-gate disposition changed for repair completions. Size: seconds. Rerun: route-resolution change.

### C8 — repair completion changes no phase/checkpoint state

Test: `posttool-progression.test.ts` addition: `processProgression` ctx with `skillName: 'repair-batch'` (≠ phase skill), `phaseName`/`phaseIndex` of a `repairs_with` phase — assert `matchedIdx === -1` path: state.md bytes unchanged, no `checkpoint_gate`, no `cohort_tracker`, no `step_commits`. Include a `site-client-review`-shaped phase (`checkpoint: true, repairs_with: 'dev-assemble-batch'`) asserting the same: a repair completion does not arm the checkpoint's gate nor advance.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/posttool-progression.test.ts -t "repair"`. Observation: state file bytes and hook-state keys. Green at baseline (primary-only match holds), stays green — regression pin for the locked `getMatchedPhaseIndex` decision. Failure caught: repair completion advancing or arming the gate. Size: seconds. Rerun: posttool attribution change.

### C9 — `--gate-handoff` advances on a clean rerun, refuses the original failing run

Proven by existing tests (no new test): `phase-advance-decisions.test.ts` `decide advances a gate phase on a clean bound repairs.json` (later rerun, `repairs: []` → advanced) and `decide refuses a gate close when the bound repairs list is non-empty` (original run's non-empty envelope → refused), both at `advance-phase.ts`'s real `decide()` over seeded records. `advance-phase.ts` is unchanged by decision; these are the leaf's own existing tests for the criterion's observable.
Command: `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-decisions.test.ts -t "repairs.json"`. Observation: `decide()` status `advanced`/`refused` + `currentPhaseIndex`. Green at baseline and after. Size: seconds. Rerun: gate-close logic change.

## Verification at implementation end

- `bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/repair-skill-admission.test.ts ./.claude/hooks/tests/phase-actor.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/handoff-route.test.ts ./.claude/hooks/tests/gate-route-binding.test.ts ./.claude/hooks/tests/posttool-progression.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts` — proof-command correction recorded in `implementation/report.md` under the plan.synthesis rule: the original command omitted `--isolate` and is red on process-shared workspace/spec-root state, a cause outside the leaf; the corrected command runs the identical nine-file case scope under the configured `hooks:selftest` runner semantics.
- `bun run hooks:typecheck` (hooks tsconfig covers edited sources; tests are outside the checked set).

## Recorded red evidence

Filled in during plan.synthesis before the test commit.

| Criterion | Test | Command result at base |
|---|---|---|
| C1 | repair-skill-admission.test.ts content-verify slot dispatch | (recorded below) |
| C2 | same file: foreign-skill refusal + schema refusal message | (recorded below) |
| C3 | validate-phase-sequence.test.ts skill-only repair | (recorded below) |
| C4 | phase-actor.test.ts repairs_with lowercase | (recorded below) |
| C5 | handoff-resolver.test.ts repair draft | (recorded below) |
| C6 | repair-skill-admission.test.ts checkpoint gate | (recorded below) |
| C7 | handoff-route.test.ts + gate-route-binding.test.ts route | (recorded below) |
| C8 | posttool-progression.test.ts repair completion | (recorded below) |
| C9 | phase-advance-decisions.test.ts gate close (existing) | green at base |
