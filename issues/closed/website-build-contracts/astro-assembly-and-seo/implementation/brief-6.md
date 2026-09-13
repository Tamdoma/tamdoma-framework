# Brief 6: deployment-intake phase seeds deploy-accounts.yaml + deploy.yaml

## 1. Goal

Criterion 6 (intake A107): a `deployment-intake` step writes `.spec/shared/infrastructure/deploy-accounts.yaml` and `.spec/workspaces/[workspace]/infrastructure/deploy.yaml` from operator answers before build phases start, so `deployment-prep` (phase 27) no longer opens with all 19 required inputs missing.

Design conflict F3 (from plan.md, flagged for review): intake cannot write a fully schema-valid `deploy.yaml` — `repo.id` is unknowable before the operator pushes the repo at deployment-prep, and `builds` is owned by bring-up. The seed is intentionally partial; `emit-deploy-config` tolerates it because `readProjectDeployOwnedProjection` validates only owned regions (`builds`, `go_live.config_sync_smoke`, `review`) and `builds: {}` is schema-valid.

## 2. Acceptance criteria

1. `local-business-website.md` phase YAML gains a `deployment-intake` phase (`skill: manual`, `checkpoint: true`, `actor: user`) placed between `analytics-config` and `development-data-extraction`.
2. The Phase Index table gains the row and the phase count in the Complexity line (currently "37 phases") is updated to match.
3. Blueprint prose gains a `deployment-intake` section naming the operator questions and the exact seed shapes:
   - `deploy-accounts.yaml`: full `deploy-accounts.schema.json` shape (`_schema_version: "1.0.0"`, `accounts[]` with label, `cf_account_id_env`, `cf_api_token_env`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`, optional token env keys) — env var *names*, never secret values (secrets live in the consumer repo's gitignored `.env`).
   - `deploy.yaml` seed: `_schema_version: "2.0.0"`, `account_label`, `repo` (owner/name; `id` filled at deployment-prep), `worker` (name, production_branch, compatibility_date, build_command, output_dir, root_directory, workers_dev_url, zone_id, custom_domains, canonical_host — the intake answerable fields), `builds: {}`, `go_live: { durability_model: config_declared }`.
4. Prose states the seed is intentionally partial (not standalone schema-valid: `repo.id`, `worker.artifact_authority`, `worker.workers_dev_post_go_live`, `liveness_routes` are supplied by `emit-deploy-config`) and that `deployment-prep` handoff inputs are drafted from the seed.
5. `dev-cf-workers-deploy/kit/quickref.md` documents the seed contract next to the existing `deploy-accounts.yaml` documentation.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/local-business-website.md` (phase YAML ~lines 118-135, Phase Index ~lines 462-500, Complexity ~line 251, Phase 0/1 prose ~lines 532-590 for the manual-phase prose style, Phase 6-prep prose ~line 975)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` + `data/deploy-accounts.example.yaml`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (required regions)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `PROJECT_DEPLOY_OWNED_REGIONS` (~line 95)
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` prep required inputs (~lines 20-80) — the intake question list mirrors these
- `implement-issue/ponytail.md`

## 4. Change list

- `local-business-website.md`: new YAML phase entry; new Phase Index row (`deployment-intake | manual | user | Yes`); Complexity count 37→38; new prose section after the Phase 4e/analytics-config prose, before Phase 5.
- `dev-cf-workers-deploy/kit/quickref.md`: seed contract paragraph + example seed YAML.

## 5. Do-not

- Do not add the phase to `ecommerce-website.md` or `national-brand-website.md` — out of leaf scope; note it in the report.
- Do not write secret values anywhere; the accounts file carries env var names only.
- Do not make the seed fully schema-valid by inventing `repo.id` — the partial seed is the design (F3).
- Do not change `deploy-core.ts` — `builds: {}` already satisfies the owned-region check.
- Return a mismatch instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Add the YAML phase entry between `analytics-config` and `development-data-extraction`.
2. Add the prose section with the question list and both seed shapes.
3. Update the Phase Index row and Complexity count.
4. Update `kit/quickref.md`.
5. Run the commands in §7.

Advisory size: 2 files, under 12 turns.

## 7. Commands

`AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Blueprint declares the phase (YAML + index + count), prose names the questions and both seed shapes including the partial-seed rationale, quickref documents the contract, contracts:verify clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
