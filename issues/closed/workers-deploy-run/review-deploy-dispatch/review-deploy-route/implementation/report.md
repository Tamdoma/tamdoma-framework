# Implementation report: review-deploy-route

Run mode: serial-solo (single unit, one wave — implement-issue A implemented directly, no workers).
Base at implement: `7190ac4b681c13d86036d33056f646adc3eabf22`. Base at check.fix: `6badb4648009d28db14060a8f86d898fa77c3bfe` (sibling `prep-docs` landed first). Head at check.fix: `ed26213a659491ad83a28faaeb5d4471421b7169` — clean rebase of `e7820e5a5`, no conflicts (sibling touched `emit-deploy-config` `output_dir` description lines only; this leaf's enum list is disjoint).

Prior reviewed head (initial check.review): `e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31`. Handed-off head after check.fix: `ed26213a659491ad83a28faaeb5d4471421b7169`.

## Changed files and reasons

Product (commit `e7820e5a5`):
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `routes:` gains `review-deploy: [phases/review-deploy]`, loses the unused `default` route (D1).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — `deploy_action` enum → `[prep]` (D2).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md` — enum → `[bring_up]` (D2).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` — enum → `[go_live]` (D2).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` — gains required `deploy_action` enum `[review_deploy]` (D2).
- `.claude/workspaces/website/blueprints/local-business-website.md` — first-pass and fix-loop dispatch sentences name `route: review-deploy`, `deploy_action: review_deploy`, `affected_files` (`[]` first pass, repaired paths in the loop) (D4).

Tests (commit `779573b24`, landed before product code):
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — four criterion tests added in `handoff-schema-subroutine-contracts`; this skill's `route: 'default'` fixtures moved to action-matched routes (`deployHandoff`/`prepDeployHandoff`/Cloudflare prep test → `prep`, canonical loop entry → `go-live`), `Test-Change:` trailer.
- Commit `e7820e5a5` also repairs one existing case inside the same file: `variant-declared project_root is absent-tolerant when deploy_action prep does not hold` moved its `bring_up` handoff to `route: 'bring-up'` with that action's required inputs — the prep route now refuses foreign actions, which is the new behavior this leaf adds. `Test-Change:` trailer on that commit.

## Proof results (all on head `e7820e5a5`)

| # | Command | Result | Log |
|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "review-deploy route"` | pass — `valid: true`, entries `[phases/review-deploy]`, misspelled `review_deploy` route refused `phase-route-unknown` | check c1: 0 `implementation/check-c1-1792132225563-608962.log` |
| 2 | `bun test ... -t "deploy routes pair"` | pass — all four route/action pairs admitted; `bring-up`+`review_deploy` (and the three other cross pairs) refused `Invalid value for input deploy_action` | check c2: 0 `implementation/check-c2-1792132225970-609533.log` |
| 3 | `bun test ... -t "default route is refused"` | pass — `phase-route-unknown` for this skill; `test-route-fixture` and `dev-cf-pages-deploy` keep `default` | check c3: 0 `implementation/check-c3-1792132231109-617079.log` |
| 4 | `bun test ... -t "site-client-review blueprint dispatches"` | pass — both dispatch sentences carry route/action/affected_files | check c4: 0 `implementation/check-c4-1792132231552-618070.log` |
| file | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | 326 pass, 0 fail | check handoff-schema-file: 0 `implementation/check-handoff-schema-file-1792132200391-581433.log` |
| checks | `akrogon verify` (fresh checkout, `checks.cheap`) | green on `e7820e5a5`; rerun green on rebased head `ed26213a6` | `verify leaf e7820e5a5...: green`, `verify leaf ed26213a6...: green`; logs `implementation/check-cheap-1792132265337-625472.log`, `implementation/check-cheap-1792132554956-785626.log` |

Red-at-base evidence recorded in `plan.md` (check c1–c4 logs `...-1792131844796`, `...-1792131861247`, `...-1792131866162`, `...-1792131866463`).

## In-flight repairs

- First whole-file run caught `variant-prep-tolerant` red (`route: prep` + `deploy_action: bring_up` now refused — the intended pinning). Repaired by routing the case through `bring-up` with its own required inputs; assertion unchanged. Recorded above with `Test-Change:` trailer.
- Mid-pass discovery: `deployHandoff` moved to `prep` not `go-live` (plan D5 documents this): `build_poll_budget_seconds` is declared optional only on the prep-route manifest, so `go-live` silently untyped the vocabulary coverage.

## Known limitations / unverified

- `prep/resolve-deploy-target.md` and `validation/preflight.md` keep the four-wide `deploy_action` enum: no route resolves to them, so admission never reads their manifest (D3).
- `skill-shape-contract.md` prose still calls `default` required for skills with `subroutines/`; ownership of that wording sits with the shared-contracts step-checks leaf (design exclusions). Flagged for review.
- No `merge_checks` run at implement (brief names no whole-suite run).

## check.fix 2026-10-16 — F1 deliberate-break proof

B handed one item: criterion 2's deliberate-break recording was missing. Done on the implemented state:

- Temporarily widened `subroutines/phases/bring-up.md` `deploy_action` values back to `[prep, bring_up, review_deploy, go_live]` (uncommitted).
- Red capture: `akrogon run-check --name c2-break -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "deploy routes pair"` → exit 1, failing exactly at `route bring-up with foreign deploy_action review_deploy must be refused` (`check c2-break: 1 implementation/check-c2-break-1792132502264-769412.log`).
- Restored `values: [bring_up]` (file byte-identical to committed head — `git diff` empty).
- Green capture on the same command: `check c2: 0 implementation/check-c2-1792132512328-774946.log` (8 expect calls: four admissions + four enum refusals).

## Refresh / slow runs

Implement: no rebase needed (tip already on `origin/main`). check.fix: rebased `e7820e5a5` onto `origin/main` `6badb4648` → `ed26213a6`; all four criterion proofs, the whole `validate-handoff-schema.test.ts` file (326 pass) and `akrogon verify` rerun green on the new head (`check-cheap-1792132554956-785626.log`, `verify leaf ed26213a6...: green`). No slow runs (all proofs seconds).
