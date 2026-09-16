# Review A: registry-allowlist

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` (AKROGON_BASE)
Reviewed head: `bee961cca` on branch `registry-allowlist`

Debate: off (`debate: no`); no positions-A/rebuttal-A expected or present.

## Diff inspected

- `.claude/hooks/validation/validate-spec-path.ts` — one `prefixedPattern` for `deploy-accounts.yaml` after `partner.yaml` in `buildRootControlPatterns` (D1). Matches plan verbatim.
- `.claude/hooks/validation/validate-deploy-accounts.ts` (new, 70 lines) — path-gated via `normalizeRepoRelative`; `js-yaml` parse blocks on failure; per-entry `*_env` fields checked against `^[A-Z][A-Z0-9_]*$`; block message names field and rule (D2).
- `.claude/hooks/index.ts` — direct call in `validatePathStateAndBatch` after spec-path gate, `{ hook: 'deploy-accounts', ... }` result shape, early return on block (D3). Not profile-registered, so it is BLOCK-always as planned.
- `.claude/hooks/tests/validate-deploy-accounts.test.ts` (new, 74 lines) — temp-root + in-process `preWriteValidation`, 4 cases (D4–D5).
- `.claude/hooks/checksums.json` — regenerated (D6).

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts` — 4 pass, 0 fail, 11 expects.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok`; warnings only in pre-existing `test-audit-backlink-portfolio` docs (unrelated).
- Checksum freshness: re-ran `generate-checksums.ts`; only `_generated` timestamp changed, all file hashes already current. Timestamp restored.
- Live contracts: `normalizeRepoRelative` exported at `infrastructure/paths.ts:84`; `js-yaml` is a root dependency (`package.json:107`); Edit path reconstructs post-edit content in `getContent` so the check sees real content on Edit too.
- Test document checked against `deploy-accounts.schema.json`: all required fields present, `additionalProperties: false` respected — criterion 2's "schema-complete" claim holds.
- No AREA.md files in the diff; area check not applicable.

## Findings

None. No Fix, no Nits.

Notes within scope, not defects:

- `accounts` absent/non-array/non-object entries pass the hook — explicitly scoped out by design ("content check adds only the env-name pattern") and flagged in plan's open limitation. Consumer schema owns document shape.
- Non-string `*_env` values (e.g. a number) block via the `typeof value !== 'string'` branch — stricter than the letter of criterion 3 but consistent with the env-name-only rule.
- Report's "Commands run" section matches what I re-ran; no unverified criteria claimed.

## Verdict

`ready`

## Merge evidence

- Rebase: `d6e72a03..bee961cca` onto `origin/main` `bf140b325` — clean, no conflicts. Rebased head: `925ac3152`. AKROGON_BASE refreshed to `bf140b325bcffde9bf3a41bf8412516742558b30`.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `test_changed` (parity + contracts with AKROGON_BASE) — green.
- `bun run hooks:selftest` — 1433 pass, 0 fail across 99 files.
