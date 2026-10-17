# Review A: review-deploy-route

Base: `7190ac4b681c13d86036d33056f646adc3eabf22` · Reviewed head: `e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31` (2 commits: `779573b24` tests-first, `e7820e5a5` product). `debate: no` — no positions/rebuttals, expected.

Verdict: **ready**

## Scope reviewed

`git diff 7190ac4b6..e7820e5a5`: `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/{prep/emit-deploy-config.md, phases/bring-up.md, phases/go-live.md, phases/review-deploy.md}`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/hooks/tests/validate-handoff-schema.test.ts`.

## Criterion-by-criterion

1. `route: review-deploy` + `deploy_action: review_deploy` + `affected_files: []` admitted, resolves to `['phases/review-deploy']`; misspelled `review_deploy` refused `phase-route-unknown`. Test shown red at base (`check-c1-...-1792131844796`: `phase-route-unknown ... (declared: default, prep, bring-up, go-live)`), green on head (`check-c1-...-1792132225563`). Matches criterion 1 and binding 1a.
2. Four route/action pairs admitted; `bring-up` + `review_deploy` refused via `Invalid value for input deploy_action` (enum check before any runner), plus three more cross pairs. Pinning lands exactly where `resolveEffectiveInputManifest` reads: the routed entry's manifest (`validate-handoff-schema.ts:1324-1339`). Green on head (`check-c2-...-1792132225970`). Matches criterion 2 and binding 2c; skill-level four-value enum retained.
3. `route: default` → `phase-route-unknown` for this skill; `test-route-fixture` and `dev-cf-pages-deploy` keep working `default`. Green on head (`check-c3-...-1792132231109`). Matches criterion 3.
4. Both dispatch sentences (`local-business-website.md:1203,:1205`) name `route: review-deploy`, `deploy_action: review_deploy`, `affected_files` (`[]` first pass). Green on head (`check-c4-...-1792132231552`). Matches criterion 4.

## Other checks

- Fixture moves match the 2c "same rule" (route = action): `deployHandoff`→`prep` widened to the full prep input set so `build_poll_budget_seconds` stays a declared optional (corrected on the fly; `go-live` would have silently untyped it — verified: first `fixture-moves` run failed on lost integer coverage, second green `check-fixture-moves-...-1792131937315`).
- `variant-prep-tolerant` repair: same handoff shape on `route: bring-up` with that action's required inputs; assertion unchanged, real source = the pinning this leaf adds. `Test-Change:` trailers on both commits that touch the test file (`779573b24`, `e7820e5a5`).
- Unrouted `resolve-deploy-target`/`validation/preflight` correctly keep wide enums — no route resolves to them (D3).
- No `default` caller remains: blueprint YAML phases all name `prep`/`bring-up`/`go-live`; `contracts-verify` `checkPhaseRoutes` has no `default`-key requirement; `skills:scan` only requires `routes:` present (report-only). `emdash-add-offer` extension uses named routes.
- `akrogon verify` green on head (`verify leaf e7820e5a5...: green`; `check-cheap-1792132265337`).
- Report covers commands, logs, base/head, known limitations. No missing machinery, no env names, no grants touched.

## Findings

### Fixes

None.

### Nits

- `skill-shape-contract.md` (`:149,:160`) and `skill.schema.yaml` (`:197`) prose still say "`default` is required when the skill has a `subroutines/` folder" — now false for this skill. Deferred: editing those contracts is explicitly excluded from this leaf (design exclusions → shared-contracts step-checks). Promotes to a Fix only if a mechanical check starts enforcing the `default` key before step-checks lands.
- SKILL.md keeps the "resolved route carries no entries → map `deploy_action`" fallback sentence though no entry-less route remains. Same exclusion (step-checks 4a deletes it); Nit, deferred.

## Evidence pointers

- Criterion logs: `implementation/check-c{1..4}-*.log` (green) and `...-1792131844796/1861247/1866162/1866463` (red at base).
- Whole file: `check-handoff-schema-file-1792132200391-581433.log` — 326 pass, 0 fail.
- `implementation/report.md` has commands, results, limitation notes.
