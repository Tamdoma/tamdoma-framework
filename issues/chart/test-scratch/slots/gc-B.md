# Garbage collection review, slot B

Read-only, 2026-10-14. No other gc answer was read and nothing was deleted. Relative paths are framework paths. AK means `/home/ivan/Work/infra/akrogon`; RU means its unmerged `/home/ivan/.akrogon/worktrees/akrogon/run-units` worktree. The distinction matters: current AK main still has the older run-check lifecycle. 6a is a proposed split, not current page-measure behavior (`page-measure.mjs:307–320,370–404`).

## Q1. Creation and cleanup inventory

**F1. There are three different lifetimes: disposable case/run data, browser-owned external runtime data, and retained evidence/cache.** The first belongs under run TMPDIR, the second needs explicit cross-directory ownership after 6a, and the third must not be blindly deleted. Examples: `harness/scratch-repo.ts:18–28`, `page-measure.mjs:370–404`, and `scratch-writer-isolation.test.ts:348–366`, all beneath `.claude` at the paths below.

The resource ledger identifies the places and their cleanup. The following matrix applies separately to each resource class. `R` means its enclosing managed run root is reclaimed after the wrapper completes; today wrapper death instead needs later reconcile. `B` means a surviving browser reaper, subject to the gaps in Q2/Q3. Neither is a promise that a finally handler runs after a signal.

| Ref | Place created and owner | Normal exit / thrown error | Timeout / SIGTERM or SIGKILL of test process | SIGKILL of entire run scope | Host crash and next boot |
|---|---|---|---|---|---|
| T1 | Ordinary test scratch, Git fixtures, copied sites/builds, intentional bunx installs under inherited TMPDIR | Per-site finally/afterAll where present, then R. Setup failures and the known L2 sites currently miss local cleanup. | Finally only if control actually unwinds. Otherwise R when the wrapper finishes; a bare test has no enclosing R. | RU wrapper can do R after the killed scope returns; if wrapper also dies, later reconcile. | Disk scratch survives; reconcile can recognize an old boot. No immediate startup-only cleanup is established. |
| T2 | Fixed external `/tmp` browser/canary roots, including page-measure fallback and `/tmp/swi/w-*` | Several have explicit normal teardown, listed below. A failed cleanup or setup before its try can leave them. | B for registered page-measure roots if reaper survives; otherwise leftovers. Generic case roots have no B. | Detached reapers inside the scope also die. R cannot reach external roots. Current tmp-sweep may eventually delete them, with unsafe age semantics. | `/tmp` is tmpfs on this host, so reboot clears it. This is not prompt cleanup during uptime. |
| T3 | 6a short `$XDG_RUNTIME_DIR/pm-*`: blepsis state plus Chrome TMPDIR | L1 must explicitly delete it after all browser/daemon users stop; current close/fail code handles only its single runtimeDir. | Existing underTmp rejects this location; simply retaining current reaper leaves it behind. | Reaper can die with the scope; run-root deletion cannot reach it. Needs independent recovery. | `findmnt -T /run/user/1000` reports tmpfs, so reboot clears it. Logout is not a reliable substitute, see Q3. |
| T4 | 6a disk profile under run TMPDIR | L1 must remove the separate profile after browser shutdown, or R removes it at run end. | R plus browser shutdown; widening underTmp alone does not register both new directories. | R covers the profile if wrapper survives; later reconcile otherwise. | Persists until ownership-aware reconciliation. |
| T5 | Browser registry `TMPDIR/tamdoma-browser-dirs/<owner>.dirs` | Reaper removes its file after owner death, not merely closeBrowser. R can remove the parent earlier. | Reaper needs the file after death; early R deletion can lose its recovery information. | Reaper and registry can both disappear while T3 remains. | Disk registry may survive, but no independent registry recovery currently exists. |
| T6 | Akrogon `run-*`, output captures, base checkout | Current normal finally removes run root; captured output is saved first. Base-run also removes its checkout. | Test-child death normally returns to wrapper cleanup. Wrapper SIGTERM/SIGKILL skips its finally; reconcile catches dead-owner run roots. | RU stops the command scope; wrapper is outside that scope and can finish. Killing a wider leaf slice can kill wrapper/guard too. | Root survives on disk; boot-aware reconcile removes known dead roots on a later pass. |
| T7 | Seat-level scratch outside run-*; loose script output | Test/source cleanup or eventual leaf cleanup; the sweeper handles eligible entries by age. | No universal test-death owner exists for every loose entry. | Closing/killing seats does not itself establish completed deletion. | Disk entries persist; tmpfs entries reset. Unknown ownership cannot justify immediate safe deletion. |
| T8 | Saved issue evidence, explicit `--out` artifacts and reusable tool caches | Intentionally retained. They need their own retention decision, not test-temp GC. | Retained unless explicitly disposable and registered to a run. | Same. | Disk persists by design. |

Sources for T1: `.claude/hooks/tests/harness/scratch-repo.ts:18–28`, `csp-spine.test.ts:296–345,565–584`, `capture-failure-mode.test.ts:170,254–276`, `spec-sandbox-paths.test.ts:98–142`, `harness/spec-sandbox-preload.ts:6–10`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1364–1385` for the actual per-run Wrangler install (chart `CHART.md`, Off route). Source-hook cleanup is not identical to enclosing-run cleanup.

T2 paths and actual normal cleanup:

- **A1:** Page-measure creates the runtime and profile together under tmpdir, or falls back to `/tmp/page-measure-*` (`.claude/skills/_shared/libraries/page-measure.mjs:307–320,370–397`). `fail()` removes runtime for diagnosed launch failures; closeBrowser removes it after stopping Chrome (`:384–404`). Unexpected errors before those paths are not covered by their existence alone.
- **A2:** `scratch-writer-isolation.test.ts:71–78` creates `/tmp/swi/w-*`, and finally blocks remove case containers (`:445,468,527`). Their children can create copied fixtures and browser files there. A whole-run kill bypasses that cleanup.
- **A3:** `simple-banner.test.ts:31–33` creates `/tmp/bc-sb-*` and adds it to scratchRoots; afterAll removes those roots (`:18–20`). `mpa-navigation/run.js:225–240` creates `/tmp/mpa-br-*` and removes it in finally, but uses a pattern kill first. Neither is “never removed.”
- **A4:** `spine.test.ts:12` points BLEPSIS_RUNTIME_DIR at `os.tmpdir()/bc-sp`; its afterAll at `:65–66` removes the separately allocated `spine-test-*` root, not bc-sp. `route-fidelity.test.ts:95–101` uses a random directory under os.tmpdir, registers it, and removes it at `:27–30`; it is not inherently a fixed `/tmp` anchor.
- **A5:** `.claude/skills/_shared/libraries/page-measure-runtime.test.ts:8–31` creates `/tmp/bl.*`, closes its browser in the child and removes the outer fixture in finally. Its 60-second subprocess timeout (`:27`) can interrupt the child's browser finally; the parent fixture cleanup does not prove the browser stopped.

**A6. Motion and playback do not mint a separate probe temp namespace in the inspected CLI code.** They use launchIsolatedBrowser and write requested output paths (`motion-probe.mjs:534–545`; `playback-probe.mjs:746–757`, under `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/`). Thus their browser temp follows T2 today and T3/T4 after 6a. Their finally calls closeBrowser, then server.close; a close failure can prevent later cleanup. Their `--out` records are T8 unless the caller puts them in disposable run scratch.

Sources for T5: `.claude/skills/_shared/libraries/browser-owner/index.mjs:69–89` and `reaper.mjs:147–177`. Sources for T6/T7: `AK/src/run-check.ts:152–163,174–201`, `src/base-run.ts:144–175`, `src/reconcile.ts:401–447`; proposed RU `src/run-check.ts:197–229`, `src/base-run.ts:182–199`, `src/scope.ts:64–93`. Current AK root cleanup alone does not stop descendants. Timeout handling is caller-dependent: source finally blocks do not establish that Bun/test/harness timeout awaits every operation. That per-test guarantee is **unverified**.

**F2. Breadth check:** a read-only lexical scan of test directories/test files under `.claude` and `integrations`, plus the named browser/probe libraries, found **615 candidate allocator references in 377 files**. Its patterns were calls to mkdtemp/mkdtempSync/createScratchRepo or shell mktemp -d, excluding comment-only lines. The index below lists every matched file/line. This is allocator presence coverage, not 377 completed per-test teardown audits. Aliased allocators, fixed mkdir roots, browser-managed temp and third-party package internals are additional producers covered by their enclosing lifetime in the ledger. **Low confidence:** a repository-wide claim that every arbitrary bare test already has safe cleanup under every kill.

<details>
<summary>Direct allocator reference index, read-only scan</summary>

- `.claude/hooks/tests/apply-change-proof.test.ts`:48
- `.claude/hooks/tests/apply-change-routes.test.ts`:36,279
- `.claude/hooks/tests/approved-render-coverage.test.ts`:11
- `.claude/hooks/tests/area-facts-allocation.test.ts`:26
- `.claude/hooks/tests/audit-routes.test.ts`:17
- `.claude/hooks/tests/backlink-run-identity.test.ts`:79
- `.claude/hooks/tests/batch-lane-fixtures.test.ts`:27
- `.claude/hooks/tests/batch-lane-rewrite.test.ts`:24,303
- `.claude/hooks/tests/batch-scripts.test.ts`:28
- `.claude/hooks/tests/batch-size-fit.test.ts`:40
- `.claude/hooks/tests/browser-default-chain.test.ts`:31
- `.claude/hooks/tests/browser-policy-hooks.test.ts`:28
- `.claude/hooks/tests/capture-failure-mode.test.ts`:170
- `.claude/hooks/tests/check-batch-lane-trace.test.ts`:72
- `.claude/hooks/tests/check-satellite-live-replay.test.ts`:98
- `.claude/hooks/tests/check-shape-inline-trace.test.ts`:101,232
- `.claude/hooks/tests/check-slot-scratch-run.test.ts`:64
- `.claude/hooks/tests/check-writing-pages.test.ts`:32
- `.claude/hooks/tests/checkpoint-skip.test.ts`:21
- `.claude/hooks/tests/client-voice-spine.test.ts`:180,741,1157,1306,1986
- `.claude/hooks/tests/close-attempt-records.test.ts`:12
- `.claude/hooks/tests/composition-spine.test.ts`:824,1131,1170,1205,1240,1270,1578
- `.claude/hooks/tests/conditional-consumer-ts-binding.test.ts`:22
- `.claude/hooks/tests/content-path-matching.test.ts`:14
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`:8,151
- `.claude/hooks/tests/context-delivery.test.ts`:31
- `.claude/hooks/tests/context-page-cli.test.ts`:11
- `.claude/hooks/tests/context-pages.test.ts`:35
- `.claude/hooks/tests/context-paging-walk.test.ts`:31,32
- `.claude/hooks/tests/context7-connector.test.ts`:7
- `.claude/hooks/tests/contracts-verify.test.ts`:22
- `.claude/hooks/tests/csp-build-materialization.test.ts`:80
- `.claude/hooks/tests/csp-compiler.test.ts`:189
- `.claude/hooks/tests/csp-effective-policy.test.ts`:263,301,314,436,447,485,492,592
- `.claude/hooks/tests/csp-spine.test.ts`:159,300
- `.claude/hooks/tests/declared-output-window.test.ts`:14
- `.claude/hooks/tests/default-browser-policy.test.ts`:15,206
- `.claude/hooks/tests/deliverable-notice.test.ts`:24,25
- `.claude/hooks/tests/deliverable-verification.test.ts`:21,22
- `.claude/hooks/tests/direct-variant-route.test.ts`:27
- `.claude/hooks/tests/driver-failure-mode.test.ts`:123,175,243,280
- `.claude/hooks/tests/effort-evidence.test.ts`:143
- `.claude/hooks/tests/effort-failures.test.ts`:174
- `.claude/hooks/tests/effort-guard-export.test.ts`:15
- `.claude/hooks/tests/effort-guard.test.ts`:216
- `.claude/hooks/tests/engine.test.ts`:71,122
- `.claude/hooks/tests/extension-verify-gates.test.ts`:70,506,530,538,549,559
- `.claude/hooks/tests/extract-worker-reads-proof.test.ts`:9
- `.claude/hooks/tests/extracted-entries-regressions.test.ts`:40,62,85
- `.claude/hooks/tests/family-artifact.test.ts`:13
- `.claude/hooks/tests/family-secondary-conflicts.test.ts`:12
- `.claude/hooks/tests/finished-site-review.test.ts`:346,380,539,574,614
- `.claude/hooks/tests/fixture-install.test.ts`:25,93
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts`:685
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts`:701
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts`:617
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`:605
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts`:292
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts`:196
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`:780
- `.claude/hooks/tests/fixtures/gate-route-binding/scripts/prove-live-build.ts`:31
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts`:20
- `.claude/hooks/tests/fork-scratch.test.ts`:27
- `.claude/hooks/tests/foundation-split-acceptance.test.ts`:42,235
- `.claude/hooks/tests/frontmatter-fence-closure.test.ts`:112
- `.claude/hooks/tests/gate-findings-write.test.ts`:13
- `.claude/hooks/tests/gate-receipts-live-replay.test.ts`:35
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`:36
- `.claude/hooks/tests/git-ops.test.ts`:30
- `.claude/hooks/tests/handoff-fit.test.ts`:26,190
- `.claude/hooks/tests/handoff-input-contract.test.ts`:30
- `.claude/hooks/tests/handoff-route.test.ts`:30
- `.claude/hooks/tests/harness/scratch-repo.ts`:17,18
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`:6
- `.claude/hooks/tests/harness/temp-project-root.ts`:31
- `.claude/hooks/tests/hash-canonical.test.ts`:99,111,112
- `.claude/hooks/tests/hooks-verify-chain.test.ts`:20,62
- `.claude/hooks/tests/image-slot-assignment.test.ts`:130,424
- `.claude/hooks/tests/inject-context.test.ts`:24,33,696
- `.claude/hooks/tests/inject-schema-facts.test.ts`:17
- `.claude/hooks/tests/internal-gate-function.test.ts`:57,58,120,311
- `.claude/hooks/tests/internal-gate-proof-resume.test.ts`:12
- `.claude/hooks/tests/joint-step-order.test.ts`:14
- `.claude/hooks/tests/landing-writer-context.test.ts`:22
- `.claude/hooks/tests/local-facts-check.test.ts`:9
- `.claude/hooks/tests/log-facts-contract.test.ts`:21
- `.claude/hooks/tests/media-intake-spine.test.ts`:95,120,121,342,428,507,841,895,907,1010,1119,1209,1333
- `.claude/hooks/tests/mockup-bundle.test.ts`:65,153,389
- `.claude/hooks/tests/page-line-missing.test.ts`:12
- `.claude/hooks/tests/parallel-selftest-exit.test.ts`:47
- `.claude/hooks/tests/paths.test.ts`:12
- `.claude/hooks/tests/phase-advance-replays.test.ts`:9
- `.claude/hooks/tests/phase-close-obligations.test.ts`:17
- `.claude/hooks/tests/phase-precondition.test.ts`:9
- `.claude/hooks/tests/photo-intake-optimizer.test.ts`:27,345
- `.claude/hooks/tests/pitch-capture-cleanup.test.ts`:8
- `.claude/hooks/tests/prereq-fails-repair.test.ts`:14
- `.claude/hooks/tests/prereq-fails.test.ts`:50,101
- `.claude/hooks/tests/pretool-bash-lease.test.ts`:22
- `.claude/hooks/tests/pretool-skill.test.ts`:25,1030
- `.claude/hooks/tests/promotion-recheck.test.ts`:106
- `.claude/hooks/tests/reader-consistency.test.ts`:108
- `.claude/hooks/tests/record-satellite-write-stage.test.ts`:16
- `.claude/hooks/tests/recorder-proof-isolation.test.ts`:11
- `.claude/hooks/tests/recording-driver-cleanup.test.ts`:7
- `.claude/hooks/tests/recording-driver-inputs.test.ts`:10
- `.claude/hooks/tests/registry-path-normalization.test.ts`:138,342
- `.claude/hooks/tests/repo-paths.test.ts`:58,112
- `.claude/hooks/tests/research-voc-context.test.ts`:26
- `.claude/hooks/tests/residue-triage.test.ts`:49
- `.claude/hooks/tests/retirement-dispatch.test.ts`:15
- `.claude/hooks/tests/retirement-signals.test.ts`:14,235,264,302
- `.claude/hooks/tests/review-copy-edit.test.ts`:18
- `.claude/hooks/tests/run-with-checkout-guard.test.ts`:18,144
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`:103,285,497,528,582,655
- `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`:41
- `.claude/hooks/tests/satellite-replay-consumer.test.ts`:48
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts`:16
- `.claude/hooks/tests/scan-skill-shape.test.ts`:16
- `.claude/hooks/tests/schema-spine.test.ts`:68
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts`:57,77,100,155
- `.claude/hooks/tests/scratch-writer-isolation.test.ts`:78
- `.claude/hooks/tests/selection-fields.test.ts`:17
- `.claude/hooks/tests/selection-import.test.ts`:17
- `.claude/hooks/tests/session-lease-held.test.ts`:37
- `.claude/hooks/tests/session-lease-replay.test.ts`:21,22
- `.claude/hooks/tests/site-media-publisher.test.ts`:170
- `.claude/hooks/tests/skill-effort-pins.test.ts`:72,88,154
- `.claude/hooks/tests/skill-registry.test.ts`:68
- `.claude/hooks/tests/slot-dispatch.test.ts`:9
- `.claude/hooks/tests/slot-render-fit.test.ts`:31
- `.claude/hooks/tests/slot-render.test.ts`:13,24
- `.claude/hooks/tests/spec-sandbox-paths.test.ts`:98,114,126,137
- `.claude/hooks/tests/state-fixtures.test.ts`:8
- `.claude/hooks/tests/step-commit.test.ts`:20
- `.claude/hooks/tests/stop-excluded-worker.test.ts`:15
- `.claude/hooks/tests/subagent-stop-completion.test.ts`:11
- `.claude/hooks/tests/template-shared-source.test.ts`:12
- `.claude/hooks/tests/unit-outcome-consumers.test.ts`:44
- `.claude/hooks/tests/unit-outcome-spine.test.ts`:98,454,684
- `.claude/hooks/tests/unit-outcomes.test.ts`:27
- `.claude/hooks/tests/userprompt-deliverable-gate.test.ts`:15
- `.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts`:170
- `.claude/hooks/tests/validate-handoff-schema.test.ts`:3767
- `.claude/hooks/tests/validation-profile.test.ts`:80
- `.claude/hooks/tests/variant-count-proofs.test.ts`:39,50,63
- `.claude/hooks/tests/verification-gates.test.ts`:41,702
- `.claude/hooks/tests/verify-aliases.test.ts`:47
- `.claude/hooks/tests/verify-bun-pin.test.ts`:51
- `.claude/hooks/tests/video-intake-optimizer.test.ts`:41,88,178,673,836,868,928
- `.claude/hooks/tests/video-intake-recordings.test.ts`:259
- `.claude/hooks/tests/voc-research-check.test.ts`:8
- `.claude/hooks/tests/walk-receipt.test.ts`:5
- `.claude/hooks/tests/website-writer-context.test.ts`:28
- `.claude/hooks/tests/writer-proof.test.ts`:267
- `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`:32
- `.claude/skills/_shared/libraries/build-record.test.ts`:21
- `.claude/skills/_shared/libraries/file-route/index.test.js`:11
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/collect-all.test.ts`:15
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/collect-all.test.ts`:16
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/collect-all.test.ts`:21
- `.claude/skills/_shared/libraries/page-measure-full-id.test.ts`:20,74,75
- `.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts`:16
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts`:8
- `.claude/skills/_shared/libraries/page-measure.mjs`:373,375
- `.claude/skills/_shared/libraries/page-measure.test.ts`:110,207
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts`:16
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/halt-log.test.ts`:13
- `.claude/skills/_shared/libraries/sanctions-register/scripts/collect-all.test.ts`:25
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts`:32,336,517,526,538
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts`:76,165,218,251
- `.claude/skills/_shared/libraries/secret-env/scripts/collect-all.test.ts`:32
- `.claude/skills/_shared/libraries/static-http.test.ts`:11
- `.claude/skills/_shared/libraries/tree-hash.test.ts`:10
- `.claude/skills/_shared/scripts/pool-smell.test.ts`:11
- `.claude/skills/_shared/scripts/retirement-retry.test.ts`:19,52
- `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts`:92,93,207
- `.claude/skills/admin-emdash-fleet/test/backup-store.test.ts`:51
- `.claude/skills/admin-emdash-fleet/test/export-tool.test.ts`:44
- `.claude/skills/admin-emdash-fleet/test/fleet-lock.test.ts`:14
- `.claude/skills/admin-emdash-fleet/test/fleet.test.ts`:101
- `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts`:466,479,506,529
- `.claude/skills/admin-emdash-fleet/test/register.test.ts`:166
- `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`:270
- `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts`:46
- `.claude/skills/admin-emdash-fleet/test/run-health.test.ts`:42
- `.claude/skills/admin-emdash-fleet/test/watch-install.test.ts`:80
- `.claude/skills/admin-factory-update/test/fixture-harness.ts`:383
- `.claude/skills/admin-factory-update/test/marker-atomicity.fixtures.ts`:34
- `.claude/skills/admin-factory-update/test/markerless-failed-adoption.fixtures.ts`:41
- `.claude/skills/admin-factory-update/test/markerless-first-parent.fixtures.ts`:47
- `.claude/skills/admin-factory-update/test/recovery.fixtures.ts`:25
- `.claude/skills/admin-factory-update/test/release-publisher.ts`:25
- `.claude/skills/admin-factory-update/test/replay-consumer.ts`:202,236,240,384,456
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts`:60
- `.claude/skills/admin-factory-update/test/root-registry.ts`:96,137,140
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`:46
- `.claude/skills/admin-factory-update/test/transition-five.fixtures.ts`:32
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts`:32
- `.claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts`:21
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts`:26
- `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts`:414
- `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts`:21,132
- `.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts`:17,22
- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`:61
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts`:28
- `.claude/skills/arch-define-entity/test/select-identity.test.ts`:17
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`:65
- `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`:132,314
- `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`:13
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts`:26
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts`:28
- `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`:219
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`:28
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`:27
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`:15,452
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`:22,589
- `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js`:102,375
- `.claude/skills/design-bootstrap-image-slots/test/slot-plan-parity.test.js`:207
- `.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts`:13,24
- `.claude/skills/design-create-compositions/test/action-function-regressions.test.ts`:23
- `.claude/skills/design-create-compositions/test/aggregation.test.ts`:14,25
- `.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts`:13
- `.claude/skills/design-create-mockup/test/refine-freshness.test.ts`:17
- `.claude/skills/dev-build-astro/test/emdash-kit/cold-install.test.ts`:11
- `.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs`:14
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`:225,246,289,331
- `.claude/skills/dev-build-astro/test/offer-forms/reporting.test.ts`:23
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`:404
- `.claude/skills/dev-build-astro/test/offer-privacy/reporting.test.ts`:23
- `.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts`:236
- `.claude/skills/dev-build-astro/test/offer-reservation/reporting.test.ts`:23
- `.claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts`:111
- `.claude/skills/dev-build-astro/test/offer-scoping/reporting.test.ts`:23
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`:526
- `.claude/skills/dev-build-astro/test/runner-reporting/pitch-motion-mount.test.js`:10
- `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js`:29,389
- `.claude/skills/dev-build-astro/test/scan-helpers-check5.test.js`:66
- `.claude/skills/dev-build-astro/test/version-migration/run.js`:145,171,203
- `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`:96,119
- `.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts`:61
- `.claude/skills/dev-build-emdash/test/add-offer.test.ts`:72
- `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts`:422
- `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts`:29
- `.claude/skills/dev-build-emdash/test/e2e.spec.ts`:115
- `.claude/skills/dev-build-emdash/test/end-offer.test.ts`:511,529
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts`:15,817,876
- `.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts`:12
- `.claude/skills/dev-build-emdash/test/gates/coverage-dist-root.test.ts`:9
- `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts`:17
- `.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts`:9
- `.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts`:11
- `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts`:11
- `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts`:21
- `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`:11
- `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts`:59
- `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts`:43
- `.claude/skills/dev-build-emdash/test/helpers/index.ts`:29
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts`:182
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-publish.ts`:227
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts`:262
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`:63
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts`:133,296,304,318,480,560,735,835,844,857
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`:165,166
- `.claude/skills/dev-build-emdash/test/simple-banner.test.ts`:31,54
- `.claude/skills/dev-build-emdash/test/spine.test.ts`:62,71,91
- `.claude/skills/dev-build-emdash/test/unit/offer-registry.test.ts`:80
- `.claude/skills/dev-build-emdash/test/unit/step-record.test.ts`:14
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts`:103
- `.claude/skills/dev-build-emdash/test/verify-emdash-compare.test.ts`:25
- `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`:352
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs`:15
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`:51
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts`:95
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`:37
- `.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts`:9
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`:200,647,672,827
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`:219,677,7819,7878,7917,7935
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`:70
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`:41
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`:287
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures-meta.test.mjs`:16
- `.claude/skills/dev-lens-connector/test/selection-publish.test.ts`:21
- `.claude/skills/dev-lens-connector/test/selection-rendered.test.ts`:11
- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts`:44
- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`:28
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts`:61
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`:39
- `.claude/skills/dev-render-satellite/test/favicon-marks.test.ts`:111
- `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts`:113
- `.claude/skills/dev-render-satellite/test/photo-emission.test.ts`:197
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`:51
- `.claude/skills/dev-render-satellite/test/record-expectations.ts`:657
- `.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts`:27
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`:26,512
- `.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts`:31
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts`:51,102
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts`:52
- `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`:29
- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts`:40
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts`:335
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`:71,90,110,124,211,238,271,294,318,340,369,400,427,453,470,510,529,568,593,622,671,696,725,765
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/fixture-runner-aggregation.test.ts`:17
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/init-run-manifest.test.ts`:35
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts`:40
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts`:42,70
- `.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts`:21,359,385
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`:28
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`:23,102
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts`:58
- `.claude/skills/test-audit-design-impeccable/test/disallowed-assets.test.ts`:16
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts`:20
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`:28
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`:325,342,361,379,398,452,475,501,518,536,556,576,597
- `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`:76,86,97,112,132,154,176,198,210,250,278
- `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`:235
- `.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts`:39
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`:74
- `.claude/skills/test-audit-satellite-network/test/transient-fs.test.ts`:8
- `.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts`:112
- `.claude/skills/test-verify/test/file-format-capture.test.ts`:11
- `.claude/skills/test-verify/test/meta-content-coverage.test.ts`:84,124
- `.claude/skills/test-verify/test/meta-discovery-runner.test.ts`:9
- `.claude/skills/test-verify/test/operator-dispositions.test.ts`:35
- `.claude/skills/test-verify/test/runner-aggregation.test.ts`:11
- `.claude/skills/test-verify/test/site-capture.test.ts`:37,90,110,122,138,155,172,192,204,228
- `.claude/skills/test-verify/test/spec-contracts.test.ts`:171
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts`:51
- `.claude/skills/write-satellite-content/test/batch-admission.test.ts`:45
- `.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`:75
- `.claude/skills/write-satellite-content/test/content-batch-contract.test.ts`:62
- `.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`:59
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`:534,568
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts`:70
- `.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts`:103
- `.claude/skills/write-satellite-content/test/phase-close.test.ts`:14
- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`:88,203
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`:64
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`:135,207,456,472
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`:125
- `.claude/skills/write-satellite-content/test/runner-aggregation.test.ts`:10
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`:78
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`:524
- `.claude/workflow/scripts/check-context-acceptance.test.ts`:28,134,161
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`:287
- `.claude/workflow/scripts/check-formspark-noform.test.ts`:8
- `.claude/workflow/scripts/check-residue-acceptance.test.ts`:21
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`:119
- `.claude/workflow/scripts/context-acceptance-font.test.ts`:8
- `.claude/workflow/scripts/dispatch-costs-route.test.ts`:79,89,156
- `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts`:178
- `.claude/workflow/scripts/missing-blepsis-replay.test.ts`:9
- `.claude/workflow/scripts/run-test-changed.test.ts`:79
- `.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs`:30
- `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`:28
- `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`:28
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts`:86,146
- `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts`:165
- `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts`:411
- `.claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts`:100
- `.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts`:78
- `integrations/tests/formspark-provision.test.ts`:118
- `integrations/tests/formspark-receipt.test.ts`:19
- `integrations/tests/hyperframes.test.ts`:19
- `integrations/tests/lens-closure-proof.test.ts`:49,57,822
- `integrations/tests/lens-mockup-support.test.ts`:20
- `integrations/tests/lens-mockup-types-release.test.ts`:15
- `integrations/tests/lens-verify-closures.test.ts`:26
- `integrations/tests/lens.test.ts`:57
- `integrations/tests/portal-pull.test.ts`:18
- `integrations/tests/portal-push.test.ts`:18
- `integrations/tests/portal.test.ts`:20
- `integrations/tests/runner.test.ts`:25
- `integrations/tests/seo-spider-shared.test.ts`:25
- `integrations/tests/seo-spider.test.ts`:19
- `integrations/tests/slug-escape.test.ts`:16
- `integrations/tests/verify.test.ts`:22

</details>

## Q2. Safest recovery of short pm directories

**D1. Keep normal cleanup local; use explicit run ownership for recovery. Combine (a) and (b), with a small self-identifying record for (c)/(d).** A short name is a lookup key, not deletion authority. The short dir needs the framework owner identity and, when managed, the owning akrogon run/unit identity. Include boot ID and process start identity, not a bare PID. Validate that deletion targets are exact owned children of the selected private short-temp namespace, not arbitrary paths taken from browser state. Preserve the 6a path budget (`forks/chrome-temp.md`, Taken; `.claude/skills/_shared/libraries/browser-owner/index.mjs:27–30,49–66` already supplies process identity components).

| Option | Covers | Remaining failure or unsafe case |
|---|---|---|
| (a) Widen underTmp | Surviving reaper after direct owner SIGTERM/SIGKILL can remove a **registered** pm root. | Reaper dies under whole-scope kill; registry can be deleted; dead owner does not prove every browser/daemon is dead. Allowing all XDG_RUNTIME_DIR would authorize removal of unrelated user services. Restrict to explicit owned pm roots. |
| (b) Manifest inside run root | Surviving wrapper and later reconcile can reclaim external temp before deleting run root. | Current run-root rm does not consume such a manifest. Deleting the manifest first loses recovery. A bare test has no akrogon run root. Creation must record allocation intent before launching children and leave enough identity for a kill during setup. |
| (c) Existing tmp-sweep with a real owner check | An independently running cleaner can recover a dead run after all in-run reapers were killed. | blepsis owner.json is a daemon record, not the test/run owner. A stale socket does not prove life, an absent socket does not prove death, and fd/fuser scans miss future pathname access. mtime is not liveness. Unknown or malformed legacy ownership must be kept/reported, not assumed dead. |
| (d) Name after owner | Helps locate and reconcile registered allocations without searching arbitrary trees. | PID reuse, reboot and shared/nested owners make a PID-only name unsafe. A full long owner key can recreate the socket overflow. Use a bounded unique name plus the authoritative record; never reuse a retired directory. |

Evidence: `reaper.mjs:29–30,148–177` implements (a)'s present limitations; `AK/src/run-check.ts:200–201` implements (b)'s present blind rm. Blepsis writes `browser-core-<target>.owner.json` with its own PID and a wall-clock started_at, without kernel start identity (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:2530–2531`). It is not sufficient as the sole ownership certificate. `src/shell.ts:55–62` in AK is a concrete future-pathname reader after its child exits, explaining why fd absence is not deletion authority.

**D2. Reclaim only after owner retirement AND descendant quiescence.** On normal close, stop the owned blepsis daemon and browser, wait for exit, remove both profile and short temp, and retire their registration. After owner death, stop the recorded run/browser units or exact recorded processes, confirm their end, then delete. A cleaner must not treat a still-existing run unit as disposable because its wrapper died. Coordinate allocation and retirement with collection so there is no check-then-delete race. This follows RU's intended stop-before-root-removal order (`src/run-check.ts:205–229`), but its stop implementation currently does not validate returned exit codes (`src/scope.ts:89–93`).

Keep a self-contained owner record with the pm allocation as recovery evidence, plus its reference in the run manifest. Record the intended unique external path before creation; publish its identity before launching browser/daemon children. The wrapper/reconciler must remove external allocations before removing the manifest. A crash between mkdir and registration must be a defined recoverable state, not an excuse to delete all unlabelled pm directories. No age threshold substitutes for this lifecycle (existing `index.mjs:76–80` best-effort registration does not provide it).

## Q3. Current cleanup can break live work

**R1. Age sweep can remove a quiet live tree.** `~/.local/bin/tmp-sweep:29–33` exempts run-* and akrogon-io-* but deletes every other eligible leaf entry and `/tmp/page-measure-*` based on newest mtime alone. A paused browser or a read-only fixture older than two hours can be removed while its owner is still alive. No liveness check exists; atime is not tested. Even `sweep():7–10` protects socket-containing trees by presence, not by ownership, and protects dead socket trees forever. The operator's previous age choice permits this risk; the new requirement “without breaking anything” cannot be claimed while it remains. [Systemd's temp guidance](https://systemd.io/TEMPORARY_DIRECTORIES/), checked October 14, explicitly distinguishes aging from lifetime and documents directory locks against tmpfiles aging. The custom shell rm does not honor those locks automatically.

**R2. The reaper deletes after signals without proving shutdown.** It issues SIGKILL, sleeps 500 ms, issues another scan/kill, then repeatedly rmSyncs recorded directories for up to a shared 60-second deadline (`reaper.mjs:154–175`). Sending a signal is not a wait/reap or cgroup-empty check. A still-exiting or blocked browser can have its live profile deleted. The repeat loop treats recreation as something to erase, not evidence of a writer. Additionally, it reads registry directories only after its kill scans (`:163–169`); a browser whose tags were wiped before a loaded reaper sampled its user-data-dir can be recorded for deletion but absent from udds used for process matching. That specific timing is **source-reachable but not reproduced here**, so confidence in its observed frequency is low. Preserve exact ownership, stop first and establish quiescence instead of racing a 60-second rm loop.

**R3. Reconcile races descendant teardown.** `AK/src/reconcile.ts:110–111,429–430` treats absent PID/old boot as sufficient to rm a run root; it does not check the run unit. The RU guard notices wrapper death later and stops its scope (`RU/src/scope.ts:64–77`). A reconcile pass in between can remove storage under live descendants. Its owner liveness also lacks process-start identity. No proof of an observed deletion from this race was obtained; the source order establishes the unsafe window.

**R4. At least one current browser teardown still pattern-kills.** `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:227–240` uses pkill -f with a user-data-dir expression before removing the runtime. This violates the operator's no-pattern-kill rule and matches text, not an owned process identity. Route it through the existing browser owner/recorded run termination. This is an existing source finding, not an action taken here.

**R5. Logout is not a dependable cleanup boundary here.** `loginctl show-user ivan -p Linger -p State -p RuntimePath` returned `Linger=yes`, `State=active`, `RuntimePath=/run/user/1000`. [loginctl's primary documentation](https://www.freedesktop.org/software/systemd/man/252/loginctl.html), checked October 14, says lingering retains the user manager after logout. Do not promise pm roots vanish on ordinary logout. Reboot clears this tmpfs; a live-system collector is still needed.

## Q4. Smallest changes and owners

1. **C1, L1:** Implement 6a as two explicitly owned allocations. Close/fail must clean both after their processes stop, including unexpected construction/launch errors. Register the short path and profile before child launch using mandatory identity-bearing records, not swallowed best-effort errors. Share the existing browser-owner lifecycle; extend its allowed deletion boundary narrowly and make its post-death deletion wait for actual browser/daemon quiescence (`index.mjs:76–89`, `reaper.mjs:154–175`, `page-measure.mjs:378–404`). Browser process-death repair stays coordinated with browser-dies-with-run, whose brief owns SIGKILL/SIGTERM and normal runtime absence (`issues/open/test-cost/browser-cost/browser-dies-with-run/brief.md:10–14`).

2. **C2, L2:** Fix the known source lifetimes: constructor/prep errors, cfm assertion-before-rm, preload/setter roots and the leak canary. Keep intended proof holders. Move remaining short browser anchors through L1's supported allocation/ownership mechanism. Normal cleanup must start immediately after successful allocation, not only after preparation returns (`forks/scratch-guard.md`, Findings; `csp-spine.test.ts:300–345,565–584`; `capture-failure-mode.test.ts:254–276`; `scratch-writer-isolation.test.ts:168–173,348–366`). No new grep guard or 377-file allocation migration is required.

3. **C3, akrogon:** Add the narrow external-temp manifest contract to managed run teardown and dead-run reconcile. Stop/confirm the recorded unit first, dispose owned external dirs, save terminal evidence where available, then remove run scratch/records. Preserve records on cleanup failure. Align .owner with boot/process-start/run-unit identity rather than PID-only checks. Do not delete a run root while its descendant guard is still working (`AK/src/reconcile.ts:110–111,415–443`; RU `src/scope.ts:64–93`, `src/run-check.ts:205–229`). This is the outside owner that makes whole-run-scope kills recoverable without a new framework daemon.

4. **C4, tmp-sweep:** Use the existing independent timer as backstop for declared pm allocations and legacy recovery. It must consume authoritative owner identity and unit/retirement status, honor the same live-directory protection, and never remove an unknown/live tree merely because it is quiet. Owned dead roots need no two-hour wait. Keep unknown legacy entries for explicit owner resolution. This changes the previously accepted unsafe age policy in response to the new safety requirement, rather than pretending it was already safe (`~/.local/bin/tmp-sweep:7–10,29–33`; `forks/chrome-temp.md`, carried condition).

5. **C5, execution contract:** Run disposable framework tests inside an owned TMPDIR lifetime, including supported bare runner entry points. Existing `.claude/workflow/scripts/run-test-changed.ts:427` ensures browser ownership but does not by itself create/own all test scratch. A direct arbitrary `bun test` without a managed namespace cannot have both guaranteed SIGKILL cleanup and “never delete live” for its unlabelled roots. Either route supported invocations through owned runs, or state that unknown bare-test roots require owner resolution. This is a real limit of missing ownership, not a proposed resource cap.

**P1. Done proof:** for the L1 allocation and a representative L2 scratch fixture, exercise success, injected setup/cleanup error, timeout, owner SIGTERM, owner SIGKILL, whole command-scope SIGKILL and stale records from an older boot. Verify owned processes stop before path absence and that an unrelated concurrent run survives. Kill at each allocation/registration boundary. Verify a quiet live browser survives repeated collector passes beyond 120 minutes, PID-reuse/foreign-path records cannot authorize deletion, and failed cleanup retains retryable identity. No destructive probes were executed for this review; these are required future proofs, not claimed passing results (Q3 source gaps and the browser-dies-with-run brief `:10–14`).

**Recommendation:** local source teardown plus one shared ownership contract spanning the disk profile and short runtime, recovered by akrogon's lifecycle and the existing independent timer. Widening underTmp or adding an age rule alone cannot satisfy whole-run SIGKILL and never-delete-live together.

Disagreements with “known to A”:

- **K1:** close/fail handle current known single-directory paths, not every thrown error or both future 6a allocations (`page-measure.mjs:378–404`).
- **K2:** the reaper exclusion is real, but widening it alone misses registry loss, whole-scope death and lack of confirmed shutdown (`index.mjs:69–80`; `reaper.mjs:147–175`). Live sampled reapers 189007, 649620, 653420 and 657418 all remained in the originating akrogon pane scope, despite detached spawn; detached/unref does not make them independent of cgroup termination.
- **K3:** run-check finally and dead-owner reconcile are conditional recovery paths, not proof that descendants are gone before deletion (`AK/src/reconcile.ts:110–111,429–430`; RU `src/scope.ts:64–77`).
- **K4:** the current sweep is not safe for all quiet live entries, and `Linger=yes` makes the ordinary logout assumption unreliable (Q3/R1/R5).
- **K5:** simple-banner, mpa-navigation, route-fidelity and page-measure-runtime have normal deletion; spine's bc-sp root is distinct from the scratch it removes. Preload/setter leaks remain real. The actual page-measure-runtime test is under `_shared/libraries`, not dev-render-satellite/test (Q1/A3–A5; `harness/spec-sandbox-preload.ts:6–10`, `spec-sandbox-paths.test.ts:98–142`).
