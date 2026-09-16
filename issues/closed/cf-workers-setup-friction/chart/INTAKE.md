# Intake: cf-workers-setup-friction

## Scope
Destination: first Cloudflare Workers deploy setup asks only for what deploy needs and the operator can act on every readiness item. One GitHub issue (#4) = one completion owner with three independently checkable leaves: readiness semantics, deploy path resolution, registry edit authority.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#4
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#4
# dev-cf-workers-setup: doctor and registry ask for optional secrets (build token uuid, GitHub token) that deploy does not need

Source: Tamdoma/tamdoma-framework#4
URL: https://github.com/Tamdoma/tamdoma-framework/issues/4

Unverified intake.

## Observation
While preparing the first Cloudflare Workers deploy for a client website (D & R Maintenance, `dev-cf-workers-setup` then `dev-cf-workers-deploy`), the setup flow asked the operator for two env vars that the deploy path does not require:

- `build_token_uuid_env` (`TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`): `dev-cf-workers-deploy/scripts/deploy-core.ts` `firstBuildToken` already lists build tokens from the Cloudflare API when the registry entry has no uuid var.
- `github_token_env` (`TAMDOMA_GITHUB_REPO_TOKEN`): only needed to create a repo. The repo already existed and `gh` was authenticated, so `repo_id` was available via `gh api repos/<owner>/<repo>`.

The kit `quickref.md` registry example lists both fields, so the orchestrator copied them into the `repair_registry` handoff. `doctor` then reported the account as `blocked` with `operator_secret` items for both, and the `github_app_installation` probe fails with `gh api user/installations` HTTP 403 for a normal user token, adding another `action_required` line the operator cannot clear.

The operator's `.env.example` already carries only `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, which were sufficient: doctor read probes passed (scripts, build tokens, zones) and `prep` succeeded once the two optional fields were removed from the registry.

Reporter's words: "We need to remove those unnecessary elements so you're not asking for more than you need. Simplify this part, only what's needed, and already there in the .env.example file. Lower friction for operators."

Related friction seen in the same pass:
- The orchestrator hook blocks Edit/Write to `.spec/shared/infrastructure/deploy-accounts.yaml` (lane list only knows `partner.yaml`), so the registry can only be changed by rerunning `repair_registry`.
- `run-prep.ts` treats leading-slash handoff paths (`/website`, `/.spec/...`) as filesystem-absolute (`EACCES mkdir '/.spec'`), while the hook lane requires leading-slash repo-relative paths in handoffs.
- `output_dir` must be repo-relative (`website/dist`) although the SKILL.md wording reads as subdirectory-relative; the halt text does not say which form is expected.

## Location
Framework skills `dev-cf-workers-setup` (kit/quickref.md registry example, doctor readiness items `build_token_uuid_env`, `github_token_env`, `github_app_installation`) and `dev-cf-workers-deploy` (`run-prep.ts` path resolution, `assetsDirectoryFor`). Client run: website workspace, `deployment-prep` phase.

## Reproduction
1. Write a `repair_registry` handoff copying the quickref example fields, with only the two `.env.example` vars set.
2. Run `bun .claude/skills/dev-cf-workers-setup/scripts/run-setup.ts <handoff>` then a `doctor` handoff.
3. Readiness status is `blocked` with two `operator_secret` items and a `github_app_installation` 403 item, although `prep` works once the optional fields are dropped. Reproduced twice in this run.

## Expected behavior
The registry example and doctor should ask only for what deploy actually needs: the two vars already in `.env.example`. Optional fields should stay absent by default and never turn the readiness status to `blocked`. The GitHub App probe should not require a token scope a normal operator does not have, or should be marked informational.

## Urgency
Medium. Blocks nothing once the operator knows the fields are optional, but it costs a round of back-and-forth on every first deploy and reads as a missing-secret failure. Workaround: omit `build_token_uuid_env` and `github_token_env` from the registry and supply `repo_id` from `gh`.

## Agent findings
Inspected at HEAD. Readiness: `setup-core.ts:179` makes a missing build-token override non-blocking, but `:139` lists that env in accountEnvVars and `:165` turns every missing listed name into an operator_secret action, so the two checks disagree; GitHub token absence yields a manual action at `:215` vs a secret request at `:238`; App probe `:352` propagates `user/installations` failure into readiness; `:255` reports unknown future mutation scope as blocked, so removing two env names alone does not go green. `build_token_uuid_env`/`github_token_env` are `optional?` in `setup-contracts.ts:40-41`; deploy discovers a build token itself at `deploy-core.ts:530` (used :1455). Path: `deploy-core.ts:123` reads the handoff, passes project_root to fs ops at :1099/:1103, config path at :1105; `:287-293` computes output_dir relative to repo_subdirectory (`website/dist` and `dist` differ under a website subdir). Registry: `quickref.md:6` assigns repair_registry the write; `validate-spec-path.ts:342` admits partner.yaml specifically. Drift vs report: quickref is 31 lines with no registry example at HEAD (`:25` documents optional GitHub creds + manual repo_id); run-prep.ts is now a 5-line delegate; SKILL.md:60 already states output_dir is inside the repo clone. No EACCES or 403 reproduced at HEAD. (A and B independently.)
