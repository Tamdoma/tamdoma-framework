# Leaf review C: inserted-phase-context

Four disagreements. All other claims check out against the code.

## 1. Done-criterion 2 breaks under constraint "no fallback"
Evidence: `inject-context.test.ts:20-32` runs every case with `TAMDOMA_TEST_SPEC_ROOT` pointing at a temp dir holding only handoff files. `:90-103` (baseline phase) and `:118-127` (unknown phase) have no `orchestrator/state.md`. `phase-actor.ts:472-478` returns `unavailable/missing-state` then, so with design.md:20 both existing tests fail after the change.
Replace brief.md:11 with: "The same test file asserts baseline behavior is unchanged once the spec root holds an `orchestrator/state.md` fixture (`mode: blueprint`, `blueprint: local-business-website`, no `selected_extension_ids`): a baseline phase with `route:` still loads that route, `handoff.route` still overrides it, and the existing tests at `:90` and `:118` are updated to use that fixture."

## 2. Criterion 4 cannot reuse `resolveHandoffPhase` as written
Evidence: `handoff-route.ts:23-38` returns `null` for mode not `blueprint`, unavailable phases, blueprint mismatch, zero matches and ambiguous matches alike. inject-context needs distinct messages (criterion 3, design.md:20). Also `handoff-route.ts:24` requires `mode === 'blueprint'`, which `inject-context.ts:129-140` never checks.
Replace design.md:12 with: "`.claude/hooks/infrastructure/handoff-route.ts`: export one lookup returning a discriminated result (`resolved` with the phase, or `unavailable`/`blueprint-mismatch`/`not-found`/`ambiguous` with the reason). `resolveHandoffPhase` becomes a wrapper mapping every non-resolved case to `null`, keeping `resolveHandoffRouteEntries` unchanged. inject-context imports it (`batch-lane.ts` already imports `hooks/infrastructure`, so the direction is allowed) and fails with the reason, naming phase and blueprint. A handoff with `blueprint` but `mode` other than `blueprint` now fails instead of resolving."

## 3. Skill match needs the argv skill
Evidence: `handoff-route.ts:32` matches `candidate.skill === handoff.skill`. inject-context test handoffs carry no `skill` (`inject-context.test.ts:24`, `:91-96`); the skill arrives as argv (`run(['arch-create-ia', handoff])`). A shared lookup fed the raw handoff returns no match and the baseline test fails.
Replace design.md:19 with: "`handoff-route.ts:32` also matches `candidate.skill`. inject-context passes the argv skill name, falling back to `handoff.skill` only when argv is absent, as `handoff-route.ts:45` does. Fixtures in criterion 1 declare the inserted phase's `skill` equal to the argv skill."

## 4. Spec-root constraint is already settled, fixture layout is not
Evidence: `paths.ts:67` `specPath` -> `:203 workspaceSpecDir` -> `rootSpecDir` -> `repo-paths/index.ts:94-96`, which reads `TEST_SPEC_ROOT_ENV`. Same root as inject-context. But `paths.ts:159-186` `activeWorkspace()` reads `workspace:` from the root `orchestrator/state.md` and then `specPath` resolves under `.spec/workspaces/<name>/`.
Replace design.md:18 with: "Both resolve the spec root from `TEST_SPEC_ROOT_ENV` (`repo-paths/index.ts:94-96`). The test fixture writes `orchestrator/state.md` at the spec root without a `workspace:` key, or writes it under `workspaces/<name>/orchestrator/state.md` and sets `workspace:` at the root."
