# Review B: repair-shutdown-deploy

Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
Reviewed head: `d6d4bcce7`
Verdict: `nits`

Blind review. No peer review read. No questions posed.

## Scope check

97 files changed, all inside the two owned skills plus `package.json` and one hooks-test allowlist repair. Deletions are only `deployer-mock.ts` and the retired `site-a/b/c` fixture files (renamed to `site-1/2/3` and migrated). No `AREA.md`, human doc, or legacy route file is touched, matching plan step 18 and the design exclusion of legacy deletion. The new `anonymizer-*` files are 0.3.0 fixture markers, not code changes.

## Decisions and criteria

- D1 contract: teardown builders and shutdown parser agree field for field (`mode`, `site_id`, `site_root`, `deploy_log_path`, `dry_run`, `routes`, `restore_source_dist` on restore). Old keys gone from code and docs, grep-clean.
- D2 dispatch: run-per-site peeks `inputs.mode`; both discriminators and unknown mode halt as specified. deploy-core diff is one re-export line.
- D3 baseline: hash compared before any copy, mismatch carries both hashes. Restore skips the receipt comparison correctly since the receipt holds the edited hash, and asserts snapshot equality instead.
- D4 resolution: 0.1.0 only with recorded evidence, slug to sitemap to dist mapping, named halts for version and target. No import cycle by construction (result union).
- D5 edit: exact-href match for both quote styles on a site-prefixed mkdtemp copy, inner text kept, traversal guard, source never written, minimum one removal per route.
- D6 upload: receipt-resolved account, version plus whoami unless dry run, no quota or ledger. No new flags, no adapter returns auth or quota.
- D7 receipt: spread preserves hosting and account fields and the build record hash; new hash, link fields, deployment id, timestamps, invocations, liveness set. Schema addition is optional-only with `required` untouched.
- D8 restore: snapshot-seeded copy with hash equality assert, receipt false with null timestamp. Abort without restore never invokes deploy.
- D9 live verify: per-route presence eval with halt-on-true and the mock contract preserved, zero routes refused.
- D10 fixtures: migrated 0.4.0 plus checked-in 0.3.0, matching sitemap, plan, pages, and dist with body plus footer links and surviving dilutors.
- D11 mock retired: deleted, no references outside closed-issue history. Default-entry case now asserts success.
- D12 proof: self-contained env, OS temp root printed, stage 1 plus cooldown plus stage 2 plus abort plus 4 negatives. Package script and verify:core entry present.
- C1-C7: each holds on the evidence below.

## Verification evidence (this seat)

- Recomputed all 5 fixture receipt hashes independently with repo `treeHash`: all match, including the 0.3.0 anonymizer `output_dist_hash`.
- Inspected the recorded artifact `/tmp/shutdown-proof-hn5kwt`: both ledgers `archived`, receipt keeps hosting fields with `link_removed` true and a new hash, work copy has 0 client refs with anchor text and dilutor surviving, tag-stripped equality to the original true.
- Read shutdown-core, link-resolution, teardown-core diff, dispatch, preflight, schemas, key suite cases, proof env handling, and all 8 docs in full against the plan.
- Confirmed defect-allowlist repair is the only hooks-test change and follows the run-delete-worker precedent.
- Cited implement-run evidence for suites (fixtures 26/26, proof PASS, deploy tests 98 pass with 1 credential skip, parity, contracts, scan, selftest 1895 green). No rerun was needed: no code changed under review and no evidence was missing.

## Findings

N1 (docs): the deploy SKILL.md `phases/shutdown` table row says "Do not invoke for Workers deploys", which misreads since shutdown deploys to Workers. Intent is never agent-dispatched. Suggest "Never dispatched as an agent route" in the use-when column.

N2 (production readiness): shutdown writes receipts through validated `writeJsonAtomic`, so a live frozen receipt violating `deploy-log.schema.json` (notably the `site_id` pattern) would fail the write. Real-network precedent (fixture-network `site-1/2/3`) suggests live ids conform, but confirm receipt validity during the sacrificial first run.

## Accepted without finding

- M1/M2/M3 test authorizations (work copy assertions, README-filtered manifest compare, Pages mutation for failure injection): test-only, proof value preserved, recorded in the report.
- Non-dry-run branch covered by review only, and Workers-only upload: both recorded as limitations with the operator-run fallback.

## Prior phase note

No `positions-B.md` or `rebuttal-B.md` exists because debate is off, as expected.
