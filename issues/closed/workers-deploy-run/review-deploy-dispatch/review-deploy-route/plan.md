# Plan: review-deploy-route

Source of truth: `brief.md` + `design.md` in this folder (debate `no`; direct synthesis). All owned code is in the worktree `/home/ivan/.akrogon/worktrees/framework/review-deploy-route` on branch `review-deploy-route`.

## Read-first

- `design.md` (this folder) — chart bindings 1a and 2c (verbatim), the 2026-10-16 fixture finding, leaf architecture.
- `brief.md` (this folder) — four done-criteria.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `routes:` map (`:160-170`), skill-level `deploy_action` enum (`:17-20`), Subroutines catalog.
- `.claude/skills/dev-cf-workers-deploy/subroutines/{prep/emit-deploy-config.md,phases/bring-up.md,phases/go-live.md}` — frontmatter `inputs.required[deploy_action]` at `:6-13` in each; `phases/review-deploy.md` frontmatter (`:1-25`) declares no `deploy_action` today.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` (`:1319-1339`), `validateRouteContracts` (`:1523-1558`), `validateEnumInput` (`:972-976`), `manifestInputsToValidate`/`validateManifestInput` (`:825-839`, `:995-1021`), `activeVariantInputs` (`:810-823`).
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries` (`:155-166`), `loadSubroutineInputs` (`:168-`).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `handoff-schema-subroutine-contracts` block (starts `:2942`, mirror `copyClaudeMirror` at `:85-110`, `beforeAll` at `:3765`); fixture helpers `deployHandoff` `:1943-1965`, `prepDeployHandoff` `:1967-1976`; canonical loop `:2813-2816`; Cloudflare prep test `:2829-2836`; existing `phase-route-unknown` cases `:4141, :4191`.
- `.claude/workspaces/website/blueprints/local-business-website.md` — site-client-review prose `:1203` (first pass), `:1205` (fix loop); phase YAML `:229-234` keeps `route: bring-up`.
- `.claude/workflow/scripts/contracts-verify.ts` — `checkPhaseRoutes` (`:841-852`) reads every blueprint YAML phase `route:` against live skill routes.
- `learnings/LESSONS.md` — `bun test <path>` needs the `./` prefix (2026-09-13); fixture pins need process-level workspace state, not env juggling (2026-10-10).

## Decisions

- **D1 — Route declaration.** `SKILL.md` `routes:` gains `review-deploy: [phases/review-deploy]` and loses `default`. Order: `prep`, `bring-up`, `review-deploy`, `go-live` (action order; `default` sat first today). The skill-level `inputs.required[deploy_action]` enum keeps all four values. The SKILL.md body fallback sentence ("resolved route carries no entries → map `deploy_action`") stays: it only fires for entry-less routes and deleting it belongs to the shared-contracts step-checks leaf (design exclusions).
- **D2 — Action pinning at the entry manifest.** Each routed subroutine doc narrows `inputs.required[deploy_action]` to its own value: `prep/emit-deploy-config.md` → `[prep]`, `phases/bring-up.md` → `[bring_up]`, `phases/go-live.md` → `[go_live]`. `phases/review-deploy.md` gains the same `required` entry shape (`key: deploy_action`, `type: enum`, `values: [review_deploy]`, same description) at the top of `inputs.required`, keeping its existing indent style. `variants.when` blocks are untouched. Verified live: `resolveEffectiveInputManifest` maps each resolved route entry to `loadSubroutineInputs(...) || skillManifest`, so a routed entry's narrowed enum is exactly what `validateManifestInput` checks — no skill-manifest merge dilutes it (design "Open for the plan" 2c → resolved, mechanism confirmed at `validate-handoff-schema.ts:1324-1339`).
- **D3 — Unrouted subroutines stay four-wide.** `prep/resolve-deploy-target.md` and `validation/preflight.md` keep `[prep, bring_up, review_deploy, go_live]`: they are in no route's entry list, so their `inputs` never form the effective manifest at admission. Narrowing them adds no refusal power; leaving them matches the 2c binding's named file list.
- **D4 — Blueprint prose.** `local-business-website.md`: the first-pass sentence (`:1203`) names `route: review-deploy`, `inputs.deploy_action: review_deploy`, `affected_files: []`; the fix-loop sentence (`:1205`) names `route: review-deploy`, `inputs.deploy_action: review_deploy`, `affected_files` (the repaired source paths). The `deployment-bringup` phase's YAML `route: bring-up` is unchanged — the dispatch sentences override at handoff level.
- **D5 — Test placement and fixture moves.** All new cases land in `handoff-schema-subroutine-contracts` (reads the live mirrored `.claude` mirror via `setRepoRootOverride(repoFixtureRoot)`), beside the `phase-route-unknown` cases at `:4141/:4191`. Fixture moves under the 2c "same rule" (route matching the fixture's action): `deployHandoff` → `route: 'prep'` with `deploy_action: prep` and the full prep input set (`:1943-1965`) — its integer-vocabulary job is `build_poll_budget_seconds`, which only the `prep` route's manifest (`emit-deploy-config` optional list) declares typed; moving it to `go-live` silently dropped that coverage. `prepDeployHandoff` → `route: 'prep'` (`:1973`), the canonical direct-handoff loop → `route: 'go-live'` for the `dev-cf-workers-deploy` fixture only (`:2813-2816`), the Cloudflare prep config test → `route: 'prep'` (`:2831`). All other fixtures and skills keep `route: 'default'`.
- **D6 — Caller sweep result.** "Open for the plan" (repeat the `route: default` caller grep): done at this leaf's base. The only `dev-cf-workers-deploy` `default` senders are the four test sites in D5. Blueprint YAML phases use `route: prep|bring-up|go-live` (`local-business-website.md:228,:233,:259`; `ecommerce-website.md`, `advertising-landing-page.md`, `emdash-add-offer/extension.yaml` the same); `test-satellite-network-blueprint.ts:71` sends `default` to `dev-cf-pages-deploy`, a different skill. No blueprint, recording, or workflow-script caller sends this skill `default`.
- **D7 — No env, no blockers.** The design names no credentials; `inputs/produces/grants` are all empty. `akrogon status` check below confirms no `Missing:` lines gate this leaf.

## Interfaces

- `resolveRouteEntries(skillName, phase, routeOverride)` — returns `{route, entries}`; direct-mode tests pass the override.
- `validateHandoffSchema(handoff, invokedSkill, context?)` — admission boundary; returns `{valid, errors}`.
- `getSkillByName('dev-cf-workers-deploy').routes` — the live routes map the tests read (mirror-copied SKILL.md).
- `resolveInRepo('.claude/workspaces/website/blueprints/local-business-website.md')` — live blueprint text path inside the contract mirror.

## Acceptance criteria → proof map

| # | Criterion (brief) | Test | Proof command | Observation proving it | Size / rerun |
|---|---|---|---|---|---|
| 1 | site-client-review handoff `route: review-deploy`, `deploy_action: review_deploy`, `affected_files: []` is admitted and resolves to `[phases/review-deploy]`; missing/misspelled route fails `phase-route-unknown`. | `review-deploy route admits the site-client-review handoff and resolves to its phase` | `akrogon run-check --name c1 -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "review-deploy route"` | `validateHandoffSchema` returns `valid: true` and `resolveRouteEntries` returns `['phases/review-deploy']`; `route: 'review_deploy'` (undeclared spelling) fails `phase-route-unknown`. Shown red at base: `phase-route-unknown: route review-deploy is not declared ... (declared: default, prep, bring-up, go-live)` (`check c1` log). | seconds; rerun when SKILL.md routes or review-deploy.md frontmatter change |
| 2 | Each of `prep`, `bring-up`, `review-deploy`, `go-live` passes admission with its own `deploy_action`; `route: bring-up` + `deploy_action: review_deploy` fails the enum check. | `deploy routes pair each route with its own deploy_action` | `akrogon run-check --name c2 -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "deploy routes pair"` | Four `result.valid === true` admissions plus four refusals each containing `Invalid value for input deploy_action` — the enum validator at `:972-976`, observed before any runner exists. Shown red at base: `review-deploy` pair hits `phase-route-unknown` (`check c2` log); the bring-up/review_deploy mismatch case also fails red today because the entry enum is still four-wide. Deliberate-break signal (design): widening `bring-up.md`'s enum back to four turns the mismatch case red. | seconds; rerun when any phase doc's `deploy_action` enum changes |
| 3 | `route: default` for this skill fails `phase-route-unknown`; other skills' `default` still works. | `default route is refused for dev-cf-workers-deploy and kept elsewhere` | `akrogon run-check --name c3 -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "default route is refused"` | `phase-route-unknown` naming `default` for `dev-cf-workers-deploy`; `test-route-fixture` (fixture) passes `route: 'default'` and `dev-cf-pages-deploy` shows no `phase-route-unknown` (its `default` stays declared). Shown red at base: `default` still resolves, no `phase-route-unknown` (`check c3` log). | seconds; rerun when SKILL.md routes change |
| 4 | Both site-client-review dispatch instructions name `route: review-deploy`, `deploy_action: review_deploy`, `affected_files`. | `site-client-review blueprint dispatches state the review-deploy route contract` | `akrogon run-check --name c4 -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "site-client-review blueprint dispatches"` | Reads `local-business-website.md` in the contract mirror; every `deployment-bringup`…`review_deploy` dispatch sentence must contain `route: review-deploy`, `deploy_action: review_deploy`, and `affected_files` (`affected_files: []` on the first pass). Shown red at base: dispatch 1 lacks `route: review-deploy` (`check c4` log). | seconds; rerun when that blueprint section changes |

No criterion needs `merge_checks`; the brief names no whole-suite run. All four proofs run at the admission boundary (`validateHandoffSchema`) or a live-file read — no new proof machinery.

## File/criterion checklist

One unit; serial-solo run (single wave of one unit — implement-issue A implements directly, no workers).

**W1/U1** — all owned surfaces, criteria 1-4:

Test-side edits (committed first, `Test-Change:` trailer on the fixture-move diff):
- `.claude/hooks/tests/validate-handoff-schema.test.ts`:
  - `deployHandoff` `route: 'default'` → `'prep'` with `deploy_action: prep` + the full prep input set (:1943-1965; preserves `build_poll_budget_seconds` coverage).
  - `prepDeployHandoff` `route: 'default'` → `'prep'` (:1973).
  - Canonical direct-handoff loop: `dev-cf-workers-deploy` fixture hook call `route: 'default'` → `'go-live'` (:2813-2816); other fixtures unchanged.
  - Cloudflare prep config test `{ ...handoff, route: 'default' }` → `route: 'prep'` (:2831).
  - New tests beside the route cases (~`:4191`): the four tests in the proof map, driven by a `deployActionHandoff(route, action)` helper carrying the union of action-required inputs (`project_root`, `project_config_path`, `registry_path`, `affected_files`, `confirm_cutover`, plus the prep descriptor keys) against the `createPlaceholder`/website workspace fixture.

Product-side edits (committed after the tests):
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `routes:` add `review-deploy: [phases/review-deploy]`, delete `default:` block (D1).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — `deploy_action` values → `[prep]` (D2).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md` — `deploy_action` values → `[bring_up]` (D2).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` — `deploy_action` values → `[go_live]` (D2).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` — add required `deploy_action` enum `[review_deploy]` (D2).
- `.claude/workspaces/website/blueprints/local-business-website.md` — two dispatch sentences at `:1203`/`:1205` (D4).

Shared test resources: none beyond the contract block's existing `.claude` mirror and `.spec` fixture (in-use). Depends on nothing.

Docs checklist: `local-business-website.md` edited per above; SKILL.md and the four subroutine docs are the changed surfaces themselves. `skill-shape-contract.md` prose still says "`default` is required" for skills with `subroutines/` — that durable-contract wording belongs to the shared-contracts step-checks leaf (design exclusions); flagged here as known drift, not edited. No other agent or human doc affected.

## Blockers

None confirmed. `akrogon status` shows no `Missing:` env names for this leaf (`env_names: []`).

## Notes for review

- Brief/design agreement: none needed — design is verbatim chart binding.
- Known limitation preserved: `prep/resolve-deploy-target.md` and `validation/preflight.md` keep wide enums because no route resolves to them; a future route that adds them inherits wide pinning until their own `deploy_action` is narrowed.
- The `deployment-bringup` blueprint phase keeps `route: bring-up`; the review dispatch is an explicit earlier-phase dispatch whose `handoff.route` override is the admission-resolved route (orchestrator contract, `skill-shape-contract.md:98`).
