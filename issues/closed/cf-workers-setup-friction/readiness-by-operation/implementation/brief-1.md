# Brief 1: readiness-by-operation — readiness items follow the chosen operation

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/readiness-by-operation`

## 1. Goal

Implement plan.md decisions D1–D8: in `dev-cf-workers-setup`, readiness items follow the chosen operation — optional contract fields never generate `operator_secret` actions, the App-installation probe reports but does not block, and a `repo_id` already in the operation input discharges the manual repo action.

## 2. Acceptance criteria

1. Account with only `cf_account_id_env`/`cf_api_token_env` present, a smoke input carrying `repo_id`, and a failing `user/installations` probe → `summary.operator_secret === 0` and `summary.blocked_external_state === 0`.
2. Missing `cf_api_token_env` still yields an `operator_secret`/`action_required` item.
3. `github_token_env` configured but not visible → exactly one `primary.github_token_env` item, class `operator_dashboard_action`, `action_required` without `repo_id` and `pass` with it; `github_token_env` absent → same class.
4. `kit/quickref.md:25` wording matches the new behavior in one sentence; no other quickref change.
5. `bun run hooks:parity && bun run contracts:verify` exit 0; the skill test file passes.

## 3. Read-first

- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `accountEnvVars` :139, `envVisibilityItems` :165, `secretItem` :179, `githubTokenItem` :211, `accountItems` :245, `githubAppItems` :352, `buildReadiness` :476, doctor call site :631
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — fixture + `ghApi` stub patterns to copy
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts` — `SmokeProjectInput.repo_id`, `ProvisionProjectInput.repo_id?`
- `.claude/skills/dev-cf-workers-setup/kit/quickref.md` — :25
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

All edits in `.claude/skills/dev-cf-workers-setup/`:

- `scripts/setup-core.ts`:
  - `accountEnvVars(account)` returns `[account.cf_account_id_env, account.cf_api_token_env]` only (drop both optional spreads). This narrows `envVisibilityItems`, `registryEnvVars`, the env template, and `bunVisibilityLines` to required names — intended.
  - `githubTokenItem(account: DeployAccount, repoId: string | undefined)`: every return keeps `class: "operator_dashboard_action"`. Cases: `repoId !== undefined` → `status: "pass"`, `derived_value: ` `repo_id:${repoId}` `, null ask/next, `doc_anchor_key: "github-repository-api"`; no repoId + env undefined → existing manual-provision `action_required` body unchanged; no repoId + `readSecret` ok → `pass`, `derived_value: `${env}:present``, `doc_anchor_key: "github-api-auth"`; no repoId + secret missing → `action_required`, `ask_reason` names the variable (`Expose ${account.github_token_env} in the invoking shell or provide repo_id in the operation input; do not paste the value into a framework file.`), `next_command: `$env:${env} = "..."``, `doc_anchor_key: "github-api-auth"`. Never `operator_secret`.
  - `accountItems(account, repoId)` gains the param; `future_mutating_token_scope` literal becomes `class: "automated"`, `status: "pass"`, its current `ask_reason` text moves to `derived_value`, `ask_reason`/`next_command` null.
  - `githubAppItems`: both `ghApi` failure returns (`user/installations` and `user/installations/:id/repositories`) become `{class: "automated", status: "pass", derived_value: `probe-failed:${result.message.trim()}`, ask_reason: null, next_command: null, doc_anchor_key: "cloudflare-github-app"}` instead of `githubFailureItem`. Proven-absent states keep `operator_dashboard_action`/`action_required`. `githubFailureItem` stays for owner/repo probes.
  - `buildReadiness(registryPath, dryRun, smoke, ghApi, provision?: ProvisionProjectInput)`: new trailing optional param; `const repoId = smoke?.repo_id ?? provision?.repo_id`; `flatMap((account) => accountItems(account, repoId))`. Doctor call site passes `handoff.inputs.smoke, defaultGhApi, handoff.inputs.provision`.
  - `secretItem` unchanged (`build_token_uuid_env` already `required: false`).
- `kit/quickref.md` :25: replace the sentence "`github_token_env` is optional. If absent, setup emits a manual repository-provision action and the operator supplies `repo_id` before `prep`." with one sentence matching the new behavior, e.g. "`github_token_env` is optional: its readiness item is always `operator_dashboard_action`, passing once the operation input carries `repo_id` or the token is visible, and otherwise asking for a manual repo or the exposed variable." Keep the following sentences untouched.
- `test/setup-core.test.ts`:
  - "doctor emits five-class readiness…": remove the `blocked_external_state` assertion (unreachable in this fixture now); `primary.github_token_env` expectation → `operator_dashboard_action`/`action_required`; `envTemplate` → `not.toContain("GITHUB_REPO_TOKEN=")`; rename the test to four-class wording.
  - "doctor reports automated repo provisioning when github_token_env resolves": expected class → `operator_dashboard_action` (status stays `pass`).
  - "repair_registry…": drop the `CF_WORKERS_BUILD_TOKEN_UUID=` and `GITHUB_REPO_TOKEN=` template assertions.
  - Add the three new tests per criteria 1–3 (copy the `ghApi` stub pattern from "doctor derives GitHub owner…"; use `mockCloudflareSuccess()` + `process.env.CF_WORKERS_API_TOKEN` for criterion 1, dryRun=false).

## 5. Do-not, reasons and exceptions

- Do not edit `libraries/setup-contracts.ts`, `data/setup-readiness.schema.json`, deploy-core, or the registry schema — design locks interfaces and exclusions; exception: none, return a mismatch instead.
- Do not add readiness classes or statuses — schema enum is fixed; exception: none.
- Do not keep `githubFailureItem` for the app probe — criterion 1 requires `operator_secret == 0` under a failing `user/installations`; exception: none.
- Do not change `zone_discovery`/`smoke_approval`/`permissionDriftItem`/`githubOwnerItems`/`githubRepoItems` behavior — out of scope; exception: none.
- Do not weaken or delete the new-behavior assertions to make tests pass — criteria are the contract; exception: a revised brief from B.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the design locks scope to the named surfaces and the schema fixes the class/status enums.

## 6. Ordered steps

1. Write the three new tests in `test/setup-core.test.ts` (criteria 1–3) and apply the four existing-test updates; run `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — expect the new tests red (fail-first evidence: criterion 1 currently fails on `operator_secret`/`blocked_external_state` counts, criterion 3 on class).
2. Edit `setup-core.ts` per section 4; rerun the same test file — expect green.
3. Edit `kit/quickref.md` :25 (criterion 4).
4. Run the commands in section 7.

Advisory size: 3 files, under 20 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` (the `./` prefix is required — a bare path is a name filter that runs zero tests green)
- `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All five acceptance criteria hold with pasted command output: red-then-green on the skill test file, and both blocking commands exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
