# Plan: network-deploy-route

## Decisions

- D1: Add `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md` as the receiving subroutine for the new `per-network` route. Frontmatter: `name: per-network`, `parent_skill: dev-cf-pages-deploy`, `inputs.required` = `deploy_mode` enum `[satellite-network]` only; `inputs.variants[deploy_mode=satellite-network].required` = `network_config_path` (path), `ledger_path` (path), `network_root` (path, `path_class: workspace-artifact-root`); `inputs.optional` = `dry_run` (boolean), `skip_liveness_check` (boolean), `deploy_at_planned` (string). Per-site and per-pitch manifests are unchanged, so their `deploy_mode` enums stay `[satellite, pitch]`. Answers design open question "which generated files need regeneration": none — `skill-registry` scans SKILL.md/subroutine files live and `.claude/hooks/checksums.json` does not exist in this checkout (no `generate-checksums.ts`). Mirrors `per-site.md` shape: required enum + optional network knobs + one variant.
- D2: `.claude/skills/dev-cf-pages-deploy/SKILL.md` `routes:` gains `per-network: [phases/per-network]`, `default` stays `[phases/per-site]`, `per-pitch` stays `[phases/per-pitch]`. The Subroutines catalog table gains a `phases/per-network` row (scan-skill-shape `catalog_presence`/`surjection` is report-only but criterion 4 requires every route/subroutine enumeration to name it).
- D3: `.claude/workspaces/seo/blueprints/satellite-network-v2.md` phase `network-deploy` sets `route: per-network` (replacing `route: default`), keeping `inputs.deploy_mode: satellite-network` and `checkpoint: false`. Answers design open question "does `phase.route` select the SKILL.md route of the same name": yes — `phaseRouteForSkill` (phase-actor.ts:217) returns `phase.route` for the phase's own skill and `resolveRouteEntries` (subroutine-registry.ts:163-167) indexes `skill.routes[route]`.
- D4: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `expectedPhasesV2` `network-deploy` entry gains `route: 'per-network'` (it currently pins `route: 'default'`). This fixture is an owned expectation update for a changed surface, not a false expectation — field order in `normalizePhase` must be preserved (name, skill, route, checkpoint, actor, ...).
- D5: `.claude/hooks/tests/validate-handoff-schema.test.ts` `LEAF_DECLARED_INPUTS` gains `{ skill: 'dev-cf-pages-deploy', entry: 'phases/per-network', required: ['deploy_mode', 'network_config_path', 'ledger_path', 'network_root'], optional: ['dry_run', 'skip_liveness_check', 'deploy_at_planned'] }` and `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` gains `'dev-cf-pages-deploy/phases/per-network.inputs.variants[deploy_mode=satellite-network].network_root'`. Both rows land in the test commit (new code, not assertion edits).
- D6: Docs naming routes/satellite-network inputs: SKILL.md fallback line ("When the resolved route carries no entries...") is extended to name `phases/per-network` for `satellite-network`, and `kit/quickref.md` already names the satellite-network inputs — add the `per-network` route name to its satellite-network line if it does not already. Criterion 4 is agent-judged; the implementing pass records the grep used.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-site.md`, `per-pitch.md` — manifest template for the new file.
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` — `routes:` map, variant inputs, Subroutines catalog.
- `.claude/hooks/infrastructure/subroutine-registry.ts:155-176, 294-308` — `resolveRouteEntries`, `resolveReceivingManifest` (route's first entry supplies the manifest).
- `.claude/hooks/infrastructure/phase-actor.ts:217` — `phaseRouteForSkill`.
- `.claude/hooks/validation/validate-handoff-schema.ts:721-745, 856-861, 1213-1255` — `activeVariantInputs`, `validateEnumInput` (`expected one of [...]`), `validateRouteContracts`.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `network-deploy` phase.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:55-73` — `expectedPhasesV2`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts:2704-2760, 3137+, 4027-4178` — `createPlaceholder`, `makePagesDeployHandoff`, `LEAF_DECLARED_INPUTS`, `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS`.
- `learnings/LESSONS.md` 2026-09-12 (routed subroutine manifests replace the skill manifest), 2026-09-13 (`bun test` needs `./` prefix), 2026-09-26 (`--isolate` is the authoritative run).

## Interfaces

- `resolveReceivingManifest('dev-cf-pages-deploy', 'per-network')` → `per-network.md` `inputs:` (route first entry).
- `validateHandoffSchema(handoff, 'dev-cf-pages-deploy', context)` → `{ valid, errors, warnings }`; enum refusal text `Invalid value for input deploy_mode: expected one of [satellite-network], got satellite`; missing receiver file → `RECEIVING_CONTRACT_UNLOADABLE` naming `phases/per-network`.
- `parseBlueprintPhases('seo/satellite-network-v2')` → `ParsedPhase[]` incl. `network-deploy` with `route`; `resolveRouteEntries('dev-cf-pages-deploy', phase)` → `{ route: 'per-network', entries: ['phases/per-network'] }`.
- `createHandoffValidationContext(() => resolvedEffectivePhases('seo/satellite-network-v2', phases))` — injected blueprint phase context (no seeded state needed for the phase; `activeWorkspace()` still needs `writeBlueprintState`/`writeActiveWorkspaceState` for `network_root` path-class).
- `run-network.ts` keeps its existing `phases/per-network` halt stage — now names a real subroutine; no script change.

## Criterion proofs

| # | Criterion | Proof (command) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Validator admits `dev-cf-pages-deploy` on route `per-network` with `deploy_mode: satellite-network` + network inputs; before the change the blueprint's network-deploy handoff is refused `expected one of [satellite, pitch], got satellite-network`. | `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — new test `network-deploy phase route selects the per-network receiver and admits the satellite-network handoff`: validates a blueprint-mode handoff `{mode:'blueprint', blueprint:'seo/satellite-network-v2', phase:'network-deploy', skill:'dev-cf-pages-deploy', inputs:{deploy_mode:'satellite-network', network_config_path, ledger_path, network_root}}` against `createHandoffValidationContext(resolvedEffectivePhases('seo/satellite-network-v2', parseBlueprintPhases))`; asserts `valid` true. RED before the change: on base the phase resolves route `default` → `phases/per-site` manifest → error `expected one of [satellite, pitch], got satellite-network` (criterion's named refusal). | seconds | Run when the subroutine manifest, SKILL.md routes, or the blueprint phase route changes. |
| 2 | `per-network` with `deploy_mode: satellite` is refused; `default`/`per-site` with `deploy_mode: satellite` is still admitted. | Same command — two cases: (a) `{mode:'direct', route:'per-network', deploy_mode:'satellite', site_id, site_root, network_config_path, ledger_path}` asserts `valid:false` and the `[satellite-network]` enum message — RED at base via `phase-route-unknown` (route absent); (b) `{mode:'direct', route:'default', deploy_mode:'satellite', site_id, site_root, network_config_path, ledger_path}` asserts `valid:true` — stays green at base (preserved behavior; guarded by (a)'s red and by T1's route-resolution red). | seconds | Same as above. |
| 3 | `satellite-network-v2` `network-deploy` resolves dispatch to `phases/per-network` through existing phase-route resolution. | Same command — test `network-deploy phase resolves route per-network to phases/per-network`: `parseBlueprintPhases('seo/satellite-network-v2')` → phase `network-deploy`; `resolveRouteEntries('dev-cf-pages-deploy', phase)` → `{route:'per-network', entries:['phases/per-network']}`. RED at base: `route:'default'` → entries `['phases/per-site']`. The blueprint fixture also guards: `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` (`test:satellite-network-blueprint`) pins `network-deploy` `route:'per-network'` in `expectedPhasesV2` (updated by D4). | seconds | Same as above. |
| 4 | Every document in the skill enumerating its routes or the satellite-network inputs names the new route/subroutine (agent-judged, grep recorded in report). | Implementation pass greps `routes\|per-network\|per-site\|satellite-network` over `.claude/skills/dev-cf-pages-deploy/` and judges each enumeration; records the grep in `implementation/report.md`. No automated test — criterion is agent-judged by its text. SKILL.md `routes:` + Subroutines table row are mechanical checks already covered by scan-skill-shape `catalog_presence`/`surjection` (report-only) and by T1's manifest resolution. | seconds | Re-judge when the skill's doc set changes. |

Every checked condition traced: the enum conditions (criteria 1, 2a) fail at validateHandoffSchema — the same step where the receiving manifest is resolved, shown red at base. The route-resolution condition (criterion 3) fails at `resolveRouteEntries` on the real parsed phase — shown red at base (`default` → `per-site`). Criterion 2b's preservation is proven by a currently-green assertion whose guard is (a)'s red — a deliberate break (satellite admitted on `per-network`) fails (a). No time-dependent expectations; no model/outside stage, so no recorded-output rerun trigger is needed.

## Recorded red output (base, before product code)

- `check network-deploy-route-tests: 1` — `network-deploy phase route resolves to the per-network receiver`: `Expected: "per-network" Received: "default"`; `network-deploy blueprint handoff with deploy_mode satellite-network is admitted`: errors contain `expected one of [satellite, pitch], got satellite-network` (criterion 1's named refusal).
- `check network-deploy-route-per-site-kept-2: 1` — `route per-network refuses deploy_mode satellite...`: `phase-route-unknown: route per-network is not declared in dev-cf-pages-deploy routes (declared: default, per-pitch)` (route absent at base; post-change the same case hits the `[satellite-network]` enum instead).
- `check leaf-declared-inputs: 1` — `dev-cf-pages-deploy/phases/per-network: manifest should resolve` → false (file absent).
- `check artifact-root-bindings: 1` — bindings set missing `dev-cf-pages-deploy/phases/per-network.inputs.variants[deploy_mode=satellite-network].network_root`.
- `check blueprint-fixture-red: 1` — `blueprint-v2-frontmatter` FAIL (expectedPhasesV2 wants `route: per-network`, blueprint still `default`).

## Test commit (before product code)

`./.claude/hooks/tests/validate-handoff-schema.test.ts` — add a `network-deploy-route` describe in `handoff-schema-subroutine-contracts` (or adjacent block) with the three criterion cases plus the `LEAF_DECLARED_INPUTS`/`EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` rows (D5). Red output recorded beside each criterion before the test commit. Trailer `Test-Change:` per touched test path.

## Waves

- Wave 1 — U1 (serial-solo, the only unit): create `subroutines/phases/per-network.md` (D1), edit SKILL.md `routes:` + catalog row + fallback line (D2), blueprint `network-deploy` `route: per-network` (D3), `expectedPhasesV2` route (D4), `kit/quickref.md` route naming if needed (D6). Owned paths: `.claude/skills/dev-cf-pages-deploy/{SKILL.md,kit/quickref.md,subroutines/phases/per-network.md}`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. One wave, one unit → serial-solo; implement-issue has A implement directly.

## Human doc

- No human-facing doc affected; all edits are agent surfaces (skill manifest/subroutine/kit/quickref, blueprint, hook test, workflow fixture). `.claude/skills/dev-cf-pages-deploy/SKILL.md`, `kit/quickref.md` are the only agent docs updated.

## Verification

- `akrogon run-check --name handoff-schema -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `akrogon run-check --name satellite-network-blueprint -- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `akrogon run-check --name cheap -- ...` (configured `checks.cheap`) covers `skills:scan`, `contracts:verify`, `skills:typecheck`.
