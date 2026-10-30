# Review B: composition-page-map

Verdict: **fix**. Initial blind review, 2026-10-29.

Base: `5b8293dcfce1304add263825c882a13fde57c61b`.
Reviewed head: `c3a748882129a7136e04af7cbb651d5f1de72ce8`.
Target: `origin/main` at `fb8c73e5381aafa14300934cff2084d754c8732b`; its merge-base with the reviewed head is the recorded base.

Read the brief, design and corrections, complete plan and implementation notes, implementation report, affected page-assembly/finalize/pre-page docs, schema, reference index, standing design and ponytail reference. Reviewed the whole base-to-head diff, including fixture and expectation changes. No peer review was read, no code was changed, and no commits were made. There are no changed AREA.md files or lesson removals.

## Findings

### F1 — Fix: the pre-page recording was patched instead of captured

Locations: `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/meta.json:13`, `recordings/recordings.json:19`, and `recordings/pre-page/project/.page-map.json:1`.

Source: the real `run-internal-gate-function-proof.ts` pre-page stage, whose `stagePrePageInputs` builds the input project and whose `collectAndVerify` invokes coverage. Its handoff explicitly exercises the checkpoint before page assembly. The recording replay and gate-text drift test in `internal-gate-function.test.ts` are the consumers.

The leaf changes the model-facing gate text, replaces its recorded digest with the new digest, and adds a page map to the captured project. The recording still claims the October 10 capture, old source revision, session and transcript. The implementation report explicitly confirms that no successful new pre-page capture happened. The live driver's seed does not produce this added map, and page-assembly-finalize writes bindings only later, with the map emitted at build end.

Consequence today: the green replay and drift guard certify an output and instruction revision that the recorded session did not produce or consume. Replaying the actual captured project, before the injected map, now exits 1 with `PAGE_MAP_MISSING` instead of its recorded non-blocking verdict. This is an affected existing proof failure hidden by editing its evidence, rather than a hypothetical stale-recording concern.

Contract: standing design's recorded-output rule requires re-recording when model-facing instructions change and forbids hand-patching recordings. It also violates review's rule that existing recorded output changes need a real cited source. The changed checkpoint's verification remains unproven despite the report's green claim.

Required repair: align the existing proof's pre-page operation with the changed checkpoint, then capture the smallest real affected stage through the existing driver and keep its genuine metadata, transcript and project output. Correct any proof-command change under plan.synthesis's equivalence rule. Do not refresh the digest or fabricate a post-build artifact to make the old capture pass. Any fresh model action must first have a covering grant. This finding requires A when it entails a proof-command correction or new live action under the repair split.

Evidence:

- `check review-B-driver-source: 0 implementation/check-review-B-driver-source-1793273699982-3951905.log` shows the real seed, handoff, verifier invocation, drift assertion and changed digests.
- `check review-B-final-shas: 0 implementation/check-review-B-final-shas-1793273988836-4173800.log` confirms the added map is the only change inside the captured pre-page project.
- `check review-B-original-prepage2: 0 implementation/check-review-B-original-prepage2-1793273795634-4034316.log` is a diagnostic assertion, not a passing coverage result. It copies the captured project to TMPDIR, removes only the leaf-added map, invokes the real coverage CLI and observes exit 1, `PAGE_MAP_MISSING`, and zero marker warnings. The temporary project is removed on exit. The original capture's `gate_report.txt` records exit 0 with eight marker warnings.
- `check review-B-doc-diff: 0 implementation/check-review-B-doc-diff-1793273652202-3895638.log` contains the current standing-design rule.

### F2 — Fix: coverage never adopts the required shared resolver

Location: `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:84` and `:132`.

Source: every real `composition-coverage` post-build gate invocation. The entry point defines its own `normalizeRoute`, parses `.page-map.json` itself, and defines private route and unit-id lookups. It never imports `composition-page-map-resolver.js`. Its new comment even says that the shared resolver will land in a follow-up, although that module is already delivered in this branch.

Consequence today: the delivered coverage gate still owns a second implementation of the membership/data-file join. The promised single rule shared by all four checks is absent from the final implementation. In particular, architecture uses the resolver's set of matching template entries while coverage separately selects the first matching entry for each member. This finding is the explicit shared-authority contract breach, not a claim that current fixture output differs or a request for general refactoring.

Contract: the brief's What, design Q1's one-resolver decision and leaf architecture, and plan D1 explicitly require this consumer to use the shared module. This is unfinished requested work, not an optional abstraction.

Required repair: use the delivered resolver for coverage's page-map reading, route normalization/lookup and declared template membership, retaining the existing content-validation lanes and required missing-map findings. Delete the temporary duplicate implementation and its follow-up claim. Re-run the planned coverage and criterion proofs because their inputs change.

Evidence: `check review-B-product-diff: 0 implementation/check-review-B-product-diff-1793273652019-3895371.log`, `check review-B-code: 0 implementation/check-review-B-code-1793273634619-3889673.log`, and `check review-B-reference-locations: 0 implementation/check-review-B-reference-locations-1793273965567-4140671.log` show both implementations and their live call sites.

## Verification

- E1 — Read back the red-first log `implementation/check-composition-page-map-tests-1793270872795-1938749.log`. It shows the #483-shaped project rejected by base checks 16/18. Read back `implementation/check-suite-final-1793273396994-3652787.log`: 81 pass, 0 fail, including all 11 criterion tests, reader-consistency, writer-proof and migrated hook consumers. This run follows the final edits to those tests. The slice correction preserves the check-block assertion, and the stale-member expectation changes follow the explicit design correction. Neither is a proof-command replacement.
- E2 — Read back the page-map self-test and fixture-runner logs, including `implementation/check-verify-page-map-1793272292429-2977922.log` and `implementation/check-fixture-runners2-1793273151331-3584064.log`. The required unit_id cases and the content, image, section-field, canonical and purity fixtures pass. The earlier fixture-runner failures have changed materializers and subsequent green runs, so they are not unexplained base reds.
- E3 — The report claims composition-spine and MPA navigation green but supplies no kept current log for either. Filled that evidence gap directly with the planned commands: `check review-B-spine: 0 implementation/check-review-B-spine-1793273874343-4068472.log` reports 99 pass, 0 fail; `check review-B-mpa: 0 implementation/check-review-B-mpa-1793273891085-4068473.log` reports 10 browser tests passed, real Astro builds, all gates passed and `mpa-navigation: ok`. Expected negative-fixture messages are not suite failures. No model calls were made.
- E4 — The implementation reports `akrogon verify` green. Read its latest kept cheap-check output, `implementation/check-cheap-1793273603950-3848636.log`, rather than rerunning the full configured suite without a code change. No check command or runner configuration is removed, filtered or disabled by this diff. The current setup was also run under the configured install lock: `check review-B-setup: 0 implementation/check-review-B-setup-1793273771889-4027071.log`.
- E5 — Opened the live docs describing the changed behavior. Page-assembly steps 7/8 and Output now name the manifest/member unit id; finalize step 11 names null for status pages; the schema requires string or null; the pre-page automated command drops the maps argument. The implementation leaves the gate bindings unchanged as required. `git diff --check` and final clean-worktree inspection passed in the audit commands. F1 remains a material verification defect despite green deterministic tests.

No Nits are held. No operator-only permission or missing environment value was established by this read-only review. A failed model dispatch in the implementation report is not evidence of a particular permission failure, and this review does not authorize a new model launch.

## Test-Change trailer judgments

The inventory below is extracted from `origin/main..HEAD`, using the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

- T1 — Criterion-test additions, page-map shape tests and writer refusal test are justified by brief criteria 1–3. The corrected test slice and exit-code assertion preserve those outcomes. Accepted.
- T2 — Reader-consistency and extract-family stale-file expectation deletions are justified by design Q1 RC2. The membership resolver still catches UNASSIGNED_PAGE independently. Accepted.
- T3 — Ordinary fixture/materializer maps, binding unit ids, component-map shape corrections, status nulls, type literals, and the MPA kit integration follow the new declared-membership/build contract. Their old assertions remain. Accepted, except for the captured pre-page project in F1.
- T4 — The pre-page digest and captured-project map trailers cite the intended gate change, but no real source supports the changed capture. Rejected under F1.
- T5 — The seven fidelity-revert trailers restore unrelated recording bytes to base, leaving no fidelity recording change in the reviewed final diff. Accepted as reversions.

All exact trailers follow, grouped by commit. The grouping judgments above apply to every listed line.

### bf12372657

- Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts new criterion proofs for #483 criteria 1-2 (brief + plan D1-D7); no existing expectation weakened.
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-page-map.js self-test PASS_MAP gains unit_id and two new shape-mismatch cases for the criterion-3 gate shape check (plan D2).
- Test-Change: .claude/hooks/tests/writer-proof.test.ts adds the writer-refusal case for a binding missing unit_id (criterion 3).
- Test-Change: .claude/hooks/tests/reader-consistency.test.ts re-aims the architecture boundary at page-map resolution and deletes the outdated stale-member-file expectation (design Q1 RC2); fixture gains .page-map.json, _component-map.json and component stubs.
- Test-Change: .claude/hooks/tests/fixtures/reader-consistency/project/.page-map.json + component-library/_component-map.json + src/components/*.astro are the emitted-surface inputs the updated test consumes.
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts drops the inline stale-member coverage case, duplicate of the reader-consistency expectation deleted under the same design line.


### bdbda441a0

- Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts expectation correction: block slices matched their own header at offset 0, never truncating the check block
- Test-Change: .claude/hooks/tests/reader-consistency.test.ts expectation correction: asserted boolean code===0 against 0 instead of the exit code
- Test-Change: .claude/hooks/tests/conditional-consumer-ts-binding.test.ts materializer emits .page-map.json per the leaf's declared-membership contract
- Test-Change: .claude/hooks/tests/extract-template-family-spine.test.ts materializer emits .page-map.json per the leaf's declared-membership contract
- Test-Change: .claude/hooks/tests/internal-gate-function.test.ts materializer emits .page-map.json per the leaf's declared-membership contract
- Test-Change: .claude/hooks/tests/media-intake-spine.test.ts materializer emits .page-map.json per the leaf's declared-membership contract


### 723e3ca651

- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/meta.json recorded gate_text_sha256 refreshed for the deliberate D8 gate-text change
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/recordings.json same hash refresh in the recordings index


### 8befcdc050

- Test-Change: .claude/skills/dev-build-astro/scripts/verify-n1-content-source-fixtures.js materializer emits .page-map.json per the leaf's declared-membership contract
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js same
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js same
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js same
- Test-Change: .claude/hooks/tests/approved-render-coverage.test.ts inline .page-map.json gains unit_id for the shared reader's required field
- Test-Change: .claude/hooks/tests/analytics-sink-skip.test.ts PAGE_MAP constant gains unit_id for the shared reader's required field
- Test-Change: .claude/hooks/tests/composition-spine.test.ts pushed thank-you page-map entry gains unit_id:null (status page semantics)
- Test-Change: .claude/skills/cast-draft-changelog/test/run-fixtures.ts PageMapEntry literals gain unit_id (required by the updated type)


### 6922863eab

- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs gains the page-map integration the kit template already carries (coverage/arch gates consume the emitted map)


### 60d1902282

- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/child-transcript.jsonl revert of stray --record export, unrelated to leaf changes
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/gate_report.txt same revert
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/meta.json same revert
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/components/Hero.astro same revert
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/components/RichText.astro same revert
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/components/Services.astro same revert
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/utils/inner-content-styles.ts same revert


### 06d2d0d319

- Test-Change: .claude/hooks/tests/fixtures/composition-spine/stage11-site/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/_component-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/project/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/project/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/hooks/tests/fixtures/writer-proof/render/site/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-dropped-paragraph-nonfirst-route/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-scalar-drop/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-typed-drop/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-analytics-sink-skipped/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-collection-dynamic-no-route-field/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-content-reference/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-nested-shared-final-segment/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-secondary-archetypes/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-typed-payloads/project/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/image-prop-wiring/template-singular/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/image-prop-wiring/unverifiable-ts-data/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/page-map-writer.cjs page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-content-authority-ambiguous/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-n1-derived-key-collision/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-n1-duplicate-body-strict/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-n1-manifest-cardinality/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-n1-manifest-override/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-n1-missing-derived-key/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-props-only-no-consumer/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-shared-source-combined-unresolved/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-stale-canonical-data-key/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/pass-combined-shared-slice/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/pass-n1-derived-keys/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/pass-n1-duplicate-body-nonstrict/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/pass-n1-heading-fallback/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/pass-n1-single-bare-key/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/n1-content-source-fixtures/pass-props-only-consumer-count/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/section-content-purity/fail-template-disclaimer-in-items/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/section-content-purity/fail-template-hero-eyebrow-prefix/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-template-conditional-present-empty/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/pass-template-conditional-absent/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/pass-template-hero-complete/fixture.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/page-map-writer.cjs page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/.page-bindings.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/page-map-writer.cjs page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract
- Test-Change: .claude/skills/dev-build-emdash/test/negative/write-profile/KEPT_ROUTE_ADAPTED/files/.page-map.json page-map/bindings gain unit_id and declared-membership fields per the leaf contract


### c3a7488821

- Test-Change: .claude/skills/dev-build-astro/scripts/verify-page-map.js validateEntries requires unit_id (leaf D2)
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/.page-map.json new committed map so the fixture's arch gate passes under page-map resolution
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/project/.page-map.json new committed map so the recorded coverage replay passes
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-empty-dataset/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-missing-dataset/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-orphan-dataset/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-props-owned-links/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/pass-county-grouped/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/variant-default-positive/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/variant-mandatory-negative/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/variant-service-slug-positive/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/variant-unknown-negative/project/.page-map.json new committed map binding the fixture's home data file
- Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-slices/expected/.page-map.json new committed map for the one expected/ tree coverage runs on

## 2026-10-29 check.repair

Starting head: `c3a748882129a7136e04af7cbb651d5f1de72ce8`.
Repair commit: `ef71adfa0` (`fix(composition-page-map): share coverage page-map resolution`).

Re-read both reviews and all contract/plan/report artifacts. A Fix 1 and B F2 describe the same shared-resolver contract defect and are repaired together in this one commit. Coverage now calls the existing resolver's `readPageMap`, `entryForRoute` and `templateEntries`. Both custom data-file lookup sites use it, and template coverage validates the matching entries while retaining the finding for each unbound declared member. The duplicate normalization, private reader/lookups and false follow-up comment are deleted. No tests, expectations, recordings, docs, runner configuration or locked decisions were changed.

Before evidence: `check repair-B-routing: 0 implementation/check-repair-B-routing-1793274149231-83698.log` shows the duplicate reader and route/unit-id lookups and the affected callers. After evidence: `check repair-B-diff: 0 implementation/check-repair-B-diff-1793274240984-174213.log` shows their replacement with the shared resolver and a clean diff check. This was a shared-authority contract integration Fix, not a demonstrated output bug, so no new reproduction test or source-wording test was added. Acceptance uses the existing planned proofs written before this repair.

### Repair verification

- P1 — `check repair-B-criteria: 0 implementation/check-repair-B-criteria-1793274237641-167177.log`: the existing criterion 1/2 CLI proof passes all 11 tests, including missing-map reporting and missing template members.
- P2 — `check repair-B-hooks: 0 implementation/check-repair-B-hooks-1793274246842-167158.log`: 166 tests pass across reader-consistency, writer-proof, composition-spine, internal-gate-function, extract-template-family-spine, media-intake-spine and conditional-consumer-ts-binding. The patched recording's deterministic replay remains green, which does not resolve F1's provenance defect.
- P3 — `check repair-B-coverage-fixtures: 0 implementation/check-repair-B-coverage-fixtures-1793274252508-167159.log`: all seven planned content/field/image/canonical/purity/extraction/approved-data fixture runners pass. Each command is joined with `&&`, preserving a failing exit instead of masking it.
- P4 — `check repair-B-page-map-and-render: 0 implementation/check-repair-B-page-map-and-render-1793274265166-216006.log`: page-map self-tests and render-paragraph-coverage fixtures pass.
- P5 — `check repair-B-contract-check: 0 implementation/check-repair-B-contract-check-1793274264327-216008.log`: criterion 5's removed-inference and binding/checkpoint contract checks pass.
- P6 — `check repair-B-mpa: 0 implementation/check-repair-B-mpa-1793274288110-216003.log`: real Astro builds, 10 browser tests and every MPA gate pass on the repaired inputs.
- P7 — `akrogon verify` run `b7dcff42-53f9-41dc-9778-64e523673fd7` reports `verify leaf ef71adfa0e382f2eb8b7e7df5b2b6bb4fd167bda: green`. Its kept cheap-check output is `implementation/check-cheap-1793274312581-229936.log`, read back after completion. No merge_checks command was run. `check repair-B-final-state: 0 implementation/check-repair-B-final-state-1793274357891-339112.log` confirms the committed head and clean worktree.

The configured setup ran first under the install lock. The product dependency changed for coverage proofs, so those proofs were rerun. Writer/schema/component-import code and the proof inputs did not change. The repair makes no model or outside calls and creates no live fixtures.

### Handed to A

- B F1 — The changed pre-page checkpoint still lacks a genuine current recording. This meets the check.repair exceptions for a proof-command correction and a missing capture runnable through existing tooling. Criterion 5's changed checkpoint and the affected existing `internal-gate-function.test.ts` recording need the existing `run-internal-gate-function-proof.ts` driver aligned with the checkpoint, then the affected pre-page stage genuinely captured. The old captured digest/project must not be hand-patched. Any new model action needs a covering grant before launch. No absent proof machinery or operator-only permission failure was established in this pass.

## 2026-10-29 check.review after check.fix

Verdict: **ready**. This entry supersedes the initial fix verdict and the F1 handoff above.

Prior reviewed base/head: `5b8293dcfce1304add263825c882a13fde57c61b` / `c3a748882129a7136e04af7cbb651d5f1de72ce8`.
B repair head before refresh: `ef71adfa0e382f2eb8b7e7df5b2b6bb4fd167bda`.
Refreshed base: `27bad176d1491eafd8d805a81b4edca25d00dc63`.
Refreshed B repair head: `bae1627565b8b93fef8d479c4f28cf8d239c2fbd`.
Reviewed final head: `12ff7698f7a14f728462b4c5c00efd8f0db17830`.

Re-read the current skill and references, brief, design, full plan and updated implementation report. Computed the required range-diff independently in `check recheck-B-range: 0 implementation/check-recheck-B-range-1793277884503-2498321.log`. All 13 initially reviewed commits are patch-equivalent after rebase. The added commits are B's known resolver repair plus A's four driver/capture commits. Reviewed those additions, not main's commits. No AREA.md or product documentation is changed by this repair. Opened the unchanged checkpoint doc and proof/test entry points to ground the scoped proof. No commits or product edits were made during this re-check.

### Earlier findings

- F1 — Resolved. `4439109b2a` moves the required page-map fixture into the actual driver input, `a229ff5035` supplies the handoff's required workspace/business context, and `488a156aa0` admits only the explicitly scoped pre-page partial result. `12ff7698f7` exports genuine current captures. Both recordings name source revision `488a156aa05435601b418f6a3cfa7ca0447cda95`, current capture dates, real session/agent IDs and their original capture command. Fidelity session: `55c4d0d2-2bb1-473b-983b-35bde925db4d`; pre-page session: `78add667-de00-4081-bb8e-a2127ef9184a`.
- F2 / A Fix 1 — Remains resolved. The B repair replays as `bae1627565`; its coverage source is byte-identical to `ef71adfa0`. Coverage uses the shared resolver. A's four repair commits do not change this implementation.

### Proof and evidence judgment

- V1 — The fourth authorized driver run passed: `check fix-A-record5: 0 implementation/check-fix-A-record5-1793277801749-2264392.log`. Read its preserved report and both stage manifests. Both stages have a non-blocking verdict and successful real verifier invocation. The pre-page stage has the expected missing-marker warning, and its actual session log documents the scoped checkpoint work and the three out-of-scope preparation entries. The authorized principal, local Claude login, sonnet-5-5/high pin and two-stage operation match readiness.yaml's covering grant, whose final bound is four runs. This review launched no model sessions.
- V2 — `check recheck-B-capture-integrity: 0 implementation/check-recheck-B-capture-integrity-1793277952998-2575128.log` compares the committed recordings with preserved run evidence. Metadata matches the manifests, gate hashes match the recorded source revision, and transcripts, gate reports and all 8 fidelity / 14 pre-page captured project files match byte for byte. The driver and both gate documents are unchanged between the capture revision and the final head, so no changed model input invalidates this recording. This resolves the original provenance failure rather than merely accepting green replay.
- V3 — The invocation and verifier cases remain the same. The proof acceptance correction is limited to the pre-page stage's partial route status, as the operator directed: residue must contain only plugin-dependency-setup, forms-provision or compute-batch-assignments. Fidelity still requires success; real verifier success and absence of HALT remain necessary. This preserves the intended scoped non-blocking/marker-warning observation. The report explains the old status requirement, corrected requirement and cause; its recorded 15-case offline matrix passes (`check fix-A-verdict-unit2: 0 implementation/check-fix-A-verdict-unit2-1793277551241-2260972.log`). Independently checked the real captured log plus deliberate breaks in `check recheck-B-verdict-guard: 0 implementation/check-recheck-B-verdict-guard-1793278005577-2601018.log`: checkpoint omission, failed re-verification and HALT each prevent acceptance. The temporary diagnostic copy is removed on exit. No full-route or successful-build outcome is claimed by this scoped proof.
- V4 — `check fix-A-internal-gate-test: 0 implementation/check-fix-A-internal-gate-test-1793277816972-2413557.log` runs after the new recording files were written and passes all 17 tests, including both replayed verdicts and gate-text hashes. No existing test assertions or runner settings were changed. Earlier product-proof evidence remains valid because the range-diff preserves those patches and the new commits change only the capture driver and its recorded output. No redundant suite rerun was needed.
- V5 — Read back the completed current-head configured check log, `implementation/check-cheap-1793277848832-2424593.log`. It identifies head `12ff7698f7a14f728462b4c5c00efd8f0db17830` and completed green checks, including lint and typechecks. `check recheck-B-final-boundary: 0 implementation/check-recheck-B-final-boundary-1793278032558-2612397.log` confirms the clean worktree, final head and unchanged capture inputs. No configured test/check was skipped or disabled by the repair.

No blocking findings or Nits remain held by B. No operator action remains open for F1. The fourth capture consumed the final granted run; no additional paid action is required for this verdict.

### Repair Test-Change trailers

The prior 95-trailer inventory and judgments stand for the patch-equivalent original commits. The 13 additional trailers below all belong to `12ff7698f7`. Each is accepted: the cited genuine capture is established by V1/V2, and the changed files are recording outputs rather than hand-edited expectations. The driver's other three repair commits and B's resolver repair change no file matched by the test-path rule.

- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/meta.json genuine --record capture replaces hash-patched recording (B F1; run 9381a153)
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/child-transcript.jsonl same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/project/.render-coverage-report.json same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/project/src/components/Analytics.astro same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/project/src/layouts/BaseLayout.astro same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/project/src/scripts/motion-observer.js same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/meta.json genuine recapture in the same --record run
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/gate_report.txt same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/child-transcript.jsonl same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/components/Hero.astro same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/components/Services.astro same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/src/utils/inner-content-styles.ts same capture
- Test-Change: .claude/hooks/tests/fixtures/internal-gate-function/recordings/recordings.json index for both genuine captures

## 2026-10-29 merge attempt 0fe8156c: red verify

Attempt: `0fe8156c-1e6e-4954-b5f9-ab707f653fed`.
Land/verify run handed over: `1507b356-300d-4ae7-b171-8d05e6f74d6e`.
Rebase target: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`.
Rejected/tested head: `930c6438e064a8e5390f37cf467a6b212f3aa59f`.
Prior reviewed base/head: `27bad176d1491eafd8d805a81b4edca25d00dc63` / `12ff7698f7a14f728462b4c5c00efd8f0db17830`.

The command already applied this rebase. B did not fetch, rebase, edit product files, commit or push. The live worktree is clean and matches the handed-over top. Independent range-diff shows all 18 branch commits patch-equivalent after rebase (`check merge-B-command-routing: 0 implementation/check-merge-B-command-routing-1793280128562-3549281.log`).

### Failed command and output

Top-level invocation: `akrogon verify --attempt 0fe8156c-1e6e-4954-b5f9-ab707f653fed`.
The configured merge verification ran the full `bun run framework:verify` closure. The failed member was `hooks:selftest`, invoked as:

```text
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

Read the kept red log with `akrogon log`: `implementation/check-verify-1793280031868-3364300.log`. The runner completed 4,794 hook tests: 4,792 pass and 2 fail. Both `framework:verify:core` and `framework:verify` exited 1.

- M1 — `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names` fails at `verify-aliases.test.ts:417`. Its `unwired` result contains `.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, expected empty. This is caused by the leaf: it adds the criterion test but package.json has no reachable full-verify command running it. The test's existing closure assertion is correct. The test must be wired into the configured verification closure without weakening that assertion or skipping the criterion cases.
- M2 — `capture-verify.ts --case record keeps failure evidence at caller and default holders` fails at `capture-failure-mode.test.ts:230`, through the pair's final checkout-entry check: `capture-verify.ts --case record caller+default run gained entries: !! seo/`. This is an observed second failure, not a proven leaf-caused defect. No file in that capture driver's failure path is changed by this leaf. Its narrow reproduction must distinguish a capture leak from another concurrently running test's checkout write before choosing a repair. No assertion change, cleanup deletion or base-red claim is justified by the current evidence.

### Disposition

The aggregate red has a concrete cause in the leaf's diff (M1), so the no-leaf-cause unchanged-head retry/known-red branch does not apply to this rejected verification run. B did not rerun the full suite or file M2 as a known base red. There is no green merge receipt for this top, and no merge check or push was attempted.

Handed to A under the merge/check.repair proof-command exception: M1 needs correction of the configured proof wiring. A must reproduce with the narrow failing test commands, retain their evidence and address M2's cause or establish its retry/base disposition. Then rerun the prescribed verification after the repair. The current failure is not a reason to change any test expectation or the leaf's locked criteria.

Source evidence: `check merge-B-failure-source: 0 implementation/check-merge-B-failure-source-1793280102337-3548889.log` traces the closure assertion, checkout-entry assertion and leaf file changes; `check merge-B-batch: 0 implementation/check-merge-B-batch-1793280074645-3548366.log` records the held attempt, target, top and wake=red state. Both logs were read back.

## 2026-10-29 check.review after merge-red repair

Verdict: **ready**.

Rejected merge attempt/run: `0fe8156c-1e6e-4954-b5f9-ab707f653fed` / `1507b356-300d-4ae7-b171-8d05e6f74d6e`.
Rejected base/head: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2` / `930c6438e064a8e5390f37cf467a6b212f3aa59f`.
Re-check base/head: the same base / `71bf222bef5309bbcba97edccaa79c507f6d2abd`.

Re-read the skill/references, brief, design, plan and updated report. The branch was not refreshed again. Reviewed only `930c6438e0..71bf222bef`: one commit, two added lines and one replaced line in package.json. No product logic, test assertions, fixtures, captures, runner limits, skips or locked criteria changed. No documented product behavior changed. Opened the existing testing guide and traced the live verification aliases and closure guard. There are no changed AREA.md files. No code edits or commits were made in this review.

### Merge findings

- M1 — Resolved by `71bf222bef`. `test:sb-composition-page-map` runs the existing complete criterion test under `bun test --isolate`. Appending that alias to `test:sb-arch-selftests` makes it reachable through `framework:verify:rest-c` and the full core closure. Existing members stay present, and the closure/duplicate-execution guards remain unchanged. The updated implementation report records the rejected merge base/head, failure and wiring correction. This is correction of the proof wiring, not a product/test-expectation repair. The old direct proof and the new alias execute the same 11 cases without filtering; those cases still verify the deliberate breaks' nonzero results and named findings.
- M2 — **Inconsistent**, not a proven product defect or known base red. The original full run failed its checkout-entry assertion with `!! seo/` (kept original log: `implementation/check-verify-1793280031868-3364300.log`, reviewed in the merge entry above). A's narrow retry passed 3/3 and its selected parallel retry passed 78/78. Those retries used Bun 1.4.4, so B also ran the unchanged failing test file with the merge's pinned Bun 1.4.3-canary.1 (`620b50f6a`), isolation, timeout and the recorded base. It passes 3/3, including the real capture failure path and cleanup absence checks. No assertion was relaxed. The cause of the original concurrent `seo/` appearance remains unproven. No known-red waiver or issue filing is claimed. The next full merge verification remains authoritative for the full parallel batch.

### Current evidence

- S1 — `check recheck2-B-diff: 0 implementation/check-recheck2-B-diff-1793280404126-3722495.log` shows the entire repair, clean worktree, exact head and clean diff check. `check recheck2-B-command-evidence: 0 implementation/check-recheck2-B-command-evidence-1793280437832-3739019.log` traces the complete alias path and the base-sensitive unwired-test guard.
- S2 — `check recheck2-B-alias: 0 implementation/check-recheck2-B-alias-1793280463273-3744488.log` runs `node_modules/.bin/bun run test:sb-composition-page-map` on head `71bf222bef`, base `a6e02d5fc4`: 11 pass, 0 fail, 50 assertions. `check recheck2-B-closure: 0 implementation/check-recheck2-B-closure-1793280462168-3744489.log` runs `env AKROGON_BASE=a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2 node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts` on the same head: 29 pass, 0 fail, including reachability and no-duplicate guards. These establish the wiring correction's equivalence to the existing criterion proof. No new red on the rejected head is required for this proof-command correction; the original merge red already records the unwired outcome.
- S3 — `check recheck2-B-cleanup-retry: 0 implementation/check-recheck2-B-cleanup-retry-1793280475924-3744487.log` runs `env AKROGON_BASE=a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2 node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-failure-mode.test.ts` on the same repaired head: 3 pass, 0 fail, 42 assertions. A's recorded supporting retries were read back: `check fix-A-m2-repro: 0 implementation/check-fix-A-m2-repro-1793280291913-3650687.log` and `check fix-A-m2-parallel: 0 implementation/check-fix-A-m2-parallel-1793280327551-3684214.log`.
- S4 — The report records configured `akrogon verify` run `e8cce8c4` green at `71bf222bef`. Read back its completed cheap-check log `implementation/check-cheap-1793280367881-3693939.log`, which identifies this exact head and shows completed checks, lint and typechecks. No full merge suite was rerun in this review. The previous product/recording Fixes remain resolved because this repair touches only package.json. Setup ran under the configured install lock before the additional narrow proofs. No live model or outside action was made.

No blocking findings or Nits remain held by B.

### Additional Test-Change trailer

`71bf222bef` carries the following supplemental citation. Accepted against the actual rejected merge's unwired-test finding. The referenced test's bytes and assertions are unchanged; package.json is the only changed file and is not test-path-matched.

- Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts wired into the configured verification closure per verify-aliases' unwired-new-tests rule
