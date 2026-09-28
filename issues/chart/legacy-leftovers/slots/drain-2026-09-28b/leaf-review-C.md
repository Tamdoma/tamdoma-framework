# Leaf review C, drain 2026-09-28b

## satellite-approval-gate
### manual-gate-entry
- Criterion 5. Evidence: `admin-satellite-approve/scripts/resolve-gate.ts:72-76,117,122-124,53-56`. Approval also needs a fresh passing `review_results` entry per site with an empty repairs list, and a ledger domain name for every site. Passing fresh readiness alone throws `SATELLITE_APPROVAL_REVIEW_MISSING`. Replace "with passing, fresh `network-deploy-readiness.json`" with "with passing, fresh `network-deploy-readiness.json`, a fresh passing `review_results` entry and ledger domain name per site, as the fixture network already provides".
- Criterion 4. Evidence: `workspaces/seo/satellite-network/test/run-fixture-network.ts:510,806`. Two calls exist, the v1 one at :510 and the v2 one at :806. Replace "stops calling `setCheckpointGate`" with "stops calling `setCheckpointGate` at :806. The v1 call at :510 leaves with remove-legacy-route and is not touched here".

### status-current-state
- Criterion 2. Evidence: `gather-network-state.ts:289,218`. `nextAction(state, haltReason, auditStatus)` has no input that can tell awaiting-approval from approved. Approval writes the network state `approved` (`resolve-gate.ts:214`) and the ledger (`:208`). Replace the first sentence with "`gatherSite` reads the network state from the ledger and passes it to `nextAction`, which returns "Await operator approval: /admin-satellite-approve <network_id>" for an audited, passing site while the network is not approved, and a distinct action once the network state is `approved`".
- Why. Evidence: `dev-render-satellite/scripts/render-sites.ts:553-557`. The appended entry carries `AUDIT_FAILED`, not the audit halt code. Replace "(`render-sites.ts:548-558` appends one failed entry per audit halt)" with "(`render-sites.ts:548-558` appends a failed `AUDIT_FAILED` entry on each audit failure)".

## audit-prose-and-log
### prose-variance
- Why. Evidence: `test-audit-satellite-network/scripts/audit-core.ts:840-846` is the `check-link-payload` result. The strip and split are at `:860-862` inside `checkLlmTic` (`:859`). Replace "`audit-core.ts:840-846` strips the whole page and splits on `[.!?]`" with "`audit-core.ts:860-862` strips every page and splits on `[.!?]+`".

### comparison-log
No disagreements.

## plain-fixes
### browser-jsconfig
No disagreements.

### unit-spec-yaml
No disagreements.

## route-source-map
### page-map
- Criterion 3. Evidence: `render-paragraph-coverage/scripts/lib/route-pairing.ts:15-29`. Pairing already has a composition-maps route (`customMapRoute`, `templateMapsContainSlug`) before the final-segment fallback. The criterion does not say what happens to it. Append: "The composition-maps lookup and the final-segment fallback in `pairOne` are removed, so the map is the only pairing source."
- Criterion 5. Evidence: `package.json:41-50,67`. The map gate negatives (missing dist route, disagreeing `route`) live in `dev-build-astro`, whose gates run as `node scripts/verify-*.js --self-test` scripts, not under `validators:verify-render-coverage-fixtures`. Split the criterion: "Coverage fixtures under `bun run validators:verify-render-coverage-fixtures`: two nested routes sharing a final segment, a `content` reference to a list, form-error and 404 copy. Gate negatives under a new `test:page-map` script in `package.json` running the map verifier with `--self-test`: a map missing a dist route, and a data file whose `route` disagrees with the map, each fail with a named error." Add `package.json` to owned surfaces.

### changelog-links
No disagreements.

## cf-deploy-fixes
### noindex-deploy
- Why. Evidence: `dev-cf-workers-deploy/scripts/deploy-core.ts:450-456` halts `INVALID_CONFIG` and carries the finalizer message. `SITEMAP_FINALIZER_STALE` is the message text from `dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js:181`. Replace "prep halts `SITEMAP_FINALIZER_STALE` (`deploy-core.ts:450-456`)" with "prep halts `INVALID_CONFIG` with the `SITEMAP_FINALIZER_STALE` finding (`deploy-core.ts:450-456`, `sitemap-finalizer-check.js:181`)".
- Criterion 2. Evidence: `deploy-core.ts:1530`. The only call site is guarded by `dryRun` and receives `workers_dev_url`. Append: "The skip is decided at the `verifyDeployedSitemap` call site (`:1530`) and recorded in `sitemap_verification` as `{skipped: true, reason: "all_noindex"}` beside the existing `dry_run` reason."

### pitch-workers-dev
- Criterion 4. Evidence: `package.json:14,97`. No script runs `dev-cf-pages-deploy/test`, only schema generation and a typecheck. Replace "The skill's test suite passes" with "`bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` passes, added to `package.json` as `test:cf-pages-deploy`". Add `package.json` to owned surfaces.

## phase-commits
### step-commits
- Criterion 2. Evidence: `hooks/validation/validate-handoff-schema.ts:1251,1288,1292`. A handoff declares `outputs.deliverable_dir` and `outputs.log_path`, not a list of output paths. Replace "Output paths come from the finished dispatch's handoff `outputs`" with "The staged set is every changed file under the finished dispatch's `outputs.deliverable_dir`. Log-type skills with no `deliverable_dir` commit nothing."
- Criterion 4, missing item. Evidence: `settings.json:122-146` names posttool-skill, posttool-read and posttool-taskstop-skill only. `posttool-git-executor.ts` is not wired, so deleting it changes no hook wiring. Append: "`settings.json` needs no change, recorded in the report."

## legacy-leftovers
### remove-operator-bootstrap
- Criterion 2. Evidence: `hooks/validation/validate-handoff-schema.ts` has no entry for the skill. The entries are in `hooks/tests/validate-handoff-schema.test.ts:4356-4362`. Replace "`hooks/validation/validate-handoff-schema.ts` entries and test" with "the seven rows in `hooks/tests/validate-handoff-schema.test.ts:4356-4362`".
- Why and criterion 2. Evidence: the remove-legacy-route worktree keeps the runbook lines at `runbook.md:14,60` and the test pins at `test-satellite-network-blueprint.ts:110,469`. Main has them at `runbook.md:14,132` and `:135,541`. Replace the line numbers with "the two runbook sentences naming the skill and the two `test-satellite-network-blueprint.ts` pins (the skill list entry and the row 8 runbook check)".
