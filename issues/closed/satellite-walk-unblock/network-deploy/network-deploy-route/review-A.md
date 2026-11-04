# Review A: network-deploy-route

Base: `9699844869`. Reviewed head: `1a23e50f95` (two commits: `4d4d94a60` test commit, `1a23e50f95` product commit).

## Scope checked

Whole initial diff `origin/main...HEAD`: `subroutines/phases/per-network.md` (new), `SKILL.md`, `kit/quickref.md`, `satellite-network-v2.md`, `test-satellite-network-blueprint.ts`, `validate-handoff-schema.test.ts`.

## Findings

### Done-criteria

1. Validator admits `dev-cf-pages-deploy` on `per-network` with `deploy_mode: satellite-network`. Proven by `network-deploy blueprint handoff with deploy_mode satellite-network is admitted` — green on `1a23e50f95` (`check network-deploy-route-green: 0`), recorded red at base naming `expected one of [satellite, pitch], got satellite-network` (`check network-deploy-route-tests: 1`). `per-network.md` declares `deploy_mode` enum `[satellite-network]` plus the four SKILL.md network inputs (`network_config_path`, `ledger_path`, `network_root` variant-required; `dry_run`, `skip_liveness_check`, `deploy_at_planned` optional). Satisfied.
2. `per-network` + `satellite` refused (`expected one of [satellite-network], got satellite`); `default` + `satellite` admitted. Proven by `route per-network refuses deploy_mode satellite while default keeps admitting it` (`check per-network-refusal-green: 0`). Satisfied.
3. `network-deploy` resolves to `phases/per-network` via `phaseRouteForSkill` → `resolveRouteEntries`: blueprint `route: per-network` and SKILL.md `routes.per-network: [phases/per-network]`; test asserts `{route:'per-network', entries:['phases/per-network']}` on the real parsed phase, and the blueprint fixture pins `route:'per-network'` (`check blueprint-fixture-green: 0`). Satisfied.
4. Doc enumeration check (agent-judged): report records the grep; every route/subroutine enumeration (SKILL.md `routes:` map, Subroutines catalog row, fallback line, Process run line, quickref satellite-network line) now names `per-network`; `shutdown.md` enumerates no route list; `data/` recordings hold wrangler `routes: []`, not skill routes. Satisfied.

### Test-Change trailers

Commit `4d4d94a60` cites both touched test paths with reasons (new criterion cases/rows; `expectedPhasesV2` route). Both files match `src/test-files.ts` (tests/ + `.test.` / fixtures-adjacent script under `.claude/workflow/scripts/` — `test-satellite-network-blueprint.ts` is named in `test:satellite-network-blueprint`, a script file under `scripts/` that is not a `tests/` segment path; cited anyway, harmless). The trailer values carry path + reason, matching the parser.

### Other surfaces

- `run-network.ts` keeps `phases/per-network` halt stage; now names a real subroutine — matches design.
- `per-site`/`per-pitch` enums untouched: still `[satellite, pitch]` — matches brief.
- `per-network.md` puts `network_root` in `variants[deploy_mode=satellite-network].required`, matching SKILL.md's satellite-network variant and the expected binding `inputs.variants[deploy_mode=satellite-network].network_root`.
- `expectedPhasesV2` field order preserved; `validateBlueprintV2` green.
- No `AREA.md` in the diff.
- `akrogon verify` green on `1a23e50f95` (all `checks` on a fresh checkout).
- No refresh needed: `git rebase origin/main` reported up to date; base unchanged.

## Verification evidence

- `check network-deploy-route-green: 0` — criterion 1 + 3 tests pass (2 pass, 0 fail).
- `check per-network-refusal-green: 0` — criterion 2 test passes.
- `check manifest-rows-green: 0`, `check artifact-root-green: 0` — D5 manifest rows resolve.
- `check blueprint-fixture-green: 0` — fixture all PASS.
- `akrogon verify leaf 1a23e50f95: green`.
- Base reds recorded in plan.md (all five commands red before product code).

## Verdict: ready

No Fixes, no Nits. Diff is minimal, matches locked design and brief; all four criteria proven on the reviewed head.
