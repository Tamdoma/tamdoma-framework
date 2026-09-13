# Review B: hash-and-baseline

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6` · Reviewed head: `52b48b375`

## Verification evidence

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 50 pass, 1 skip (credential-gated smoke), 0 fail.
- `AKROGON_BASE=7e08439… bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio only).
- `grep -rn "dist-tree-hash\|MISSING_HEADERS_NOINDEX_RULE\|assertHeadersNoindex" .claude/` — no residue outside the deleted file's history.
- No `AREA.md` in the diff; area-index check not applicable.

## Criteria check

1. `dist-tree-hash.ts` deleted; preflight imports `treeHash` from `dev-anonymize-dom/libraries/tree-hash` — met.
2. `assertBuildFresh(siteRoot, recordedHash)` halts `MISSING_RECORDED_HASH` on null/empty baseline, `STALE_BUILD_DETECTED` on mismatch; baseline is `readRecordedOutputHash` = latest `completed` `per-site-dom-anonymize` `phase_log` `output_hash`. Skipped entries are correctly bypassed (a skip means unchanged inputs, so the prior completed baseline stays valid). Empty-string `output_hash` on a completed entry still fails closed via `!recordedHash`. Met.
3. `assertHeadersNoindex` and its call removed; `MISSING_HEADERS_NOINDEX_RULE` swapped for `MISSING_RECORDED_HASH` in `HALT_CODES`, schema enum, quickref (schema-parity test enforces the triple). Pitch `verifyPitchArtifact` untouched. Met.
4. Blueprint row `satellite-anonymize-deploy-hash-baseline` / `PCC-SAT-027` validates under `contracts:verify`; `anonymize-deploy-contract.test.ts` runs the real `runPipelineFromParts` and proves accept + absent + tampered; `site-fixture.ts` stamps the ledger from the emitted report and never calls `treeHash`. Met.
5. Fixture absent/mismatch/anonymizer-produced cases all covered; suite green. Met.

Extras in the diff, both correct: `wrangler-runner.ts` `env: { PATH: process.env.PATH }` on the `--version` spawn (root-cause fix for a pre-existing red suite, mirrors `runOnce`), and `chmod 755` on the fixture shim (required once the spawn actually resolves it).

## Findings

- **N1 (Nit):** No production code writes a `per-site-dom-anonymize` `phase_log` entry today — the anonymizer never touches the network ledger and the wrapper records only `skipped` entries. Real deploys will halt `MISSING_RECORDED_HASH` until orchestration (state-authority leaf scope) records the entry. This is the intended fail-closed posture and is already flagged in `plan.md`; recorded here so the aggregate verdict sees the dependency.

## Verdict

`nits` — all done-criteria met, checks green, one cross-leaf dependency noted.
