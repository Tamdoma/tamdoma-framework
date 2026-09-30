# Leaf review, landing-multi-offer, slot C

Read as the implementer. Paths under `.claude/` unless noted. Read 2026-09-30.

## offer-walk-binding
No disagreement. Every named symbol exists: `interpolatePattern` (handoff-resolver.ts:241), `resolveImmediateEntry` (:711, reads `blueprintBindings[entry.key]` at :729), `parseBlueprintBindings` (phase-actor.ts:340, already reads frontmatter `bindings`), `enterBlueprintChecked` (hook-state-checkpoint.ts:669), `--bind` in enter-blueprint.ts:10-32, `SkillDispatch` with `handoff_path`, `log_path`, `opened_at` (hook-state-core.ts:129-139), both test files, and `hooks:parity` (package.json:9).

## offer-join-deploy

1. Criterion 6, `FORM_ENV_MISSING` on `.env`. Nothing in the framework reads `FORM_ACCESS_KEY`: the only match is the blueprint's operator step text (advertising-landing-page.md:816). The chart's fog rule (CHART.md:33) says the Formspark action carries the form ID and nothing is read at request time. So join prep would halt on an env value no code consumes, and pass with a wrong form ID. Fix: keep `key_env` as the declared per-offer name (landing-hub 3a is binding), but make the prep halt check what `form-integration` verifies, a per-offer `source_ref` intake artifact that exists (validation/form-integration.md:73-75), and name the missing artifact.

2. Criterion 9, "a deployment created after the recorded push time" and "records `commit_sha`". No push time is recorded anywhere: `deploy-core.ts` has no push timestamp, and the push is the operator's checkpoint (blueprint :816). The deployments read is proven only as a 200 (deploy-runtime S5), not as carrying a commit sha, and the criterion forbids the Builds API that does carry one. Fix: join prep records the candidate `HEAD` sha and `prep_at` in its evidence; join bring_up waits for a deployment with `created_on` after `prep_at`, then writes that recorded sha as `live_commit_sha`. Test the timeout against `prep_at`.

3. design.md:113, "when a hub has no `live_commit_sha` yet, join prep halts and asks for one create or join bring_up to record it". Only bring_up writes the field, join bring_up runs after join prep, and create bring_up cannot re-run on a live hub. Every hub deployed before this leaf therefore never joins. `project-deploy.schema.json` records no commit sha today (:5-72). Fix: on a missing `live_commit_sha`, prep reads the production branch head with GitHub `GET /repos/{owner}/{repo}/branches/{branch}` (add a probe row: only `GET /repos/{owner}/{repo}` is proven, deploy-runtime S5) or takes an operator-entered sha at the prep checkpoint, and records it.

4. Criterion 3 names "scope `prep` or `bring_up`". The handoff field is `deploy_action` with enum `prep`, `bring_up`, `review_deploy`, `go_live` (data/deploy-handoff.schema.json:11). Use the schema name.

## offer-analytics-join

1. design.md:26 quotes landing-hub S5, "No agent-run API call exists". That is false today: `arch-create-analytics-config` route `execute` runs `apply/execute-api-sequence`, which creates GTM resources through the API when `api_mode=enabled` (SKILL.md:166, :185), and the landing blueprint's `analytics-apply-execute` uses route `execute` (advertising-landing-page.md:165-172). The brief's Why says the same. Criterion 5 then replaces the API route for every landing walk, including the first offer on an empty container, with the operator import. That is a behavior change, not only an add-offer rule. Fix: say so in Exclusions ("landing walks no longer use `execute-api-sequence`; other blueprints keep it") and correct the S5 quote's consequence in the design. No fork line forbids the change.

2. Criterion 8 and OPERATIONS.md:29. The consent click is `UNPROVEN` live and the fixture "proves its own banner click". I found no consent banner component under `dev-build-astro/kit/` to click (grep for accept or button in kit `.astro` and `.md` returns nothing). If the kit banner is a per-project component, name the marker the checker clicks (a `data-consent-accept` attribute the page-assembly rule requires), else the fixture proves a banner that production pages do not have.

Everything else checked exists: `parseArgs` (serialize-gtm-import.js:35), `sortedResources` (:76), `buildGtmImport` (:214), implementation-guide.md.j2:72-81, `generate-desired-state.md`, `goal-to-gtm.md`, the analytics folder pattern (SKILL.md:126-132), `@playwright/test` 1.63.0 (package.json:142), `test:gtm-import-gate` and `test:analytics-apply-gate` (package.json:48-49). Blocked-by lists hold real prerequisites. No criterion touches `issues/`.
