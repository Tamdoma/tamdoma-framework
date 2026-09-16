# Implementation report: registry-allowlist

## Changed files and reasons

- `.claude/hooks/validation/validate-spec-path.ts` — one `prefixedPattern` for `deploy-accounts.yaml` after the `partner.yaml` entry in `buildRootControlPatterns` (plan D1, criterion 1).
- `.claude/hooks/validation/validate-deploy-accounts.ts` (new) — `validateDeployAccounts(filePath, content)`: path-gated to `.spec/shared/infrastructure/deploy-accounts.yaml` via `normalizeRepoRelative`; `js-yaml` parse of full content (parse failure blocks); each object entry of `accounts` has present `cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`, `github_token_env` checked against `^[A-Z][A-Z0-9_]*$`; block message names the field and the rule (plan D2, criteria 2–3).
- `.claude/hooks/index.ts` — import plus direct call in `validatePathStateAndBatch` after the spec-path gate, pushing `{ hook: 'deploy-accounts', ... }`; not profile-registered because `validation-profile.test.ts` pins `EXPECTED`/`CANONICAL_ORDER` (plan D3).
- `.claude/hooks/tests/validate-deploy-accounts.test.ts` (new) — owner test file; temp project root + in-process `preWriteValidation`, four cases covering criteria 1–3 (plan D4–D5).
- `.claude/hooks/checksums.json` — regenerated last via `generate-checksums.ts` (plan D6).

## Commands run

- `bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts` — red before code (0 pass, 4 fail: path blocked as malformed control-plane), green after (4 pass, 11 expects).
- `bun run hooks:selftest` — 1433 pass, 0 fail across 99 files.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` docs only).
- `bun run hooks:typecheck` — clean.

## Base and head

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` (AKROGON_BASE)
- Head: `bee961cca` on branch `registry-allowlist`

## Known limitations

- The content check enforces only the env-name pattern on present `*_env` fields; required fields, `additionalProperties`, and non-credential shapes stay with `deploy-accounts.schema.json` consumers. `accounts` absent, non-array, or non-object entries are allowed. Intended scope per design, flagged in plan.md's open limitation.

## Unverified criteria

None. All four done-criteria verified with pasted evidence above.
