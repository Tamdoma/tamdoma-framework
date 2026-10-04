# Slot B review — 2026-10-03

Base: `23fe386316be7f45e4d79e3eb171c936653a109c`
Reviewed head: `cb5259b7f7ad78ce9302dbe84e484cb640501ef0`
Verdict: **nits**

## Scope and evidence

Reviewed the initial diff against brief criteria 1–4, plan D1–D9, the design exclusions, all six verdict fragments folded into implementation/report.md, the package script wiring, and the live production/schema contracts behind the changed fixtures. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. Worktree remained clean. No code was changed or committed.

Opened docs/reference-index.md, .claude/skills/AREA.md, the satellite workspace README.md and runbook.md, write-network-link-plan/test/README.md, and arch-differentiate-satellite-anatomy/SKILL.md. The documented behavior change is fixture-mode wiring as test:network-link-plan, and package.json agrees. No AREA.md file changed. The untouched workspace/operator docs make no changed runner-reporting promise that needs correction.

The report's final executable head is 7b91d4695. The later cb5259b7 commit adds commit-message source trailers and changes no files, so its recorded green proofs apply to the reviewed code:

- Criterion 1: the report records all 22 retained automated owned scripts passing alone. Confirmed the added directory sweeps and both extended scripts are in framework:verify:core. Operator-only live/integration lanes remain manual under plan D5 and the documented run instructions.
- Criterion 2: checked deleted asserters/stubs/fixtures against live callers. The two status asserters have no callers and their guarantees are covered by CONTENT_HASH_NO_OP and direct postRender negative cases. The audit setup stubs have no consumers. The removed sitemap freezes lost their consumers in f92040ce9. Provider evidence files are unconsumed historical artifacts. These dead files themselves guarded no behavior. No active assertion was deleted with them. The report records the surviving suites green and names the live negative cases.
- Criterion 3: reran `bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts ./.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts ./.claude/skills/dev-render-satellite/test/record-expectations.test.ts`: exit 0, 4 pass, 0 fail, 20 assertions. All three seams retain both failing names and a failure result. Reviewed their main callers for propagation to non-zero exit.
- Criterion 4 and configured parity/contracts/test/test_changed: reused the report's completed hooks:parity and contracts:verify results. No executable change follows those runs. test_changed uses those same two commands with the recorded base.
- Configured selftest had no result in the implementation report, so ran `bun run hooks:selftest`: exit 0, 2059 pass, 0 fail, 13152 assertions, 131 files, 94.79 seconds. This closes the missing configured-check evidence.

The changed expectation/fixture sources are substantive: 1b06d5f78 adds the photo-gate phase; 3a60ccc27 introduces config 0.6.0 and link-plan 0.2.0; 377c4a5a9 makes writer links body-only; live provider schemas require google_business_profile; network-plan.ts supplies the cumulative identity blacklist; live parent/group and contact-pool contracts explain the draw adjustments. The re-recorded peer files are test inputs, while expected outcomes remain independent assertions. The cache resets use the existing repo-paths helper at both environment boundaries and preserve the batch coverage that revealed interference.

No checks were rerun beyond the missing selftest evidence and the specific runner-test concern. No merge_checks were run. No environment files or live external services were accessed.

## Fixes

None.

## Nits

### N1 — Retained partner sitemap freeze has an incomplete contract citation

Concern: question-records.test.ts:219–233 still compares a generated partner_business sitemap against historical serialized bytes. The verdict row names only that comparison. SKILL.md:130 requires byte-identical repeated invocations with the same input, which establishes repeat determinism but does not itself require a historical fixture's exact output across generator changes. Name the historical compatibility consumer, or judge whether meaning plus repeat determinism is the intended proof.

Deferred: the test passes today, its historical introduction explicitly retained the partner-business regression, and this review has no real current producer change or consumer output demonstrating a false failure. Uncertainty about its consumer alone does not meet the Fix bar. Promote to Fix if a real intended/schema-valid producer output is blocked solely by this freeze, or a demonstrated guarantee failure escapes its retained replacement coverage.

### N2 — The phase aggregation branch lacks a direct two-failure proof

Concern: run-fixture-network.ts:976–994 introduces a separate phase-results collector. The new run-fixture-network.test.ts exercises executeSteps, so restoring first-failure behavior only in the phase loop would leave that test green. A small phase-boundary proof could cover that branch without repeating the full fixture build.

Deferred: the current phase loop visibly collects failures and exits non-zero, the reported full fixture run is green, and the added test already proves the brief's two-failure outcome at this runner's step seam. This is additional coverage, not a demonstrated broken result. Promote to Fix if two real failing phase modules fail to report both names, or a phase-specific acceptance outcome has no effective proof.

## Operator actions

None.

## Test-Change trailers

Read the changed-file rule in /home/ivan/Work/infra/akrogon/src/test-files.ts. Every changed pre-existing test/harness/fixture path in this diff has an exact-path trailer in cb5259b7. The new .test.ts files need no existing-expectation source. package.json is outside this path rule, so its additional trailer is harmless. Judged the trailers against the cited verdict rows and their live/upstream sources above, rather than treating a trailer alone as proof. shutdown-proof.ts cites a misnamed `run-fixtures.sh` row, but the identifiable U6 shutdown-proof row and criterion 3 provide the substantive source.

```text
Test-Change: .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts verdicts-u6 row run-fixtures.sh: converted to runSteps collect-all aggregation (criterion 3)
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts verdicts-u2 row: resetRepoRootCache around CLAUDE_PROJECT_DIR (latent batch interference)
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/byte-freeze/info_or_blog.sitemap.json verdicts-u2 row: deleted, consumer removed in f92040ce9
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/byte-freeze/review_or_comparison.sitemap.json verdicts-u2 row: deleted, consumer removed in f92040ce9
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/control/satellite-network-config.json verdicts-u2 row: re-recorded to 0.6.0 (link_payload_config dropped)
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/sites/site-5/01-persona/persona.json verdicts-u2 row: re-recorded persona 1.1.0 ed-10
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/sites/site-5/03-ia/sitemap.json verdicts-u2 row: re-recorded with contact+thank_you pages
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/sites/site-5/04-content/dilutors.json verdicts-u2 row: re-recorded from a real run
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/sites/site-5/04-content/link-plan.json verdicts-u2 row: re-recorded 0.2.0 naked site-placement home
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/providers-undersized.json verdicts-u2 row: added required nullable google_business_profile
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/providers.json verdicts-u2 row: added required nullable google_business_profile
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts verdicts-u2 row: repaired (0.6.0 config, need 36, cache reset)
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts verdicts-u2 row: repaired draw slice 22->36, non-vacuous
Test-Change: .claude/skills/arch-discover-providers/test/evidence/provider-observations.2026-09-22.json verdicts-u2 row: deleted, unconsumed run artifact
Test-Change: .claude/skills/arch-discover-providers/test/evidence/queries-2026-09-22.txt verdicts-u2 row: deleted, unconsumed run artifact
Test-Change: .claude/skills/arch-discover-providers/test/evidence/run-2026-09-22.log verdicts-u2 row: deleted, unconsumed run artifact
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts verdicts-u2 row: cycle opens all 5 sites + cache reset
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-generic.md verdicts-u2 row: runner fixture updated for current plan fields
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md verdicts-u2 row: runner fixture updated for current plan fields
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md verdicts-u2 row: runner fixture updated for current plan fields
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts verdicts-u2 row: updated for identity_blacklist, page-record/contact pools, chrome.json, GBP
Test-Change: .claude/skills/cast-satellite-status-report/test/asserters/byte-identical.ts verdicts-u4 row: deleted, zero callers; CONTENT_HASH_NO_OP covers determinism
Test-Change: .claude/skills/cast-satellite-status-report/test/asserters/no-external-resources.ts verdicts-u4 row: deleted, zero callers; NO_EXTERNAL_RESOURCES cases call postRender directly
Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts verdicts-u5 row: runAllChecks/reportCheckResults collect-all (criterion 3)
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/AUDIT_SKILL_VERSION_DRIFT/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/BROWSER_CORE_CONNECTION_LOST/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/CLIENT_LINK_PAYLOAD_MISSING/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/DILUTOR_LIVENESS_FAILED/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/EXIFTOOL_VERSION_MISMATCH/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/IMAGE_SLOT_MISSING/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/INSUFFICIENT_SITES/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/LIGHTHOUSE_SAMPLE_DRIFT/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/LIGHTHOUSE_SAMPLE_TOO_SMALL/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/LIGHTHOUSE_VERSION_MISMATCH/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/LLM_TIC_DETECTED/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/MISSING_INPUTS/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/SCHEMA_VALIDITY_FAILED/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/SENTENCE_LENGTH_VARIANCE/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/SITEMAP_OR_ROBOTS_INVALID/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/STALE_PAYLOAD_DETECTED/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/THRESHOLDS_NOT_CALIBRATED/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/TOKENIZER_VERSION_MISMATCH/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/byte-identical/setup.ts verdicts-u4 row: deleted, identical 2-line stub with zero importers
Test-Change: .claude/skills/write-network-link-plan/test/README.md verdicts-u3 row: records test:network-link-plan wiring for fixture mode
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/evidence/best-tucson-hvac.json verdicts-u3 row: re-recorded sha (pre-footer-link body)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/network-config.json verdicts-u3 row: bumped to 0.6.0, dropped link_payload_config
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts verdicts-u3 row: fixture model/effort pins + fork transcript
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts verdicts-u3 row: per-site link-plan + chromePlan in RENDER_CTX
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/negative-suite.ts verdicts-u1 row: row lookup adjusted for run-on failure semantics
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts verdicts-u1 row: collect-all failure reporting + injectable executors (criterion 3)
Test-Change: .claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts verdicts-u1 row: repaired phase count 14->15 (blueprint gained network-photo-gate)
Test-Change: package.json verdict fragments u1-u6 wiring: 8 scripts added, 2 extended, 9 verify:core segments
```

## Merge pass — 2026-10-03

Prior reviewed head: `cb5259b7f7ad78ce9302dbe84e484cb640501ef0`. Old base: `23fe386316be7f45e4d79e3eb171c936653a109c`. Rebase target and refreshed AKROGON_BASE: `85ffb8cc32f7d49bd76f1a3049e81ee24e813023`. Resolved head: `384c9ad9681a16d5b8ca948c515d2e0cdd07e457`.

Resolved the package.json conflict by keeping main’s guarded sequential/all-failure runner and fast baseline, then appending this leaf’s nine retained satellite suite registrations. All eight other commits are patch-equivalent. No test expectation changed during resolution.

```text
 1:  c1bef44ea =  1:  b2d88bcc3 test(satellite-network): aggregate all fixture-runner failures + repair v2-parallel phase count
 2:  54e603ae4 =  2:  0ec370c66 test(satellite): drop dead asserters and unused fixture stubs
 3:  eb239ba5e =  3:  f9652e190 test(admin-satellite-network-decommission): report every shutdown-proof failure
 4:  0abf1e1d6 =  4:  d4ec57a0d test(satellite): repair 5 red test files, drop orphaned fixtures and evidence (u2)
 5:  a77fdc566 =  5:  cefe4ebcc test(write-satellite-content): repair phase-close and readable-outbound-links reds
 6:  1591bb1a6 =  6:  353cbb206 test(dev-render-satellite): record every failing expectation check
 7:  c148fb08d =  7:  0a2c1c7c5 test(satellite): reset repoRoot cache around CLAUDE_PROJECT_DIR e2e runs
 8:  7b91d4695 !  8:  e9a914c4a test(satellite): wire kept verdicts into verify:core scripts
    @@ package.json
          "replay:factory-update": "bun .claude/skills/admin-factory-update/test/replay-consumer.ts",
          "replay:satellite-update": "bun .claude/workflow/scripts/run-satellite-update-replay.ts",
     @@
    -     "test:script-execution-gate": "node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test",
          "test:variant-parity": "bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test",
    -     "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run framework:verify:core",
    --    "framework:verify:core": "bun run hooks:verify:core && bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint && bun run contracts:verify && bun run skills:scan && bun run sections:scan && bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run validators:verify-mockup-coverage-fixtures && bun run validators:verify-render-coverage-fixtures && bun run validators:verify-image-slot-coverage-fixtures && bun run validators:verify-repo-paths-fixtures && bun run validators:verify-motion-vocabulary-fixtures && bun run test:motion-coverage && bun run test:mockup-prefix && bun run test:script-execution-gate && bun run validators:verify-secret-env && bun run validators:verify-secret-env-index && bun run test:ahrefs-env-runner && bun run test:ahrefs-client && bun run test:index-urls-runner && bun run test:content-quality && bun run test:report-coverage && bun run test:redirect-continuity && bun run test:local-business-coverage && bun run test:markdown-field-coverage && bun run test:canonical-section-coherence && bun run test:composition-rules && bun run test:section-required-fields && bun run test:section-content-purity && bun run test:canonical-data-sources && bun run test:n1-content-source && bun run test:analytics-id-gate && bun run test:gtm-import-gate && bun run test:analytics-apply-gate && bun run test:consent-jurisdiction && bun run test:schema-conformance && bun run test:sitemap-finalizer && bun run test:site-url && bun run test:sitemap-shape && bun run test:nav-closure && bun run test:nonindexable-archetypes && bun run test:section-traceability && bun run test:extract-template-family && bun run test:page-map && bun run integrations:verify && bun run test:integrations && bun run test:audit-design-impeccable && bun run test:factory-update && bun run test:schema-version-bumps && bun run test:satellite-network-blueprint && bun run test:satellite-network-paths && bun run test:mockup-refine && bun run test:lens-connector && bun run test:cf-workers-deploy && bun run test:token-contrast && bun run test:satellite-tokens && bun run test:font-delivery && bun run test:font-inputs && bun run test:variant-plan && bun run test:satellite-fixture-network && bun run test:content-prep-live-plan && bun run test:satellite-vocabulary-enums && bun run test:satellite-ledger-write-paths && bun run test:satellite-ledger-instructions && bun run test:satellite-ledger-concurrency && bun run test:render-satellite && bun run test:renderer-colour && bun run test:renderer-expectations && bun run test:cast-satellite-status-report && bun run test:audit-satellite-network && bun run test:satellite-update-discard && bun run test:satellite-shutdown-proof",
    -+    "framework:verify:core": "bun run hooks:verify:core && bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint && bun run contracts:verify && bun run skills:scan && bun run sections:scan && bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run validators:verify-mockup-coverage-fixtures && bun run validators:verify-render-coverage-fixtures && bun run validators:verify-image-slot-coverage-fixtures && bun run validators:verify-repo-paths-fixtures && bun run validators:verify-motion-vocabulary-fixtures && bun run test:motion-coverage && bun run test:mockup-prefix && bun run test:script-execution-gate && bun run validators:verify-secret-env && bun run validators:verify-secret-env-index && bun run test:ahrefs-env-runner && bun run test:ahrefs-client && bun run test:index-urls-runner && bun run test:content-quality && bun run test:report-coverage && bun run test:redirect-continuity && bun run test:local-business-coverage && bun run test:markdown-field-coverage && bun run test:canonical-section-coherence && bun run test:composition-rules && bun run test:section-required-fields && bun run test:section-content-purity && bun run test:canonical-data-sources && bun run test:n1-content-source && bun run test:analytics-id-gate && bun run test:gtm-import-gate && bun run test:analytics-apply-gate && bun run test:consent-jurisdiction && bun run test:schema-conformance && bun run test:sitemap-finalizer && bun run test:site-url && bun run test:sitemap-shape && bun run test:nav-closure && bun run test:nonindexable-archetypes && bun run test:section-traceability && bun run test:extract-template-family && bun run test:page-map && bun run integrations:verify && bun run test:integrations && bun run test:audit-design-impeccable && bun run test:factory-update && bun run test:schema-version-bumps && bun run test:satellite-network-blueprint && bun run test:satellite-network-paths && bun run test:mockup-refine && bun run test:lens-connector && bun run test:cf-workers-deploy && bun run test:token-contrast && bun run test:satellite-tokens && bun run test:font-delivery && bun run test:font-inputs && bun run test:variant-plan && bun run test:satellite-fixture-network && bun run test:content-prep-live-plan && bun run test:satellite-vocabulary-enums && bun run test:satellite-ledger-write-paths && bun run test:satellite-ledger-instructions && bun run test:satellite-ledger-concurrency && bun run test:render-satellite && bun run test:renderer-colour && bun run test:renderer-expectations && bun run test:cast-satellite-status-report && bun run test:audit-satellite-network && bun run test:satellite-update-discard && bun run test:satellite-shutdown-proof && bun run test:satellite-network && bun run test:satellite-network-plan && bun run test:satellite-anatomy && bun run test:provider-discovery && bun run test:entity-identity && bun run test:satellite-content && bun run test:drip-cadence && bun run test:network-link-plan && bun run test:satellite-network-decommission",
    +     "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core",
    +     "framework:verify:fast": "bun run --sequential --no-exit-on-error hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index",
    +-    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof",
    ++    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission",
          "generate:deps": "bun .claude/workflow/scripts/generate-skill-deps.ts",
          "clean:state": "bun -e \"const fs=require('fs'); const path=require('path'); const targets=['.spec/orchestrator/.hook-state.json']; const workspacesRoot=path.join('.spec','workspaces'); if(fs.existsSync(workspacesRoot)){ for(const workspace of fs.readdirSync(workspacesRoot)){ targets.push(path.join(workspacesRoot, workspace, 'orchestrator', '.hook-state.json')); } } let removed=0; for(const target of targets){ if(fs.existsSync(target)){ fs.unlinkSync(target); console.log('Removed', target); removed++; } } if(removed===0){ console.log('Already clean'); }\"",
          "clean:scratch": "bun -e \"const fs=require('fs'); ['.temp'].forEach(d=>{if(fs.existsSync(d)){fs.rmSync(d,{recursive:true});console.log('Removed',d);}});\"",
 9:  cb5259b7f =  9:  384c9ad96 test(satellite): cite verdict sources for changed test files

```

### Merge check parity

`bun run hooks:parity`: exit 0, 1.03s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-checks-ywwfbdc2/parity.log`.

```text
$ bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts
bun test v1.4.2 (744846f84)

.claude/hooks/tests/enforcement-parity.test.ts:
(pass) posttool-skill-baseline: skill_completion_sets_pending_log [74.23ms]
(pass) posttool-skill-baseline: skill_halt_sets_pending_halt [60.29ms]
(pass) posttool-skill-baseline: non_skill_tool_passthrough [21.17ms]
(pass) pretool-skill-baseline: blocked_missing_handoff [91.40ms]
(pass) pretool-skill-baseline: blocked_invalid_handoff_path [98.04ms]
(pass) pretool-skill-baseline: allowed_valid_handoff [104.43ms]
(pass) pretool-skill-baseline: non_skill_tool_passthrough [21.19ms]
(pass) pretool-skill-baseline: non_framework_skill_passthrough [50.69ms]
(pass) pretool-skill-baseline: allowed_positional_no_args [94.36ms]
(pass) pretool-skill-baseline: allowed_slot_dispatch_writes_record [108.86ms]
(pass) pretool-skill-baseline: blocked_occupied_slot [55.60ms]
(pass) pretool-skill-baseline: blocked_unmapped_slot [98.94ms]
(pass) write-edit-baseline: write_to_temp_directory_allowed [24.46ms]
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [26.45ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [25.14ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [23.47ms]
(pass) write-edit-baseline: read_tool_passthrough [24.13ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1025.00ms]
```

### Merge check contracts

`bun run contracts:verify`: exit 0, 0.18s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-checks-ywwfbdc2/contracts.log`.

```text
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge check test

`bun run hooks:parity && bun run contracts:verify`: exit 0, 1.18s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-checks-ywwfbdc2/test.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [23.08ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [23.42ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [23.01ms]
(pass) write-edit-baseline: read_tool_passthrough [21.27ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1012.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge check test_changed

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, 1.14s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-checks-ywwfbdc2/test_changed.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [22.54ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [24.01ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [22.95ms]
(pass) write-edit-baseline: read_tool_passthrough [19.96ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [962.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge check selftest

`bun run hooks:selftest`: exit 1, 93.92s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-checks-ywwfbdc2/selftest.log`.

```text
108 |   expect(missing, `steps reachable from ${akrogonBase} framework:verify:core missing from framework:verify`).toEqual([]);
109 |   expect(extra, 'steps reachable from framework:verify that base framework:verify:core never reached').toEqual([]);
                                                                                                             ^
error: steps reachable from framework:verify that base framework:verify:core never reached

- []
+ [
+   "test:satellite-network",
+   "test:satellite-network-plan",
+   "test:satellite-anatomy",
+   "test:provider-discovery",
+   "test:entity-identity",
+   "test:satellite-content",
+   "test:drip-cadence",
+   "test:network-link-plan",
+   "test:satellite-network-decommission",
+ ]

- Expected  - 1
+ Received  + 11

      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite/.claude/hooks/tests/verify-aliases.test.ts:109:104)
(fail) verify-aliases > framework:verify closure equals fast closure unioned with base framework:verify:core closure [0.72ms]
(pass) verify-aliases > sequential no-exit-on-error run names every failing step and exits non-zero [13.67ms]
(pass) verify-aliases > traversal reaches scripts inside --sequential and --parallel lists and their .claude leaf paths [0.59ms]
(pass) verify-aliases > framework:verify stays wrapped by the root-state guard over fast plus core [0.04ms]

1 tests failed:
(fail) verify-aliases > framework:verify closure equals fast closure unioned with base framework:verify:core closure [0.72ms]

 2063 pass
 1 fail
 13169 expect() calls
Ran 2064 tests across 132 files. [93.90s]
error: script "hooks:selftest" exited with code 1
```

### Wrong expectation exposed by rebase

Initial rebased head `384c9ad9681a16d5b8ca948c515d2e0cdd07e457` failed hooks:selftest solely in verify-aliases.test.ts:109: its `extra` assertion rejected all nine required new suite names. The real integration source is this leaf’s planned package registration (D5–D6). The verify-aliases brief criterion 1 requires no base step lost, not a ban on new suites. Removed the contradictory extra-step assertion while retaining exact fast-baseline membership and the missing-step check. Changed the test name to describe that outcome.

Repair commit/head: `0af0e4f639a116e0d1fd973bfb6f530e6669795c`. Before: configured selftest exit 1, 2063 pass / 1 fail (full failing output above and log retained). After: `AKROGON_BASE=85ffb8cc32f7d49bd76f1a3049e81ee24e813023 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` exit 0, 5 pass / 0 fail, 14 assertions. This is the merge skill’s wrong-test disposition, so merge continues with all required checks rerun.

### Merge rerun parity

`bun run hooks:parity`: exit 0, 1.09s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rerun-u699dwdy/parity.log`.

```text
$ bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts
bun test v1.4.2 (744846f84)

.claude/hooks/tests/enforcement-parity.test.ts:
(pass) posttool-skill-baseline: skill_completion_sets_pending_log [53.63ms]
(pass) posttool-skill-baseline: skill_halt_sets_pending_halt [52.35ms]
(pass) posttool-skill-baseline: non_skill_tool_passthrough [20.06ms]
(pass) pretool-skill-baseline: blocked_missing_handoff [99.49ms]
(pass) pretool-skill-baseline: blocked_invalid_handoff_path [104.61ms]
(pass) pretool-skill-baseline: allowed_valid_handoff [122.28ms]
(pass) pretool-skill-baseline: non_skill_tool_passthrough [25.47ms]
(pass) pretool-skill-baseline: non_framework_skill_passthrough [49.50ms]
(pass) pretool-skill-baseline: allowed_positional_no_args [114.47ms]
(pass) pretool-skill-baseline: allowed_slot_dispatch_writes_record [122.64ms]
(pass) pretool-skill-baseline: blocked_occupied_slot [55.43ms]
(pass) pretool-skill-baseline: blocked_unmapped_slot [118.20ms]
(pass) write-edit-baseline: write_to_temp_directory_allowed [24.67ms]
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [25.49ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [29.49ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [28.87ms]
(pass) write-edit-baseline: read_tool_passthrough [23.53ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1080.00ms]
```

### Merge rerun contracts

`bun run contracts:verify`: exit 0, 0.23s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rerun-u699dwdy/contracts.log`.

```text
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge rerun test

`bun run hooks:parity && bun run contracts:verify`: exit 0, 1.34s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rerun-u699dwdy/test.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [25.71ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [24.00ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [25.41ms]
(pass) write-edit-baseline: read_tool_passthrough [23.62ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1142.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge rerun test_changed

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, 1.24s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rerun-u699dwdy/test_changed.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [24.98ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [25.17ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [25.81ms]
(pass) write-edit-baseline: read_tool_passthrough [21.87ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1038.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge rerun selftest

`bun run hooks:selftest`: exit 0, 97.24s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rerun-u699dwdy/selftest.log`.

```text
(pass) verify-script-graph > public and core verification script names all exist [0.06ms]
(pass) verify-script-graph > hooks public wrapper invokes one guard over only hooks core [0.04ms]
(pass) verify-script-graph > framework public wrapper invokes one guard over sequential fast and core [0.01ms]
(pass) verify-script-graph > framework core runs the sequential runner without chained wrappers [0.10ms]
(pass) verify-script-graph > core scripts never call public verification wrappers [0.04ms]
(pass) verify-script-graph > hooks core includes the focused strict fixture-helper check
(pass) verify-script-graph > framework fast runs the sequential baseline checks
(pass) verify-script-graph > hooks core keeps standalone hooks typecheck [0.22ms]
(pass) root-state-guard > present sentinel remains byte-identical when child leaves it unchanged [19.44ms]
(pass) root-state-guard > absent sentinel remains absent when child leaves it unchanged [16.69ms]
(pass) root-state-guard > missing command separator is rejected with the usage error [10.76ms]
(pass) root-state-guard > modified sentinel fails without restoring original bytes [16.61ms]
(pass) root-state-guard > deleted sentinel fails without recreating it [17.62ms]
(pass) root-state-guard > materialized sentinel fails without deleting it [14.33ms]
(pass) root-state-guard > zero-byte present sentinel is distinct from absence and changed bytes [14.38ms]
(pass) root-state-guard > unchanged child nonzero status is preserved [11.44ms]
(pass) root-state-guard > child nonzero plus sentinel mutation reports both facts once [13.51ms]
(pass) root-state-guard > terminated child mutation reports state drift and the normalized child outcome once [19.44ms]
(pass) root-state-guard > unchanged terminated child preserves the direct normalized outcome [14.51ms]
(pass) root-state-guard > child cwd remains the repository while the guarded root comes from CLAUDE_PROJECT_DIR [13.40ms]
(pass) root-state-guard > spawn error is reported after unchanged-state comparison [10.92ms]
(pass) root-state-guard > destructive child fails both guarded public package entry points [60.02ms]
(pass) root-state-guard > parallel --no-exit-on-error waits for slow child and preserves failing exit code [1527.90ms]

.claude/hooks/tests/verify-aliases.test.ts:
(pass) verify-aliases > framework:verify:fast is one sequential no-exit-on-error list of exactly the baseline [0.11ms]
(pass) verify-aliases > framework:verify closure preserves fast baseline and base framework:verify:core steps [0.76ms]
(pass) verify-aliases > sequential no-exit-on-error run names every failing step and exits non-zero [13.80ms]
(pass) verify-aliases > traversal reaches scripts inside --sequential and --parallel lists and their .claude leaf paths [0.60ms]
(pass) verify-aliases > framework:verify stays wrapped by the root-state guard over fast plus core [0.02ms]

 2064 pass
 0 fail
 13168 expect() calls
Ran 2064 tests across 132 files. [97.22s]
```

### Merge rerun merge_verify

`bun run framework:verify`: exit 0, 1087.75s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rerun-u699dwdy/merge_verify.log`.

```text
framework:verify:core | test:satellite-network-decommission            | PASS tier2 bad stage 2 connector entrypoint
framework:verify:core | test:satellite-network-decommission            | PASS tier2 missing stage 2 connector output
framework:verify:core | test:satellite-network-decommission            | PASS tier2 stage 2 happy path
framework:verify:core | test:satellite-network-decommission            | PASS tier2 manifest byte identity across normalized roots
framework:verify:core | test:satellite-network-decommission            | PASS tier2 abort during cooldown with restore
framework:verify:core | test:satellite-network-decommission            | PASS tier2 abort during cooldown without restore
framework:verify:core | test:satellite-network-decommission            | PASS tier2 cancel pending without deploy logs
framework:verify:core | test:satellite-network-decommission            | PASS tier1 double tear-down archived refusal
framework:verify:core | test:satellite-network-decommission            | bun test v1.4.2 (744846f84)
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            | .claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts:
framework:verify:core | test:satellite-network-decommission            | (pass) 0.1.0 plan resolves every page with its client link [1.16ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan resolves every planned route [0.59ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 home plan resolves only the homepage route [0.52ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan resolves only the rank_topn_slug route [0.37ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan resolves an appended link-less page with the site footer link [0.31ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan with no linked page is rejected [0.21ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 home plan without a home page is unresolved [0.21ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan without rank_topn_slug is rejected [0.19ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan targeting a slug missing from the sitemap is unresolved [0.25ms]
framework:verify:core | test:satellite-network-decommission            | (pass) unrecognized schema version is still rejected [0.26ms]
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            | .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts:
framework:verify:core | test:satellite-network-decommission            | FAIL case.first-fails first boom
framework:verify:core | test:satellite-network-decommission            | PASS case.middle-passes
framework:verify:core | test:satellite-network-decommission            | FAIL case.second-fails second boom
framework:verify:core | test:satellite-network-decommission            | PASS case.tail-runs
framework:verify:core | test:satellite-network-decommission            | (pass) shutdown-proof runSteps aggregation > two injected failures are both named and the result is non-zero [0.27ms]
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            |  11 pass
framework:verify:core | test:satellite-network-decommission            |  0 fail
framework:verify:core | test:satellite-network-decommission            |  34 expect() calls
framework:verify:core | test:satellite-network-decommission            | Ran 11 tests across 2 files. [29.00ms]
framework:verify:core | test:satellite-network-decommission            | Done in 5.90s
framework:verify:core | Done in 980.58s
```

### Competing merge push retry

First full merge verification passed, exit 0 in 1087.75s. Worktree clean and `akrogon phase test-cleanup-satellite merged --slot B --check` returned `ok`. Push of `0af0e4f639a116e0d1fd973bfb6f530e6669795c` to origin main returned explicit non-fast-forward rejection. Fetch/rebase onto `14cd7b66785a20b544edcb165ea3a39759c2f8e1` completed without conflicts; refreshed AKROGON_BASE is `14cd7b66785a20b544edcb165ea3a39759c2f8e1` and head is `ed2b395cba7ff9efc64ac8e2d60ec77968dbfa20`. Integration changed, so every required check runs again.

```text
 1:  b2d88bcc3 =  1:  238084780 test(satellite-network): aggregate all fixture-runner failures + repair v2-parallel phase count
 2:  0ec370c66 =  2:  b2c7011e8 test(satellite): drop dead asserters and unused fixture stubs
 3:  f9652e190 =  3:  8e24212ae test(admin-satellite-network-decommission): report every shutdown-proof failure
 4:  d4ec57a0d =  4:  fbe776182 test(satellite): repair 5 red test files, drop orphaned fixtures and evidence (u2)
 5:  cefe4ebcc =  5:  ef1f5f153 test(write-satellite-content): repair phase-close and readable-outbound-links reds
 6:  353cbb206 =  6:  c9fecf50d test(dev-render-satellite): record every failing expectation check
 7:  0a2c1c7c5 =  7:  9db664f89 test(satellite): reset repoRoot cache around CLAUDE_PROJECT_DIR e2e runs
 8:  e9a914c4a =  8:  d38c26441 test(satellite): wire kept verdicts into verify:core scripts
 9:  384c9ad96 =  9:  2ccdd9327 test(satellite): cite verdict sources for changed test files
10:  0af0e4f63 = 10:  ed2b395cb test(verify): permit new suites while preserving existing coverage

```

### Merge rebase 2 check parity

`bun run hooks:parity`: exit 0, 1.13s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rebase2-1605zpap/parity.log`.

```text
$ bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts
bun test v1.4.2 (744846f84)

.claude/hooks/tests/enforcement-parity.test.ts:
(pass) posttool-skill-baseline: skill_completion_sets_pending_log [66.41ms]
(pass) posttool-skill-baseline: skill_halt_sets_pending_halt [57.61ms]
(pass) posttool-skill-baseline: non_skill_tool_passthrough [21.18ms]
(pass) pretool-skill-baseline: blocked_missing_handoff [104.16ms]
(pass) pretool-skill-baseline: blocked_invalid_handoff_path [105.05ms]
(pass) pretool-skill-baseline: allowed_valid_handoff [120.43ms]
(pass) pretool-skill-baseline: non_skill_tool_passthrough [21.89ms]
(pass) pretool-skill-baseline: non_framework_skill_passthrough [51.81ms]
(pass) pretool-skill-baseline: allowed_positional_no_args [128.95ms]
(pass) pretool-skill-baseline: allowed_slot_dispatch_writes_record [108.86ms]
(pass) pretool-skill-baseline: blocked_occupied_slot [60.61ms]
(pass) pretool-skill-baseline: blocked_unmapped_slot [119.23ms]
(pass) write-edit-baseline: write_to_temp_directory_allowed [26.48ms]
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [26.56ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [35.91ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [38.82ms]
(pass) write-edit-baseline: read_tool_passthrough [23.49ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1127.00ms]
```

### Merge rebase 2 check contracts

`bun run contracts:verify`: exit 0, 0.19s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rebase2-1605zpap/contracts.log`.

```text
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge rebase 2 check test

`bun run hooks:parity && bun run contracts:verify`: exit 0, 1.29s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rebase2-1605zpap/test.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [27.24ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [26.53ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [24.08ms]
(pass) write-edit-baseline: read_tool_passthrough [25.14ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1088.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge rebase 2 check test_changed

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, 1.28s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rebase2-1605zpap/test_changed.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [28.37ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [23.60ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [28.46ms]
(pass) write-edit-baseline: read_tool_passthrough [22.18ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1091.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge rebase 2 check selftest

`bun run hooks:selftest`: exit 0, 103.52s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rebase2-1605zpap/selftest.log`.

```text
(pass) validate-handoff-schema-invariants > unsupported verify recipe kind is blocked at parse time [0.19ms]
(pass) validate-handoff-schema-invariants > fence-less invariant declaration is rejected as invalid [0.08ms]
(pass) validate-handoff-schema-invariants > malformed supersession is blocked [0.11ms]
(pass) validate-handoff-schema-invariants > delta handoff is not exempted from propagation [0.16ms]
(pass) validate-handoff-schema-invariants > repeated validation in one hook invocation uses cached active declarations [0.18ms]
(pass) blueprint-output-declarations > technical SEO preflight carries its authored log-only target in a complete canonical handoff [2.19ms]
(pass) blueprint-output-declarations > technical SEO analysis directory is a forward path at dispatch and exists after crawl closeout preparation [44.25ms]
(pass) blueprint-output-declarations > every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block [103.92ms]
[hook] Auto-created root .spec/ from template
[hook] Seeded workspace runtime state from template
(pass) workspace-state-scoping > handoff schema accepts active-workspace output paths and global business_data_path [29.89ms]
[hook] Seeded workspace runtime state from template
(pass) workspace-state-scoping > handoff schema rejects workspace-prefixed business_data_path [0.71ms]
(pass) workspace-state-scoping > data-led PR prompt-intake angle-review handoff validates with filled prompt and evidence references [0.31ms]
[hook] Seeded workspace runtime state from template
(pass) workspace-state-scoping > data-led PR angle-review research-build handoff validates with selected angle and checkpoint references [0.50ms]
(pass) workspace-state-scoping > data-led PR research-build handoff blocks without selected angle and approval inputs [0.65ms]
(pass) workspace-pathing-migration > handoff schema accepts workspace-scoped .spec outputs and global business data paths [108.07ms]
(pass) handoff-schema-write-destination > temp subroutine copies stay byte-identical to live [0.16ms]
(pass) handoff-schema-write-destination > 5 redirect-continuity handoffs validate in order on a fresh workspace [23.31ms]
(pass) handoff-schema-write-destination > rerun with all destinations present still validates [0.90ms]
(pass) handoff-schema-write-destination > absent ordinary required input is invalid and names the key [0.39ms]
(pass) handoff-schema-write-destination > .. traversal destination is invalid via path security [0.25ms]

.claude/hooks/tests/verify-aliases.test.ts:
(pass) verify-aliases > framework:verify:fast is one sequential no-exit-on-error list of exactly the baseline [0.16ms]
(pass) verify-aliases > framework:verify closure preserves fast baseline and base framework:verify:core steps [0.86ms]
(pass) verify-aliases > sequential no-exit-on-error run names every failing step and exits non-zero [17.26ms]
(pass) verify-aliases > traversal reaches scripts inside --sequential and --parallel lists and their .claude leaf paths [0.63ms]
(pass) verify-aliases > framework:verify stays wrapped by the root-state guard over fast plus core [0.02ms]

 2066 pass
 0 fail
 13188 expect() calls
Ran 2066 tests across 132 files. [103.50s]
```

### Merge rebase 2 check merge_verify

`bun run framework:verify`: exit 0, 1051.68s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-rebase2-1605zpap/merge_verify.log`.

```text
framework:verify:core | test:satellite-network-decommission            | PASS tier2 bad stage 2 connector entrypoint
framework:verify:core | test:satellite-network-decommission            | PASS tier2 missing stage 2 connector output
framework:verify:core | test:satellite-network-decommission            | PASS tier2 stage 2 happy path
framework:verify:core | test:satellite-network-decommission            | PASS tier2 manifest byte identity across normalized roots
framework:verify:core | test:satellite-network-decommission            | PASS tier2 abort during cooldown with restore
framework:verify:core | test:satellite-network-decommission            | PASS tier2 abort during cooldown without restore
framework:verify:core | test:satellite-network-decommission            | PASS tier2 cancel pending without deploy logs
framework:verify:core | test:satellite-network-decommission            | PASS tier1 double tear-down archived refusal
framework:verify:core | test:satellite-network-decommission            | bun test v1.4.2 (744846f84)
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            | .claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts:
framework:verify:core | test:satellite-network-decommission            | (pass) 0.1.0 plan resolves every page with its client link [1.38ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan resolves every planned route [0.85ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 home plan resolves only the homepage route [0.37ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan resolves only the rank_topn_slug route [0.27ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan resolves an appended link-less page with the site footer link [0.28ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan with no linked page is rejected [0.23ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 home plan without a home page is unresolved [0.22ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan without rank_topn_slug is rejected [0.30ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan targeting a slug missing from the sitemap is unresolved [0.21ms]
framework:verify:core | test:satellite-network-decommission            | (pass) unrecognized schema version is still rejected [0.19ms]
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            | .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts:
framework:verify:core | test:satellite-network-decommission            | FAIL case.first-fails first boom
framework:verify:core | test:satellite-network-decommission            | PASS case.middle-passes
framework:verify:core | test:satellite-network-decommission            | FAIL case.second-fails second boom
framework:verify:core | test:satellite-network-decommission            | PASS case.tail-runs
framework:verify:core | test:satellite-network-decommission            | (pass) shutdown-proof runSteps aggregation > two injected failures are both named and the result is non-zero [0.30ms]
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            |  11 pass
framework:verify:core | test:satellite-network-decommission            |  0 fail
framework:verify:core | test:satellite-network-decommission            |  34 expect() calls
framework:verify:core | test:satellite-network-decommission            | Ran 11 tests across 2 files. [27.00ms]
framework:verify:core | test:satellite-network-decommission            | Done in 5.30s
framework:verify:core | Done in 945.75s
```

### Second competing merge push retry

Second full merge verification passed, exit 0 in 1051.68s; trailer preflight returned `ok`. Push of `ed2b395cba7ff9efc64ac8e2d60ec77968dbfa20` returned non-fast-forward rejection. Main added test-cleanup-hooks changes (41 files, including hook tests and package wiring), so integration changed. Rebase onto `481402d9d8f78c77d4d9325d404949e2984e8290` completed without conflicts; refreshed AKROGON_BASE is `481402d9d8f78c77d4d9325d404949e2984e8290` and head is `f4a41391407873c6aceb12dd8ac25b1a71c9cc93`. All required checks run again.

```text
 1:  238084780 =  1:  d952816fe test(satellite-network): aggregate all fixture-runner failures + repair v2-parallel phase count
 2:  b2c7011e8 =  2:  970d08dda test(satellite): drop dead asserters and unused fixture stubs
 3:  8e24212ae =  3:  b7b7ba9e3 test(admin-satellite-network-decommission): report every shutdown-proof failure
 4:  fbe776182 =  4:  fb63ff6ae test(satellite): repair 5 red test files, drop orphaned fixtures and evidence (u2)
 5:  ef1f5f153 =  5:  2f1f263e1 test(write-satellite-content): repair phase-close and readable-outbound-links reds
 6:  c9fecf50d =  6:  164c4727c test(dev-render-satellite): record every failing expectation check
 7:  9db664f89 =  7:  23db7ff6a test(satellite): reset repoRoot cache around CLAUDE_PROJECT_DIR e2e runs
 8:  d38c26441 =  8:  218b00ad4 test(satellite): wire kept verdicts into verify:core scripts
 9:  2ccdd9327 =  9:  1813589bc test(satellite): cite verdict sources for changed test files
10:  ed2b395cb = 10:  f4a413914 test(verify): permit new suites while preserving existing coverage

```

### Merge check parity on f4a413914

`bun run hooks:parity`: exit 0, 1.22s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-pass-_fmm9r12/parity.log`.

```text
$ bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts
bun test v1.4.2 (744846f84)

.claude/hooks/tests/enforcement-parity.test.ts:
(pass) posttool-skill-baseline: skill_completion_sets_pending_log [55.45ms]
(pass) posttool-skill-baseline: skill_halt_sets_pending_halt [60.33ms]
(pass) posttool-skill-baseline: non_skill_tool_passthrough [26.25ms]
(pass) pretool-skill-baseline: blocked_missing_handoff [139.33ms]
(pass) pretool-skill-baseline: blocked_invalid_handoff_path [113.18ms]
(pass) pretool-skill-baseline: allowed_valid_handoff [133.93ms]
(pass) pretool-skill-baseline: non_skill_tool_passthrough [24.48ms]
(pass) pretool-skill-baseline: non_framework_skill_passthrough [58.38ms]
(pass) pretool-skill-baseline: allowed_positional_no_args [118.64ms]
(pass) pretool-skill-baseline: allowed_slot_dispatch_writes_record [141.71ms]
(pass) pretool-skill-baseline: blocked_occupied_slot [60.95ms]
(pass) pretool-skill-baseline: blocked_unmapped_slot [117.61ms]
(pass) write-edit-baseline: write_to_temp_directory_allowed [28.51ms]
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [28.82ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [23.29ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [34.36ms]
(pass) write-edit-baseline: read_tool_passthrough [39.41ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1214.00ms]
```

### Merge check contracts on f4a413914

`bun run contracts:verify`: exit 0, 0.25s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-pass-_fmm9r12/contracts.log`.

```text
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge check test on f4a413914

`bun run hooks:parity && bun run contracts:verify`: exit 0, 1.43s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-pass-_fmm9r12/test.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [44.24ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [29.05ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [23.89ms]
(pass) write-edit-baseline: read_tool_passthrough [23.30ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1177.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge check test_changed on f4a413914

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, 1.55s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-pass-_fmm9r12/test_changed.log`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [34.00ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [32.52ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [29.32ms]
(pass) write-edit-baseline: read_tool_passthrough [63.71ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1314.00ms]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### Merge check selftest on f4a413914

`bun run hooks:selftest`: exit 0, 111.27s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-pass-_fmm9r12/selftest.log`.

```text
(pass) deliverable verification is guarded by !verificationGatesFailed [0.04ms]
(pass) shared-promotion failure blocks advancement in posttool-core.ts [0.11ms]
[tamdoma][BLOCK][handoff-blueprint-mismatch] Handoff blueprint mismatch: handoff declares "website/local-business-website" but active workspace resolves "global/fixture-extension-proof" declaredBlueprint=website/local-business-website resolvedBlueprint=global…
[tamdoma][BLOCK][handoff-blueprint-mismatch] Handoff blueprint mismatch: handoff declares "website/local-business-website" but active workspace resolves "global/fixture-extension-proof" declaredBlueprint=website/local-business-website resolvedBlueprint=global…
(pass) posttool blueprint mismatch blocks verification and progression mutation [0.32ms]
(pass) runVerificationGates outer catch sets pending gate (fail-closed) [0.10ms]
(pass) skill-completion.ts supports evidence gate type [0.07ms]
(pass) skills with verification-gates phase doc must have verification-gates.json [28.86ms]
(pass) same skill + same phase is allowed through [0.46ms]
[tamdoma][BLOCK][verification-gate] Verification gate "architecture-compliance" failed for dev-build-astro. Re-run skill "dev-build-astro" to fix and clear the gate. Script: scripts/verify-astro-architecture.js skill=dev-build-astro gateId=architecture-compli…
(pass) same skill + different phase is blocked [0.24ms]
(pass) same skill + no handoff phase (direct-mode) is allowed through [0.16ms]
(pass) the gate passes an independently sourced canonical path [0.16ms]
(pass) a divergent emitted path halts before schema validation and names both paths [46.89ms]
(pass) identical paths fall through to schema validation [62.28ms]
(pass) a missing canonical file is reported as a location failure [66.85ms]
(pass) the canonical path argument is required [51.53ms]

.claude/hooks/tests/walk-receipt.test.ts:
(pass) buildWalkReceipt returns null without blueprint-mode records [0.51ms]
(pass) buildWalkReceipt assembles previous-walk fields and dispatches [0.17ms]
(pass) finished is true only when phase is completed [0.34ms]
(pass) walkReceiptPath joins sanitized segments under walks/ [0.14ms]

.claude/hooks/tests/verify-aliases.test.ts:
(pass) verify-aliases > framework:verify:fast is one sequential no-exit-on-error list of exactly the baseline [0.05ms]
(pass) verify-aliases > framework:verify closure preserves fast baseline and base framework:verify:core steps [0.72ms]
(pass) verify-aliases > sequential no-exit-on-error run names every failing step and exits non-zero [23.65ms]
(pass) verify-aliases > traversal reaches scripts inside --sequential and --parallel lists and their .claude leaf paths [0.30ms]
(pass) verify-aliases > framework:verify stays wrapped by the root-state guard over fast plus core [0.02ms]

 2052 pass
 0 fail
 13117 expect() calls
Ran 2052 tests across 133 files. [111.25s]
```

### Merge check merge_verify on f4a413914

`bun run framework:verify`: exit 0, 1093.29s. Log: `/tmp/akrogon-1000/test-cleanup-satelli-e8393cf28e1d/satellite-merge-pass-_fmm9r12/merge_verify.log`.

```text
framework:verify:core | test:satellite-network-decommission            | PASS tier2 bad stage 2 connector entrypoint
framework:verify:core | test:satellite-network-decommission            | PASS tier2 missing stage 2 connector output
framework:verify:core | test:satellite-network-decommission            | PASS tier2 stage 2 happy path
framework:verify:core | test:satellite-network-decommission            | PASS tier2 manifest byte identity across normalized roots
framework:verify:core | test:satellite-network-decommission            | PASS tier2 abort during cooldown with restore
framework:verify:core | test:satellite-network-decommission            | PASS tier2 abort during cooldown without restore
framework:verify:core | test:satellite-network-decommission            | PASS tier2 cancel pending without deploy logs
framework:verify:core | test:satellite-network-decommission            | PASS tier1 double tear-down archived refusal
framework:verify:core | test:satellite-network-decommission            | bun test v1.4.2 (744846f84)
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            | .claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts:
framework:verify:core | test:satellite-network-decommission            | (pass) 0.1.0 plan resolves every page with its client link [1.19ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan resolves every planned route [0.46ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 home plan resolves only the homepage route [0.30ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan resolves only the rank_topn_slug route [0.28ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan resolves an appended link-less page with the site footer link [0.28ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 footer plan with no linked page is rejected [0.23ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 home plan without a home page is unresolved [0.21ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan without rank_topn_slug is rejected [0.21ms]
framework:verify:core | test:satellite-network-decommission            | (pass) 0.2.0 rank plan targeting a slug missing from the sitemap is unresolved [0.24ms]
framework:verify:core | test:satellite-network-decommission            | (pass) unrecognized schema version is still rejected [0.21ms]
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            | .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts:
framework:verify:core | test:satellite-network-decommission            | FAIL case.first-fails first boom
framework:verify:core | test:satellite-network-decommission            | PASS case.middle-passes
framework:verify:core | test:satellite-network-decommission            | FAIL case.second-fails second boom
framework:verify:core | test:satellite-network-decommission            | PASS case.tail-runs
framework:verify:core | test:satellite-network-decommission            | (pass) shutdown-proof runSteps aggregation > two injected failures are both named and the result is non-zero [0.30ms]
framework:verify:core | test:satellite-network-decommission            | 
framework:verify:core | test:satellite-network-decommission            |  11 pass
framework:verify:core | test:satellite-network-decommission            |  0 fail
framework:verify:core | test:satellite-network-decommission            |  34 expect() calls
framework:verify:core | test:satellite-network-decommission            | Ran 11 tests across 2 files. [28.00ms]
framework:verify:core | test:satellite-network-decommission            | Done in 5.40s
framework:verify:core | Done in 973.38s
```

### Confirmed merge

Final head: `f4a41391407873c6aceb12dd8ac25b1a71c9cc93`. Refreshed base: `481402d9d8f78c77d4d9325d404949e2984e8290`. Every configured check passed; full guarded framework:verify passed in 1093.29s. Working tree was clean. Trailer preflight returned `ok`. Fast-forward push confirmed by git: `481402d9d..f4a413914 HEAD -> main`, exit 0. Completion-owner briefs were gathered before lifecycle completion. Reusable N1 learning was written in the registered checkout and left for operator commit.
