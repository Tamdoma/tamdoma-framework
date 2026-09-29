# Design: inserted-phase-context

## Binding decisions, verbatim
- Chart split, operator 2026-09-29, answer "5a": "Chart 1, `extension-routing`, is a small framework fix. Without it, the EmDash steps can't load their instructions. Chart 2, `emdash-cms`, is the main project and starts after chart 1." Foreclosed: one combined chart.
- Excluded here: every `emdash-cms` runtime-shape decision (cache, conversion, attach point, first admin). This leaf changes route resolution only.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, current interpretation: no auth, backend or secrets are touched. "No vanity tests" and "mandatory negative and edge-case tests" apply: the new test must fail on today's code and the negative cases in done-criterion 3 are required. The end-to-end verification is a real inject-context invocation on fixture state, not a mocked resolver.

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/scripts/inject-context.ts` (`buildContext` `resolveRouteName`, currently lines 129-140).
- `.claude/hooks/infrastructure/handoff-route.ts`: export one lookup returning a discriminated result, `resolved` with the phase or `unavailable` / `blueprint-mismatch` / `not-found` / `ambiguous` with the reason. `resolveHandoffPhase` becomes a wrapper mapping every non-resolved case to `null`, so `resolveHandoffRouteEntries` is unchanged. inject-context imports it (`batch-lane.ts` already imports `hooks/infrastructure`, so the direction is allowed) and fails with the reason, naming phase and blueprint. (C)
- `.claude/hooks/infrastructure/phase-actor.ts` only to let the effective-phase read take an explicit repository root. (A)
- `.claude/hooks/tests/inject-context.test.ts` and any fixture it needs under `.claude/hooks/tests/`.

Interface: route resolution order stays as documented in `.claude/workflow/orchestrator/handoff-schema.md:100`: explicit `route-name` argument, then `handoff.route`, then the handoff's `blueprint` + `phase` (+ `scope`) against the phase record's `route:`, then `default`. Only the phase source changes, from raw blueprint phases to `readEffectivePhases()` (`hooks/infrastructure/phase-actor.ts:510`), which composes baseline and selected extension phases (`composeEffectivePhases`, `phase-actor.ts:412-439`).

Constraints:
- Repository root: inject-context derives its root from the script path and ignores cwd and `CLAUDE_PROJECT_DIR` (`inject-context.ts:15-16,74-79`). `readEffectivePhaseSnapshot` reads blueprints and the extension registry through `repoRoot()`, which prefers `CLAUDE_PROJECT_DIR`, then cwd (`repo-paths/index.ts:41-60`, `phase-actor.ts:496-506`). The shared lookup must use the injector's script-derived root for blueprint, extension and skill reads, so another repository's phases never mix with this repository's skills. (B)
- Spec root: both sides read `TEST_SPEC_ROOT_ENV` (`repo-paths/index.ts:94-96`). `specPath` resolves workspace-scoped state: `activeWorkspace()` reads `workspace:` from the root `orchestrator/state.md`, then state lives under `workspaces/<name>/orchestrator/state.md` (`paths.ts:159-186,203-208`). Fixtures either omit `workspace:` and write state at the spec root, or set it and write the workspace state. (B,C)
- Skill match: `handoff-route.ts:32` matches `candidate.skill`. inject-context passes the argv skill name, falling back to `handoff.skill` only when argv is absent, as `handoff-route.ts:45` does. (B,C)
- Mode: the lookup requires `mode: blueprint` (`handoff-route.ts:24`), which today's inject-context never checks. A handoff with `blueprint` but another mode now fails instead of resolving. (C)
- When effective phases are unavailable or the blueprint differs from the handoff, fail loudly with the reason. Do not fall back to raw blueprint phases. (A)

Exclusions: extension schema or documentation changes (the unused phase `subroutines:` list, `extension.schema.yaml:102`), `meta-create-extension` test-path citation, batch-worker routing (`inject-context.ts:157-177`), and any orchestrator change to write `route` into handoffs.

Dependencies: none.
