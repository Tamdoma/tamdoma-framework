# Review A: readiness-by-operation

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `6f8a097f76e08857cc0d78c7f75de9be2c8b30f3` — `readiness-by-operation: readiness items follow the chosen operation`
Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected.

## Verdict: nits

## Done-criteria check

1. `operator_secret == 0` / `blocked_external_state == 0` with repo_id + failing installations probe — new test "doctor reports zero secret and blocked counts with repo_id and failing app probe" passes; asserts both summary counts.
2. Missing `cf_api_token_env` stays `operator_secret`/`action_required` — new test "doctor keeps missing cf_api_token_env as operator_secret" passes.
3. `github_token_env` configured-not-visible → one `operator_dashboard_action` item, `action_required` without repo_id, `pass` with it; unconfigured → same class — new test "doctor keeps github_token_env as dashboard action with and without repo_id" passes; covers smoke and provision repo_id paths plus the unconfigured account.
4. `kit/quickref.md:25` — one replacement sentence matching D2; surrounding sentences untouched.
5. `AKROGON_BASE=d6e72a03… bun run hooks:parity` — 13 pass / 0 fail. `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only). Skill test file: 20 pass / 2 fail; both failures are `posix_spawn 'git' ENOENT` in `repo-provision.ts:82` (`provision_handoff reserves…`, `provision_handoff creates an absent repo…`), reproduced identically on a detached worktree of base `d6e72a030` (17 pass / 2 fail). Pre-existing environment issue, not introduced by this diff.

## Plan-decision check

- D1: `accountEnvVars` returns only `cf_account_id_env`/`cf_api_token_env`; `envVisibilityItems`, `registryEnvVars`, env template, and `bunVisibilityLines` narrow accordingly.
- D2: `githubTokenItem(account, repoId)` — all four branches return `class: "operator_dashboard_action"`; `pass` on `repoId` or visible token; `action_required` otherwise with the variable named in `ask_reason`. Never `operator_secret`.
- D3: `accountItems(account, repoId)`; `buildReadiness(…, ghApi, provision?)` derives `repoId = smoke?.repo_id ?? provision?.repo_id`; doctor call site passes `defaultGhApi` and `handoff.inputs.provision`.
- D4: both `ghApi` failure returns in `githubAppItems` now `automated`/`pass` with `probe-failed:` derived value; `githubFailureItem` retained for owner (:307) and repo (:336) probes.
- D5: `future_mutating_token_scope` is `automated`/`pass`, caveat moved to `derived_value`; `blocked_external_state` remains reachable via `zoneItems` zero-zones.
- D6: `secretItem` untouched.
- D7/D8: applied as above.

No AREA.md files in the diff; area-path check vacuous. Changed files limited to the three owned surfaces. Tests stub `ghApi`/`fetch` probe results only; readiness builders run for real, matching the standing design. No mocks of the unit under test.

## Findings

### Nits

- N1 — `buildReadiness` derives one `repoId` and applies it to every account's `githubTokenItem`. In a multi-account registry, a non-target account's `github_token_env` item reports `pass` with `derived_value: repo_id:<id>` naming the target account's repo. Mirrors the existing pattern (`githubRepoItems`/`githubAppItems` already apply the single smoke repo to every account label) and is exactly what plan D3 specified, so not blocking; worth scoping by `account_label` if multi-account registries become real.
- N2 — Plan D8 said the C3 test should "also assert no `bun_env_visibility.GITHUB_REPO_TOKEN` item exists"; that assertion is absent. The absence is structurally guaranteed by D1 and the env-template assertion covers the same narrowing, so coverage impact is nil.

### Fixes

None.

## Notes

- Report's red/green and pre-existing-failure claims verified independently (base worktree reproduces the same 2 failures).
- Open limitation from the plan (failed installations probe now informational) is implemented as designed and disclosed in the report.

## Merge evidence (slot A)

- Rebase: `6f8a097f7` → `ab16f4478` onto `origin/main` `8d9ee705d` — clean, no conflicts.
- `AKROGON_BASE` refreshed to `8d9ee705d7630afd37fc14a52ec0a72a5a72b18c`.
- `bun run hooks:parity` — 13 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` — 1434 pass / 0 fail.
- Lesson recorded for N1: `learnings/LESSONS.md` + `learnings/history/2026-09-16-operation-input-all-accounts.md` in the registered checkout, left for operator commit.
