# Merged map: satellite-network-operations

## Classification
- (A) R6 fixed by 65d43c03b: `network-paths.ts` is the single declaration and the artifact root is repo-root `seo/...`; residual raw joins in two consumers and a doc line. (B) listed R6 open citing `orchestrator-wrapper.ts:95`; that line writes `07-build` under `siteRoot`, which is now the repo-root artifact root, so the location split is gone.
- (A) R11 fixed: `admin-bootstrap-operator-ds` exists and the runbook names it. (B) listed no producer; the skill is the producer.
- (both) R1, R2, R3 hash/headers/audit-dist, R4, R5, R7, R8, R9, R10, R12 open; nothing owned by an open leaf.

## Forks
- (both) State authority from one shared table, producers write site state, preflight accepts the real pre-deploy state. (B) derive from the schema enum; (A) a table module beside network-paths.ts that the schema test checks. Same outcome.
- Republish: (A) operator-gated `live->built` edge; (B) `deploy_mode: update`. Operator question.
- (both) Hash: one shared treeHash, fail closed, producer-side fixtures, baseline in ledger.
- (both) Headers gate removed for satellite.
- (both) Liveness: settle step plus configurable attempts. `liveness_check_required`: (A) remove; (B) operator question. Operator question.
- R1 rebuild-and-compare and enrichment record: (A) drop; (B) leaf. Operator question.
- Site identity input: (A) plain required `site_url` input; (B) new `type: env` class. Merged: plain input; a new manifest type for one field is more machinery than the failure warrants.
- Config migration: (both) boundary gate at load; (B) also a migration step. Operator question.
- Contract coverage: (A) one row plus producer-side contract test; (B) derived graph tool. Operator question.
- (both) Audit dist path to `07-build/dist`, lighthouse flag plus halt split, workers `repo_subdirectory`.
- Operator DS: (A) fixed; (B) required input verified at dispatch. Merged: fixed, doc line only.

## Pitfalls
(both) rebuild fixtures from the producer side; (A) pitch liveness loop duplicate; (B) wrangler whoami flag; (B) runner-paths adjacency: satellite paths use network-paths.ts, not resolveRepoPathField, so no sequencing dependency.

## Split
(A) six issues, nine leaves. (B) nine issues, sixteen leaves. Merged: A's split; B's provenance issue collapses to the site-identity leaf if the operator drops rebuild-and-compare; B's contract-graph issue collapses into the hash leaf if the operator picks row plus test; B's operator-DS issue is dropped as fixed.
