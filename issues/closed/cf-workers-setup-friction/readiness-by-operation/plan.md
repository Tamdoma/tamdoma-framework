# Plan: readiness-by-operation

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md.

## Decisions

- **D1 — `accountEnvVars` returns only the two required vars.** Drop the `build_token_uuid_env`/`github_token_env` spreads (setup-core.ts:139-144). `envVisibilityItems` (:165) therefore never emits `operator_secret` for an optional field, per the brief's "therefore". Consequence, not a separate change: `registryEnvVars` narrows, so the env template and `bunVisibilityLines` log lines cover required names only — matching quickref's existing "which required names are visible" wording.
- **D2 — `githubTokenItem` takes `repoId: string | undefined` and yields exactly one class.** Every return keeps `class: "operator_dashboard_action"`; only status/content varies:
  - `repoId !== undefined` → `status: "pass"`, `derived_value: ` `repo_id:${repoId}` `, `ask_reason: null`, `next_command: null`, `doc_anchor_key: "github-repository-api"`.
  - `repoId` absent, `github_token_env` undefined → `action_required`, unchanged manual-provision `ask_reason`/`next_command` (current :218-226).
  - `repoId` absent, env defined, `readSecret` ok → `pass`, `derived_value: `${env}:present``, `doc_anchor_key: "github-api-auth"`. A visible token lets `provision_handoff` resolve the id itself, so no operator action.
  - `repoId` absent, env defined, secret missing → `action_required`, `ask_reason` names the variable: `Expose ${account.github_token_env} in the invoking shell or provide repo_id in the operation input; do not paste the value into a framework file.`, `next_command: `$env:${env} = "..."``, `doc_anchor_key: "github-api-auth"`. Never `operator_secret`.
- **D3 — `repoId` reaches the item through `accountItems` and a new `buildReadiness` param.** `accountItems(account, repoId)`; `buildReadiness(registryPath, dryRun, smoke, ghApi, provision?)` derives `const repoId = smoke?.repo_id ?? provision?.repo_id` and the doctor branch passes `handoff.inputs.provision` (with explicit `defaultGhApi` as arg 4). The brief names both `SmokeProjectInput.repo_id` and `ProvisionProjectInput.repo_id?` as the discharge source; without the provision param a doctor run on a provision operation could never pass the item. Registry stays out of scope — its schema forbids the field.
- **D4 — App-installation probe failures become informational.** Inside `githubAppItems`, both `ghApi` failure returns (`user/installations` and `user/installations/:id/repositories`) produce `{class: "automated", status: "pass", derived_value: `probe-failed:${result.message.trim()}`, ask_reason: null, next_command: null, doc_anchor_key: "cloudflare-github-app"}` instead of `githubFailureItem`. Proven-absent states (no matching installation, selected-repositories without the repo) keep `operator_dashboard_action`/`action_required`. `githubFailureItem` stays for the owner and repo probes.
- **D5 — `future_mutating_token_scope` becomes `automated`/`pass`.** Move "Read-only probes cannot prove every future Worker route/custom-domain mutation permission." into `derived_value`; `ask_reason`/`next_command` become null. `blocked_external_state` remains reachable only through `zone_discovery` with zero zones.
- **D6 — `secretItem` is unchanged.** `build_token_uuid_env` already calls it with `required: false` (:179), which is the "stays non-blocking" the brief describes.
- **D7 — `kit/quickref.md:25` gets one replacement sentence.** Replace "`github_token_env` is optional. If absent, setup emits a manual repository-provision action and the operator supplies `repo_id` before `prep`." with one sentence matching D2, e.g.: "`github_token_env` is optional: its readiness item is always `operator_dashboard_action`, passing once the operation input carries `repo_id` or the token is visible, and otherwise asking for a manual repo or the exposed variable." Leave "If present and resolved, `provision_handoff` uses resolve-only…" and "All outputs are redacted." untouched.
- **D8 — Existing tests updated, three added.** In `test/setup-core.test.ts`:
  - "doctor emits five-class readiness…": drop the `blocked_external_state` assertion (unreachable in this fixture post-D5); change `primary.github_token_env` expectation to `operator_dashboard_action`/`action_required`; change `envTemplate` to `not.toContain("GITHUB_REPO_TOKEN=")` (D1 consequence).
  - "doctor reports automated repo provisioning when github_token_env resolves": expected class becomes `operator_dashboard_action`, status stays `pass`.
  - "repair_registry…": drop `CF_WORKERS_BUILD_TOKEN_UUID=`/`GITHUB_REPO_TOKEN=` template assertions; optionally assert their absence.
  - New C1 test: registry account with only `cf_account_id_env`/`cf_api_token_env`, both env vars set, `mockCloudflareSuccess()`, smoke input (carries `repo_id`), `ghApi` stub returning `{ok:false}` for `user/installations` and ok for `users/` + `repos/` → `summary.operator_secret === 0` and `summary.blocked_external_state === 0`.
  - New C2 test: `CF_WORKERS_API_TOKEN` unset → at least one `operator_secret`/`action_required` item (`primary.bun_env_visibility.CF_WORKERS_API_TOKEN`).
  - New C3 test: `github_token_env` configured but env unset → `items.filter(i => i.id === "primary.github_token_env")` has length 1, class `operator_dashboard_action`, `action_required` without smoke and `pass` with smoke; account without `github_token_env` → same class. Also assert no `bun_env_visibility.GITHUB_REPO_TOKEN` item exists.

## Read-first

- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `accountEnvVars` :139, `envVisibilityItems` :165, `secretItem` :179, `githubTokenItem` :211, `accountItems` :245, `githubAppItems` :352, `buildReadiness` :476, doctor call site :631
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts` — `SmokeProjectInput.repo_id`, `ProvisionProjectInput.repo_id?`, `ReadinessClass`
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — fixture and `ghApi` stub patterns
- `.claude/skills/dev-cf-workers-setup/kit/quickref.md` — :25
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` — `additionalProperties: false` (why repo_id never comes from the registry)

## Interfaces

- `accountEnvVars(account: DeployAccount) → string[]` — required vars only.
- `githubTokenItem(account: DeployAccount, repoId: string | undefined) → ReadinessItemDraft`.
- `accountItems(account: DeployAccount, repoId: string | undefined) → ReadinessItemDraft[]`.
- `buildReadiness(registryPath, dryRun, smoke?, ghApi?, provision?: ProvisionProjectInput) → Promise<SetupReadiness>` — new trailing optional param; existing test call signatures unaffected.
- `ReadinessItemDraft.class` values unchanged; no schema or contract edits.

## Checklist

1. `setup-core.ts`: apply D1–D5 (`accountEnvVars`, `githubTokenItem` signature + matrix, `accountItems` param, `buildReadiness` param + derivation + doctor call site, `githubAppItems` failure items, `future_mutating_token_scope`).
2. `kit/quickref.md`: apply D7.
3. `test/setup-core.test.ts`: apply D8 updates and the three new tests.
4. Run verification below.

## Done-criteria mapping

- Criterion 1 (only required vars + repo_id + failing installations probe → `operator_secret == 0`, `blocked_external_state == 0`): new C1 test, satisfied by D1/D2/D4/D5.
- Criterion 2 (missing `cf_api_token_env` → `operator_secret`/`action_required`): new C2 test.
- Criterion 3 (configured-not-visible → one `operator_dashboard_action` item, `action_required` without repo_id, `pass` with it; unconfigured → same class): new C3 test, D2.
- Criterion 4 (quickref :25 one sentence): D7.
- Criterion 5 (`bun run hooks:parity && bun run contracts:verify` exit 0, skill test file passes): verification below.

## Verification

- `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — 0 failures (`./` prefix required; bare path is a name filter).
- `bun run hooks:parity && bun run contracts:verify` from repo root (blocking `checks.test`).

## Open limitation

A failed `user/installations` probe now reports `pass` with the failure in `derived_value`, so a gh token scoped for `users/`/`repos/` but unable to list installations no longer surfaces as `action_required` on the app item — the gap is visible only in the item's derived value and the operator guidance is silent about it. Accepted per the design: the probe is informational because the App state is unprovable from setup's side.
