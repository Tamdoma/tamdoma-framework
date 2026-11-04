# Report: network-deploy-route

## Changed files

- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md` (new) — receiving subroutine for route `per-network`: `deploy_mode` enum `[satellite-network]`, variant-required `network_config_path`, `ledger_path`, `network_root` (`path_class: workspace-artifact-root`), optional `dry_run`, `skip_liveness_check`, `deploy_at_planned`; procedure runs `scripts/run-network.ts`.
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` — `routes:` gains `per-network: [phases/per-network]`; Subroutines catalog gains a `phases/per-network` row; fallback line now names `phases/per-network`; Process section names `phases/per-network` for `deploy_mode: satellite-network`.
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — satellite-network line names the `per-network` route.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — phase `network-deploy` `route: default` → `route: per-network`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (test commit `4d4d94a60`) — three criterion tests under `handoff-schema-subroutine-contracts`, plus `LEAF_DECLARED_INPUTS` and `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` rows for `phases/per-network`.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (test commit `4d4d94a60`) — `expectedPhasesV2` `network-deploy` `route: 'per-network'`.

Base: `9699844869` (unchanged this pass — rebase reported up to date). Committed head: `1a23e50f95`.

## Done-criterion proofs

1. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "network-deploy"` on `1a23e50f95` → 2 pass 0 fail (`check network-deploy-route-green: 0`, log `implementation/check-network-deploy-route-green-1793516105176-774626.log`). `network-deploy blueprint handoff with deploy_mode satellite-network is admitted` green; recorded red at base showed `expected one of [satellite, pitch], got satellite-network` (`check network-deploy-route-tests: 1`).
2. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "per-network refuses"` on `1a23e50f95` → 1 pass (`check per-network-refusal-green: 0`, log `implementation/check-per-network-refusal-green-1793516110374-781470.log`). `per-network` + `satellite` refused `expected one of [satellite-network], got satellite`; `default` + `satellite` still admitted.
3. Same first log — `network-deploy phase route resolves to the per-network receiver` green (`{route:'per-network', entries:['phases/per-network']}`); `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` → all PASS (`check blueprint-fixture-green: 0`, log `implementation/check-blueprint-fixture-green-1793516115016-785437.log`).
4. Grep used: `grep -rn "routes\|per-site\|per-pitch\|per-network\|satellite-network" .claude/skills/dev-cf-pages-deploy/SKILL.md kit/ subroutines/ data/` — every route/subroutine enumeration now names `per-network`: SKILL.md `routes:` map, Subroutines catalog row, fallback line, Process run line, quickref satellite-network line. `subroutines/phases/shutdown.md` enumerates no route list (explicitly "no agent route"); `data/` recordings carry only wrangler `routes: []` fields, not skill routes. No stale `per-site`-only enumeration remains.

## Checks

- `akrogon verify` on `1a23e50f95` → `verify leaf 1a23e50f952d2556efe00719da8de957165eaf57: green` (full `checks` set on a fresh checkout).
- Targeted: `check network-deploy-route-green: 0`, `check per-network-refusal-green: 0`, `check manifest-rows-green: 0`, `check artifact-root-green: 0`, `check blueprint-fixture-green: 0`.

## Limitations

None. All four done-criteria proven on the committed head. No env, grants, or outside stage involved.
