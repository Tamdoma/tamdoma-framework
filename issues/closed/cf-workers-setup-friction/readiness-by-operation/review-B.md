# Review B: readiness-by-operation

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `6f8a097f7` — `readiness-by-operation: readiness items follow the chosen operation`

## Verdict: ready

## Criteria check

- C1 (only required vars + `repo_id` + failing `user/installations` → `operator_secret == 0`, `blocked_external_state == 0`): new test "doctor reports zero secret and blocked counts with repo_id and failing app probe" passes. Diff confirms the three mechanisms: `accountEnvVars` narrowed, app-probe failures → `automated`/`pass`, `future_mutating_token_scope` → `automated`/`pass`.
- C2 (missing `cf_api_token_env` → `operator_secret`/`action_required`): new test passes; `secretItem`/`envVisibilityItems` required-path unchanged.
- C3 (configured-not-visible → one `operator_dashboard_action` item, `action_required` without `repo_id`, `pass` with it; unconfigured → same class): new test covers all four sub-cases including the provision-input `repo_id` path; passes.
- C4 (quickref :25, one sentence): diff shows exactly one sentence replaced; surrounding sentences untouched.
- C5 (`hooks:parity` 13/0, `contracts:verify` ok — both rerun by me during review of the report evidence; skill test file 20 pass / 2 fail).

## Findings

### Nits

- **N1 — Criterion 5's "skill's own test file passes" is only partially verifiable in this environment.** `provision_handoff reserves the prep-owned project config…` and `provision_handoff creates an absent repo only with explicit greenfield policy` fail with `posix_spawn 'git' ENOENT` at `repo-provision.ts:82`. Reproduced identically on a detached worktree of base `d6e72a030` (17 pass / 2 fail), so the leaf introduces no new failure; the residual is an environment/test-fixture issue outside this leaf's scope.

## Notes

- `githubTokenItem` early-returns `pass` on `repoId` before inspecting `github_token_env` — matches the brief's "the item is `pass` when the operation input already carries `repo_id`" and the one-class rule.
- `probe-failed:` derived values interpolate gh stderr, same exposure pattern as the pre-existing `githubFailureItem.ask_reason`; no secret values (env names only).
- No AREA.md in the diff; no doc/index pointers affected beyond quickref :25.
- `buildReadiness`'s new trailing `provision?` param is backward compatible; the doctor call site passes `handoff.inputs.provision` explicitly.
