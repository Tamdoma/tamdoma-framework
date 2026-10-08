# Sub-brief 3 report — gate-route-binding U3

Commit: 168a7186ae1d8eef2c73ab364c8f8cc4d83abb52
Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u3

## Changed files and reasons

- `.claude/hooks/posttool/skill-completion.ts` — the gate runner:
  - `runVerificationGates(skill, skillName, handoff, currentPhase, openedAt)`: signature takes `SkillInfo` (registry type carrying `routes`/`batch`) plus `openedAt`; call site passes the already-computed `openedAt` (was :94, now passed at :162).
  - Pre-launch scan over launchable gates (`enabled !== false`, `blocking === true`) carrying `routes`: non-array `routes` or any `phases`/`phase` alongside → `GATE_BINDING_CONFLICT`; any name not a `skill.routes` key → `GATE_ROUTE_UNDECLARED` naming gate and route. Nothing launches on either failure (scan precedes the loop).
  - Dispatch route resolves once, only when a routes-bound gate exists (blueprint resolution reads state.md): `resolveDispatchRoute` mirrors `buildContext resolveRouteName` — blueprint → `resolveHandoffPhaseDetailed(handoff, skillName || handoff.skill)`; non-resolved → unresolved; resolved phase with no route on a non-batch routed skill → unresolved (so it fails even with `handoff.route` set, buildContext parity); else non-empty `handoff.route` wins, else `phase.route`; no blueprint → `handoff.route` or unresolved. Unresolved → `GATE_ROUTE_UNRESOLVED` naming skill, gate list, reason.
  - Per-gate loop: `enabled === false` skip first (before any binding work), then routes match vs legacy phases/phase match (mutually exclusive by the scan).
  - `resolveGateArg(template, binding)` replaces `resolveTemplateValue` (deleted): every `${key}` must bind to `handoff.inputs[key]`, `outputs.log_path`/`deliverable_dir`, or `dist_root`; unbound or empty → `GATE_INPUT_UNBOUND` naming gate, key, arg index (evidence.path: gate + key). The silent `.filter(v => v !== '')` is gone.
  - `${dist_root}` ignores `handoff.inputs.dist_root` entirely: resolves `project_path` from inputs first (unbound → `GATE_INPUT_UNBOUND` key project_path), then `readPublishedBuild(projectPath)` loaded via `createRequire(import.meta.url)` at `resolveInRepo('.claude/skills/dev-build-astro/scripts/lib/dist-dir.js')`, memoized per run. Null record, non-numeric `built_at` (accepts number or ISO string), `built_at < openedAt`, empty `built_root`, or `openedAt === null` → `GATE_DIST_ROOT_FOREIGN_BUILD` naming gate, project_path, window. Value is `record.built_root`.
- `.claude/hooks/tests/gate-route-binding.test.ts` — new; 16 tests on a `createTempProjectRoot` fixture: `test-gate-worker` skill (routes build/source-only), `global` blueprint `test-bp` (build-phase route build, edit-phase route source-only, noroute-phase no route), copied `dist-dir.js`, argv-marking gate scripts, seeded dispatches with controlled `opened_at`.

## Tests run

- `bun test ./.claude/hooks/tests/gate-route-binding.test.ts` — 16 pass, 0 fail.
- `bun run hooks:typecheck` — clean.
- `AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun test ./.claude/hooks/tests/verification-gates.test.ts` — 33 pass, 1 fail (see Unverified criteria).

## Deliberate-break transcript

Break applied: in `resolveGateDistRootUncached`, `handoff.inputs.dist_root` was bound before the record read (input-substitution break) and the `built_at >= openedAt` check plus `built_at` parsing were deleted (window-check break).

```
$ bun test ./.claude/hooks/tests/gate-route-binding.test.ts
(pass) ... blueprint phase route runs bound gates ...
(fail) handoff dist_root input is ignored; absent published record fails GATE_DIST_ROOT_FOREIGN_BUILD
    expect(output).toContain('GATE_DIST_ROOT_FOREIGN_BUILD')
    error: Received value must be an array type, or both received and expected values must be strings.
    (bogus input bound; gate launched, no pending failure)
(pass) published record newer than opened_at binds dist_root argv to built_root
(fail) published record older than opened_at fails GATE_DIST_ROOT_FOREIGN_BUILD
    (stale record bound without window check)
 14 pass / 2 fail
```

Reverted to the committed implementation; rerun: 16 pass, 0 fail.

## Known limitations

- `built_at` is only lower-bounded by `opened_at`; records are not hash-verified (accepted in the plan, same as dist-root-binding).
- `GATE_ROUTE_UNRESOLVED` records `route-unresolved` as gateId when more than one gate is route-bound (the gate list is named inside the output; the record field needs a single id).
- Empty literal args ("") pass through as empty argv entries; only `${key}` placeholders and whole-arg empty resolution were scoped by criterion 4.

## Unverified criteria

- Criterion 8, partial: all existing tests stay green except `verification-gates.test.ts` > `satellite token gate runner selects only per-site-design-system`, which goes red under strict binding: its fixture handoff lacks `inputs.design_system_path`, so the wildcard `token-contrast` gate's arg is unbound → `GATE_INPUT_UNBOUND` instead of `Gate "token-contrast" passed`. Confirmed with A: strict binding applies to all gates (criterion 4 plain text wins); U1 owns the fixture fix in verification-gates.test.ts, expected-red-during-wave, resolves when both commits land on the lane. My worktree leaves that file untouched per the do-not constraint.

