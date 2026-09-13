# Brief: hash-and-baseline

## What
One tree-hash function shared by anonymizer and deploy, a fail-closed freshness gate with its baseline in the ledger, the satellite noindex headers gate removed, and a producer-side contract test.

## Why
`.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts` and `dev-anonymize-dom/libraries/tree-hash.ts` hash the same tree differently, so `preflight/index.ts:51-52` can never match a real record and passes only when no hash was recorded. `preflight/index.ts:59-72` demands a `_headers` noindex file no phase produces, and satellites exist to be indexed. `test/_helpers/site-fixture.ts:35-45` stamps the recorded hash with deploy's own function. The blueprint contract table `.claude/workspaces/seo/satellite-network/satellite-network.md:139-145` has no anonymize -> deploy row.

## Done-criteria
1. `dist-tree-hash.ts` is deleted; preflight imports `treeHash` from `dev-anonymize-dom/libraries/tree-hash.ts`.
2. Preflight halts with a dedicated code when no recorded hash exists and when it mismatches; the baseline is read from the ledger phase_log `output_hash` written by the anonymizer phase, not from a file beside the artifact.
3. `assertHeadersNoindex` is removed from satellite mode; the pitch lane check at `deploy-core.ts:188-190` is unchanged.
4. `satellite-network.md` Phase Contracts gains the `per-site-dom-anonymize -> per-site-deploy` row. A contract test under `dev-cf-pages-deploy/test/` runs the real anonymizer on a fixture tree and proves preflight accepts its recorded hash; site-fixture.ts no longer computes the hash itself.
5. Fixtures: recorded hash absent halts; mismatched halts; anonymizer-produced passes. All deploy tests pass.
