# Implementation report: readiness-by-operation

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Head: `6f8a097f7` — `readiness-by-operation: readiness items follow the chosen operation`

## Changed files and reasons

- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `accountEnvVars` narrowed to required vars (D1); `githubTokenItem(account, repoId)` yields `operator_dashboard_action` in all four cases, `pass` on `repoId` or visible token (D2); `accountItems`/`buildReadiness` thread `repoId` via new `provision?` param, doctor call site passes `handoff.inputs.provision` (D3); both `githubAppItems` gh-API failure returns become `automated`/`pass` with `probe-failed:` derived value (D4); `future_mutating_token_scope` becomes `automated`/`pass` (D5); `secretItem` untouched (D6).
- `.claude/skills/dev-cf-workers-setup/kit/quickref.md` — one replacement sentence at :25 (D7).
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — updated four existing assertions (four-class rename, `github_token_env` class, env-template optional names, repair template); added three tests for criteria 1–3 (D8).

## Commands run

- `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — red before code: 16 pass / 6 fail (criterion 1 on `operator_secret` count, criterion 3 on class). Green after: 20 pass / 2 fail.
- `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac bun run hooks:parity` — 13 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:typecheck` — exit 0 (worker).

## Known limitations

- `provision_handoff reserves the prep-owned project config…` and `provision_handoff creates an absent repo only with explicit greenfield policy` fail with `posix_spawn 'git' ENOENT` from `repo-provision.ts:82`. Reproduced identically on a detached worktree of base `d6e72a030` (17 pass / 2 fail there) — pre-existing environment issue, unrelated to this leaf.
- A failed `user/installations` probe now reports `pass` with the failure in `derived_value`; a gh token unable to list installations no longer surfaces as `action_required` on the app item (accepted per design — probe is informational).

## Unverified criteria

None. Criteria 1–4 verified by the three new tests and quickref diff; criterion 5 verified above (the skill test file's only failures are the two pre-existing ones reproduced at base).
