# Review B: registry-allowlist

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` — Reviewed head: `bee961cca`

## Diff inspected

- `validate-spec-path.ts`: one `prefixedPattern` for `deploy-accounts.yaml` after `partner.yaml`, family `control-plane`, scope `root`. Matches plan D1 and design verbatim.
- `validate-deploy-accounts.ts` (new): path-gated via `normalizeRepoRelative`; `js-yaml` full-document parse; per-entry `*_env` check against `^[A-Z][A-Z0-9_]*$`; block message names field + rule + offending value. Matches plan D2.
- `index.ts`: direct call in `validatePathStateAndBatch` after the spec-path gate, `hook: 'deploy-accounts'` result entry. Matches plan D3; avoids the pinned profile tables.
- `validate-deploy-accounts.test.ts` (new): real `preWriteValidation` in-process under a temp project root; asserts message content, not just flags. No mocks of the unit under test.
- `checksums.json`: regenerated; large reorder is generator walk-order noise (known lesson 2026-09-14). Verified: base file was stale — `check-skill-deps-sync.ts` content at base already hashed `036fd9…` while base checksums pinned `259769…`; new file hashes match current content for all touched files.

## Criteria check

1. `decideSpecPath` admits the registry path, blocks `other.yaml` — tested, and I reproduced the pre-change block independently during planning.
2. Schema-complete document allowed on Write — tested through the real pipeline.
3. `cf_api_token_env: "cf-api-token"` and `github_token_env: "MY TOKEN"` block with field name + `^[A-Z][A-Z0-9_]*$` in the message — tested, message asserted.
4. `bun run hooks:parity && bun run contracts:verify` — re-run by reviewer: parity 13/0, contracts ok (pre-existing `outputs_written` warnings only).

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts` — 4 pass, 0 fail.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok`.
- Checksum spot-check: all four touched files' sha256 match `checksums.json` entries.

## Findings

None. The scoped check (env-name pattern only, no document-shape enforcement) is the design's explicit boundary and is recorded as the plan's open limitation, not a defect.

## Verdict

ready
