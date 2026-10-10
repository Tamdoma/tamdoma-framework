# Review B: motion-coverage-probes

Date: 2026-10-08
Phase: check.review
Base: `01f44f41d15b7fbd22e5726208a6c3e16d6678c0`
Reviewed head: `88206dc7451b1c4beeaaa740ea8675ee6a5e53f4`
Verdict: **fix**

Initial blind review of the whole implementation. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: Inline declared reveals disappear from coverage when data-animate follows style

Location: `.claude/skills/_shared/libraries/motion-vocabulary/index.js:107`, and the newly narrowed inline-style candidate filter at line 358.

Source/outcome: brief criterion 2 explicitly requires a declared reveal with no working trigger to fail. HTML attribute order is unrestricted. The supported input `<div style="opacity: 0" data-animate>Hidden</div>` has a declared reveal, permanent hiding, and no trigger.

Trace: extraction searches for data-animate only in tagPrefix, which ends at the closing quote of style. When data-animate follows style, extraction emits `div[style]`; the new filter discards it. This defect is introduced by the narrowed filter, even though the incomplete tagPrefix extraction existed on base.

Verification at the real CLI boundary: `node .../motion-vocabulary/scripts/run-mockup-coverage.js --record <temporary variant.html>`.

- `<div data-animate style="opacity: 0">Hidden</div>`: exit 1, status fail, `MOTION_TERMINAL_STATE_MISSING`.
- `<div style="opacity: 0" data-animate>Hidden</div>`: exit 0, status pass, findings [].

Consequence today: finalization accepts permanently hidden declared content solely because of attribute order. Criterion 2 is not met. The corpus's inline-style case places data-animate before style, so it does not catch this failure.

Repair: inspect attributes across the complete opening tag before narrowing inline candidates. Add the attribute-after-style scenario at the CLI boundary and show fail-before/pass-after.

### F2: Required descendants of opacity-zero ancestors are recorded visible

Location: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs:56` and `:80`.

Realistic source: the committed `test/variant-review-fixtures/probe/reveal.html` contains the actual required text “Scroll-revealed content.” in `#reveal p`. The review map contract permits a content-quote source and a selector for the required element, so mapping that paragraph is a supported review input. With JS off, the fixture's parent `#reveal` stays opacity 0.

Trace: the ancestor loop considers display and visibility, but not opacity. checkVisibility enables CSS visibility checking without opacity checking. The paragraph's own computed opacity is 1, so SNAP_FN reports visible even though its ancestor makes it invisible.

Live Chromium verification using the product's exported itemVisibilityExpr on the unchanged committed page, fresh `javaScriptEnabled:false` context, viewport 360x800, scrolled into view:

- `#reveal`: check_visibility true, opacity 0, in_viewport true, visible false.
- `#reveal p`: check_visibility true, opacity 1, hidden_ancestor null, in_viewport true, visible true.

Consequence today: mapping required text inside a reveal can record `loads.js_off: visible` for invisible content. This violates criterion 6 and the design's ancestor-aware visibility contract. Existing acceptance maps target the hiding section itself, so their passing assertions miss this case.

Repair: account for ancestor opacity in the shared visibility measurement, preferably using the browser's native opacity visibility option. Test the existing fixture's paragraph target against the actual browser result, including its JS-off load.

### F3: Criterion 10 judgment proof has no real acceptable or unacceptable page

Location: `.claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts:121`, its `records/` inputs, and `skill/proof-motion-judge/SKILL.md`.

Required outcome: brief criterion 10 and the binding design require real judgment runs on a known-acceptable page and a known-unacceptable page, with replayable model/date/revision/capture evidence. The plan also calls for fixture pages and maps under this judgment fixture.

Trace: stageLane copies hand-written records directly into the consumer. It never loads a fixture page or generates either input with the product probe. The README explicitly calls the inputs hand-written. The judged artifact paths (`variant-02-services.html` and `variant-04-pricing.html`) have no corresponding fixture pages/maps here. The model is real, but it only applies a dedicated synthetic-record verdict skill. The shipped rendered-variant-review instructions are not exercised by those recordings.

Consequence today: replay can remain green when production review mapping or judgment is broken, and no evidence establishes that either real page is accepted/rejected. Criterion 10 remains unverified despite the report marking it complete. The 11 replay tests check recording presence, metadata, verdicts, and tier, not page/probe provenance or the production review instruction boundary.

Repair: add/use real known-good and unreachable-content fixture pages at the target size, generate their bound probe evidence, record the actual review judgment instructions through launchSkillSession, and replay the resulting recordings. Keep the required model, permission mode, date, revision, and capture command. This requires new live runs and belongs with A under the repair skill's handoff rule.

## Verification and coverage

Reused implementation evidence because the reviewed head is unchanged:

- Reported parity, contracts, and composed test_changed commands passed. Configured parity/contracts/test/test_changed commands share those same operations.
- Inspected `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/mcp-proofs/hooks-selftest.log`: 2398 pass, 0 fail, 164 files, completed terminal result.
- Inspected `review-variants-selftest.log` in the same folder: 19 cases pass, including probe-pass/probe-no-effect/probe-unmapped.
- Inspected `test-motion-probe.log` in the same folder: four Playwright cases pass, four blepsis page records produced, state comparison passes.
- Reported entry-point, summary, refine-freshness, record-hash, fail-before, and deliberate-break proofs are consistent with the changed tests and wiring.

Additional review verification:

- Configured setup: locked `bun install --frozen-lockfile`, exit 0, no changes.
- `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`: exit 0, 66 corpus cases and 9 drift checks pass.
- `bun test ./.claude/hooks/tests/motion-probe-judgment.test.ts`: exit 0, 11 pass, 0 fail.
- F1 CLI reproduction and F2 live Chromium reproduction above both completed. Temporary HTML directories were cleaned up, browser closed.

Passing existing tests do not discharge F1/F2 because they miss those reachable inputs. F3 is an evidence gap in a named done-criterion. No failed configured check or base comparison was triggered. Merge checks were not run.

Criterion assessment: 1/3/4/5/7/8/9 have the recorded proofs above. 2 fails F1. 6 fails F2. 10 lacks the required real-page judgment proof (F3).

## Documentation and scope

Read the changed behavior's live contract pages: motion-vocabulary README, rendered-variant-review phase, variant-assembler finalize instructions, reference index, and the audit quickref. Documentation declares narrow static scope, mapped-widget probe limitations, record binding, and the refine exemption. These remain appropriate. No AREA.md is changed or deleted in the diff, so no changed-area path listing applies.

The report's importmap limitation is factually incorrect: the reviewed EXECUTABLE_SCRIPT_TYPES set excludes importmap, and the corpus explicitly checks importmap-skipped. Code follows the binding brief/design and README here. Plan D1's contradictory importmap phrase should not drive a change that reintroduces parsing of data blocks. This report correction does not independently block correctness or verification.

Active-set iteration and map hash/path binding are preserved. No selection implementation or video probing was added. Checksums have no changed existing hashes and add only the new replay test hash.

## Nits

None held separately from the three Fixes.

## Operator actions

None identified. No permission or credential was required for the review.

## Test-Change trailers

All trailers in `<target>..HEAD`, with target/base `01f44f41d15b7fbd22e5726208a6c3e16d6678c0` are listed below. Judged using akrogon `src/test-files.ts` path rules. Existing corpus/entry fixture migrations cite the binding removal of undeclared-reveal inference. Other changed expectations add the new probe/record contracts. The recordings, browser fixtures, and replay tests are new files. No unsupported deletion/change to a prior regression expectation was found. The extra trailers on nonmatched script/checksum paths do not weaken the source accounting. F1/F2/F3 remain independent defects in behavior/proof coverage.

- `88206dc7451b` Test-Change: .claude/hooks/tests/motion-probe-judgment.test.ts new file, no existing expectation changed
- `88206dc7451b` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/ new fixture dir: two recorded judgment sessions, fixture records, probe skill, driver
- `88206dc7451b` Test-Change: .claude/hooks/checksums.json regenerated for the new test .ts files
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts self-test cases extended for the optional probe field (probe-null-accepted, probe-path-accepted, probe-empty-string-rejected)
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs self-test cases added for the probe stage (probe-pass, probe-no-effect, probe-unmapped) plus motion_probe null assertion on the pass case
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/.gitignore new consumer-local Playwright fixture dir for the criterion-9 acceptance runner
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/bun.lock pins fixture-local @playwright/test 1.63.0
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts asserts criteria 4-6 states and writes .temp/motion-probe-playwright-states.json for the record comparison
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/package.json fixture-local devDependency @playwright/test 1.63.0
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts headless chromium, trace on, video off, workers 1, 360x800 viewport matching the probe
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js runs the spec, then the probe CLI per page, then asserts record states equal spec observations
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/serve.mjs stdlib server for the fixture pages used by the webServer config
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/accordion.html fixture page: display:none panel toggled by a button
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/disconnected.html fixture page: button with no handler over a hidden panel
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/drawer.html fixture page: panel inside display:none wrapper opened by a button
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/reveal.html fixture page: data-animate below the fold revealed by IntersectionObserver
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/probe-map-accordion.json map for accordion.html
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/probe-map-disconnected.json map for disconnected.html
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/probe-map-drawer.json map for drawer.html plus an unmapped item for the unknown contract
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/probe-map-reveal.json map for reveal.html
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe-no-effect/probe-map-variant-01.json self-test map for the control_no_effect case
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe-no-effect/variant-01-dead.html self-test page for control_no_effect
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe-pass/probe-map-variant-01.json self-test map for the mapped reveal pass case
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe-pass/variant-01-reveal.html self-test page for the mapped reveal pass case
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe-unmapped/probe-map-variant-01.json self-test map carrying an unmapped item
- `1b8350c55931` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe-unmapped/variant-01-plain.html self-test page for the unmapped case
- `4f4169a7f3ff` Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json source: operator Taken 1a/2a in motion-analysis fork; reason: migrated corpus to declared data-animate reveals, deleted hidden+transition inference cases, added script-classification cases
- `4f4169a7f3ff` Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts source: operator Taken 1a/2a in motion-analysis fork; reason: typed input errors checked as corpus findings, embedded fixture selectors migrated, --record CLI checks added
- `4f4169a7f3ff` Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/fixtures/cli/json-blocks-beside-reveal.html source: operator Taken 1a/2a in motion-analysis fork; reason: CLI-level fixture proving JSON and ld+json data blocks pass beside a working declared reveal
- `4f4169a7f3ff` Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/fixtures/cli/reveal-missing-driver.html source: operator Taken 1a/2a in motion-analysis fork; reason: fail fixture proving --record binds fail status and findings
- `4f4169a7f3ff` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/fail/src/styles/motion.css source: operator Taken 1a/2a in motion-analysis fork; reason: migrated fail fixture to declared data-animate hide without a working driver
- `4f4169a7f3ff` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/pass/src/index.astro source: operator Taken 1a/2a in motion-analysis fork; reason: JSON and ld+json data blocks beside declared reveal in entry-point fixture
- `4f4169a7f3ff` Test-Change: .claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/fail/src/styles/motion.css source: operator Taken 1a/2a in motion-analysis fork; reason: migrated fail fixture to declared data-animate hide without a working driver
- `4f4169a7f3ff` Test-Change: .claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/pass/src/index.astro source: operator Taken 1a/2a in motion-analysis fork; reason: JSON and ld+json data blocks beside declared reveal in entry-point fixture

## check.repair — 2026-10-08

Latest reviewed head: `88206dc7451b1c4beeaaa740ea8675ee6a5e53f4`. Both initial reviews read. A has no Fixes. B's F1/F2 repaired below. F3 remains open.

### Repairs

- F1 test commit `6e7ac5486`: added CLI attribute-after-style fixture and assertion. Before: verify-fixtures exit 1, `FAIL cli/reveal-attribute-after-style: expected exit 1, got 0`. Fix commit `830c4c6b2`: read the complete opening tag, respecting quoted attributes. After: same command exit 0, `PASS motion vocabulary fixtures (66 corpus, 9 drift)`.
- F2 test commit `6fd84dd89`: changed the probe map to the actual paragraph “Scroll-revealed content.” under the reveal ancestor, preserving all expected states. Before: consumer-local `bunx playwright test --project=chromium --grep 'reveal:'` exit 1, `expect(jsOff).toBe(false)` received true. Fix commit `30c8dca37` enables native `checkOpacity:true`. After: same command exit 0, one test passed. The first attempt used an anchored grep which selected no tests, then the corrected command above reproduced the defect.

### Handed to A

- F3: real-page judgment fixture/evidence and recordings require new live judgment runs, explicitly assigned to A by check-issue's required-live-runs rule. No operator-only action was identified. Current hand-written-record replay does not discharge criterion 10.

### Verification

Full post-repair verification completed as recorded below. Criterion 10 remains unresolved and is not claimed complete.

Post-repair configured checks `parity`, `contracts`, `test`, `test_changed`, and `selftest` all completed exit 0. Selftest: 2398 pass, 0 fail, 164 files, 105.51 seconds. `validators:verify-motion-vocabulary-fixtures` and `test:motion-coverage` also completed exit 0. Commands, statuses, and log paths: `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/repair-B-checks-cz313xhq/results.json`.

The repaired product reveal record is retained at `implementation/repair-B-reveal-probe.json`: required paragraph status visible, reduced_motion visible, js_off not_visible. The artifact hash matches the unchanged reveal page.

`bun run test:motion-probe`: exit 0, four Playwright tests pass, four blepsis records generated, all records match Playwright observations. Log: `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/repair-B-probe-1jmf__68/motion-probe.log`.

`bun run test:variant-review`: exit 0. Rendered runner 19 cases pass, summary 14 cases pass, refine freshness eight self-test cases pass, freshness boundary tests three pass. Log: `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/repair-B-variant-d7p5lzic/variant-review.log`.

Post-repair criterion proof map: 1–3 vocabulary/CLI/entry-point checks pass; 4–6 Playwright plus product records pass, now exercising the required paragraph under its hiding ancestor; 7 rendered probe-unmapped passes; 8 summary/refine/hash-binding checks pass; 9 product and Playwright states match on all four pages. For 10, the existing recording replay passes within hooks:selftest, but the required real-page judgment runs are still F3 and handed to A. No failed configured check, operator action, or base-run disposition occurred. Merge checks were not run.

All held B Fixes except F3 are repaired. No separate B Nit remains to record. Requested next phase: check.fix, slot A, for F3. Repair head: `30c8dca37`.

## check.review re-check — 2026-10-08

Repair base: `30c8dca3738b052c9652000dfa5bdd1d5b61a160` (B's repair head).
Reviewed head: `2c965f4eefaafe0516af54f6a81a47fdda8ddd2a`.
Scope: only A's two F3 repair commits; earlier F1/F2 fixes remain unchanged.
Verdict: **ready**.

### Findings disposition

- F1 resolved by B's earlier CLI-backed repair and unchanged in this diff.
- F2 resolved by B's earlier browser-backed repair and unchanged in this diff.
- F3 resolved. Real, full-length pages and committed page-bound maps replace hand-written inputs. The judging child reads the shipped rendered-variant-review instructions, runs the production probe CLI, checks the page hash, then records the expected verdict. I inspected both transcript tool calls and their results, not just the replay test's path-string assertions.

Acceptable recording: session `13f7fab9-e92e-4a45-9a74-2d1e3801a613`, captured `2026-10-08T07:46:19.667Z`; scrolled reviews and the native details drawer both record visible, including reduced-motion/JS-off states; verdict acceptable.

Unacceptable recording: session `1984c6aa-1138-456d-8425-8e6984d42f38`, captured `2026-10-08T07:48:19.138Z`; the required pricing table records control_no_effect and stays not_visible in all load blocks; verdict unacceptable.

Both use Sonnet 5.5/medium, capture command argv, and source revision `ae8944b732a9a9471b4db0469059eb835e3e1a2b`. Both transcripts show the shipped instruction Read, successful product CLI result `exit=0`, actual sha256sum/map/record read-back, and authored verdict. Independently recomputed committed page hashes match the map, record and metadata. This discharges criterion 10 at the required boundary. No new blocking defect was introduced by the repair.

### Verification

- Reran the changed replay test: `bun test ./.claude/hooks/tests/motion-probe-judgment.test.ts`, exit 0, 17 pass, 0 fail, 85 assertions.
- Inspected completed A live-run log `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/f3-record.log`: both sessions wrote the expected verdicts.
- Inspected completed A selftest log `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/f3-selftest.log`: 2404 pass, 0 fail, 164 files, 105.45 seconds. Parity/contracts/test_changed proofs recorded in the repair report remain green on this repair.
- Criteria 1–9 retain B's completed post-repair proof because their code is unchanged. No whole-browser-suite rerun or new live judgment was needed for this evidence review.
- Worktree clean. Merge checks remain for merge.

### Documentation and test changes

The judgment README and generated per-recording READMEs accurately describe the real-page capture flow and its provenance. The production review instructions are unchanged and were actually read in both recordings. No AREA.md is added, changed or removed.

A's Test-Change trailers cite F3 for deleting synthetic inputs, regenerating recordings, staging real pages/maps and extending replay provenance. These changes follow criterion 10 and retain prior verdict/tier/metadata checks. New fixtures need no prior-expectation source. No unsupported regression-test deletion was found. The path/command assertions use fixed references, not prose wording.

No separate Nit is held by B, so there is no reusable Nit to add to learnings. No operator actions remain. Requested next phase: merge.

Repair trailers:
- `2c965f4eefaa` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts stages real pages+maps and copies back child-generated probe records per B finding F3
- `2c965f4eefaa` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/skill/proof-motion-judge/SKILL.md rewritten to run the product probe and judge per shipped P1 bullets per B finding F3
- `2c965f4eefaa` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/records/ deleted hand-written judgment inputs per B finding F3: synthetic inputs do not discharge criterion 10
- `2c965f4eefaa` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/recordings/ re-recorded both judgments on real pages with generated probe records per B finding F3
- `2c965f4eefaa` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/README.md rewritten for the real-page capture flow and map-hash regen rule
- `2c965f4eefaa` Test-Change: .claude/hooks/checksums.json regenerated for the changed replay test
- `ae8944b732a9` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/pages/acceptable.html new real-page fixture: reachable hero, scrolled reviews, native details drawer
- `ae8944b732a9` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/pages/unacceptable.html new real-page fixture: hero plus never-reachable pricing table
- `ae8944b732a9` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/maps/acceptable-map.json new probe map binding the acceptable page bytes
- `ae8944b732a9` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/maps/unacceptable-map.json new probe map binding the unacceptable page bytes
- `ae8944b732a9` Test-Change: .claude/hooks/tests/motion-probe-judgment.test.ts added page-probe-verdict provenance assertions per B finding F3; no existing expectation changed

## merge — 2026-10-08

Attempt: `d8d65040-8b54-4a76-b172-e613a71765d1`, solo.
Prior reviewed head: `2c965f4eefaafe0516af54f6a81a47fdda8ddd2a`.
Rebase target / refreshed AKROGON_BASE: `9d839dc0bb0b022437788e26c9576845851eb1f7`.
Resolved head: `ba1620a94990a59bf8de23ab1f381e5cac73db67`.

Resolved package.json command-list conflict by retaining main’s CSP test and adding test:motion-probe. Resolved checksums conflicts by retaining main’s current entries and setting only the motion replay test hash from the leaf. No source or test expectation was changed during conflict resolution.

Range diff:
```text
 1:  4f4169a7f =  1:  a1de70e1f fix(motion-coverage): classify scripts per HTML spec, scope to declared reveals
 2:  01f352d09 =  2:  7f1a43c56 docs(motion-coverage): state declared-reveal static scope, --record line
 3:  1b8350c55 !  3:  a29970983 feat(rendered-variant-review): rendered motion probe stage + consumer Playwright acceptance (U2)
    @@ package.json
          "test:mockup-prefix": "node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test",
          "test:script-execution-gate": "node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test",
          "test:variant-parity": "bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test",
    --    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:variant-review test:verify-spec-contracts test:invariant-adherence",
    -+    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:variant-review test:verify-spec-contracts test:invariant-adherence",
    +-    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:variant-review test:verify-spec-contracts test:invariant-adherence test:csp-spine",
    ++    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:variant-review test:verify-spec-contracts test:invariant-adherence test:csp-spine",
          "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core",
          "framework:verify:fast": "bun run --sequential --no-exit-on-error hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index",
          "generate:deps": "bun .claude/workflow/scripts/generate-skill-deps.ts",
 4:  88206dc74 !  4:  c31963ba6 test(motion-probe-judgment): recorded judgment runs + replay test (U3, criterion 10)
    @@ Commit message
     
      ## .claude/hooks/checksums.json ##
     @@
    - {
    --  "_generated": "2026-10-08T03:02:46.708Z",
    -+  "_generated": "2026-10-08T06:11:06.622Z",
    -   "_version": "1.0.0",
    -   "files": {
    -+    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f",
    -     "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
    -     "infrastructure/browser-default-chain.ts": "88e32639479fc7c1b9b444aabe6af34e17d4ae299c628e5498a9b0ea28e9d968",
    -     "infrastructure/browser-policy.ts": "d472cbfe20c5a6c5afe96d3ffd95847eeb59e093108822d4c6c3ce94e6410b2f",
    -@@
    -     "infrastructure/gates.ts": "a785dde5c1924fc60e8df4adac0ae2bfb809800f0623b183610130eb09ff5fb7",
    -     "infrastructure/git-config.ts": "44f325a1cf271e85462411730ba809f2a41c4c4105ad48b1c5072460f93aab80",
    -     "infrastructure/git-ops.ts": "509104e13f87d67d844df2031b72bc34904a4db6c28367124c94a5b4bbeac107",
    -+    "infrastructure/handoff-resolver.ts": "9105a1a02acc7704cf6926d01524b4d844d20ddc14c0fb2d08577035aac8fa7a",
    -     "infrastructure/handoff-route.ts": "f4dfb74d383affe8da2cca1cb56833d2428ec3b75bb490726fc2f738f0b13287",
    -     "infrastructure/handoff.ts": "9ffe415ea54a099d509d9d7b78049ffdb38c890d0976d403c66a6a6aeb4e1b0b",
    -     "infrastructure/hash-canonical.ts": "129ab297c4bd4771f01aca4be3cc5f2bc97b953464703ca380162e43b204be91",
    -     "infrastructure/hook-logger.ts": "dc5aa8de5cff39052a2959fb0cc8bba38513051c56269a02eb4614777b295629",
    -+    "infrastructure/hook-state-checkpoint.ts": "713176a09997248c0811c1f666aaf3dbce26ef168d84ba342f064f1d44e32dac",
    -     "infrastructure/hook-state-core.ts": "70b82c823355fc461aa935924c10529bf9ff7e14d6579cc85a0985cda0608847",
    -     "infrastructure/hook-state-gates.ts": "b9686ba7e8060fe2d1bb38e49d49d35d571ff8726e5c540c2f947e03374d3dde",
    -     "infrastructure/hook-state-tracking.ts": "2d81fefe34337ce7b4aaf847b3c4012a6b97d1ddbdf33eb9e4e1dfcd3acf6041",
    -     "infrastructure/hook-state.ts": "4fa02b884100d76fb1bdd6b1ae7fb00f9a253296776d96c4acac0614fb445625",
    -     "infrastructure/interception-capability-registry.ts": "b1f5dce280d5d883aecd5b939840afd3dbbff5bf70098e0b43d69aa6b47135c6",
    -+    "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
    -     "infrastructure/operator-invariants.ts": "31ae85416f51ef9e5e3605c169e9bba440e9986347ab78206abc962c6f931508",
    -     "infrastructure/override-validator.ts": "c710c81bab9e49784a3d04f975f822c10b1af084edc1e0049c1bdf44a6909e9b",
    -     "infrastructure/pack-manifest-shared.ts": "b0dcf1e3f795b71cec4d700702565664e2186648b46edf4bb93c1fb3b29692d3",
    -@@
    -     "infrastructure/secret-field-registry.ts": "e8524c842804efbdc8bf88470ea14f2189a2dcafdfe0c7d8fb81074535d9800b",
    -     "infrastructure/session-lease.ts": "617486cf6d766aac19e8fd05262f51c1caf952b1cda40ed2a5c5a63de7b73633",
    -     "infrastructure/shared-promotion.ts": "871c910425c502fc09973d3eedd4da008bd5346d72f1fb9028cd16ce3505aac1",
    -+    "infrastructure/skill-registry.ts": "69be0f7b747adbddf25c9ef4578bee8b16a3fa5b8720efac78087308e3e969ef",
    -     "infrastructure/step-commit.ts": "88b0302fd01f7e9c45da2d68a474e4ccc5b5f9fcc0b9b97889b551f7f5b24e5e",
    -     "infrastructure/subroutine-registry.ts": "cda87123cd6669d66bd7c3d7d83584eb33cb1a1b4b0b1bf50939146d3f0daa24",
    -     "infrastructure/validation-profile.ts": "8691dba646bdeb3359e033a0af2bacf6f9eb98d184762307d8cf2ae8b329c5ff",
    -     "infrastructure/verify-deliverables.ts": "961ec15609de43732d4f3e3c815bb4e506c9af0b9060d007e68c545a61647420",
    -     "infrastructure/walk-receipt.ts": "c8ed4d294652844076e8a743f1ed8212251644f4037b3ec6538cb4d2c8fc2863",
    --    "infrastructure/handoff-resolver.ts": "9105a1a02acc7704cf6926d01524b4d844d20ddc14c0fb2d08577035aac8fa7a",
    --    "infrastructure/hook-state-checkpoint.ts": "713176a09997248c0811c1f666aaf3dbce26ef168d84ba342f064f1d44e32dac",
    --    "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
    --    "infrastructure/skill-registry.ts": "69be0f7b747adbddf25c9ef4578bee8b16a3fa5b8720efac78087308e3e969ef",
    -     "posttool/dispatch-costs.ts": "e34b8d27193f3d0329be726afc6c0572cbf2ebd4cb4bc3605bdfb76028609595",
    -     "posttool/posttool-core.ts": "e5aa47bdf10513da61b9fe9b32410772cb28e812eacf4915311bbb516fb90c15",
    -     "posttool/posttool-failure-skill.ts": "d65bd79e167c46128d6918fd85841cfe2a16c330a4c0593db23bce5da0306c22",
    -     "posttool/posttool-read.ts": "19b9f9368647271d308514f93a364a5456312f2ec8d15155242a8d71899ea9fe",
    -     "posttool/posttool-skill.ts": "45b3f8cf785dd188ccacf78df3c09a6ecefc2836fbda8450edb23f3dcbc9f653",
    -     "posttool/posttool-taskstop-skill.ts": "f83ef31dd12fc165d10309497e98a43997952405ac3021db0a20b941d2c71b6d",
    --    "posttool/subagentstop-skill.ts": "42f8f605c58b1764ddcb6077ebfc8dea50e570721ce77c68570a557a4651889e",
    -     "posttool/skill-completion.ts": "0e4fca8d397e01f37a5d4b2ecb625e0fdb805618284dfafc66aca0abafe780b0",
    -+    "posttool/subagentstop-skill.ts": "42f8f605c58b1764ddcb6077ebfc8dea50e570721ce77c68570a557a4651889e",
    -     "pretool/declared-output-window.ts": "eaae0392685066f50b5fcf2ba160370c2fdb4a9202edd1dd3210f60308c6b030",
    -+    "pretool/pretool-bash-lease.ts": "487b3898e84b8075df9882a329ffa1f337a5efcfd205d4ada7c2e4f95d47d9d6",
    -     "pretool/pretool-grep.ts": "5c035919cc1133bdca8eec4c93e1b42f30ccff8f66efb50b0fb87b67633380c9",
    -     "pretool/pretool-read.ts": "8fadae7d846492f6546bd680cfae3dc5d53f957119f4ae76c299752cc64cd1d3",
    -     "pretool/pretool-skill.ts": "caa70bda2915b9273f4a79fdc598da74d4a3a234e918688bcbabf3e004128edf",
    --    "pretool/pretool-bash-lease.ts": "487b3898e84b8075df9882a329ffa1f337a5efcfd205d4ada7c2e4f95d47d9d6",
    -     "tests/_concurrent-writer-helper.ts": "7f436912eeb487c0eb6b7cccbf0688d0ecc20a27845c5c816412640dede93037",
    -     "tests/_locked-mutation-helper.ts": "0bf2d0adf6f4704e9d40b658396be69a19b0ea4a7f5abaa02f39dc3b045c2bab",
    -     "tests/activate-before-scaffold.test.ts": "5e4c953843324232b578c4e7f70388e2fe899abe3fc68c9fc996a6f933dab88b",
    -@@
    -     "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
    -     "tests/audit-routes.test.ts": "06f6e8acc2ffcfb0924e8698052b3a428f888579a669c0310492df65ec62669b",
    -     "tests/batch-assignment-staging.test.ts": "0576c82e39998d4cd688d5538ff8df992d6d7b16951e14b4bae3fb8606a19905",
    -+    "tests/batch-lane-fixtures.test.ts": "e399216b032c72afc95294d773afe959b0df904a5cd04ccfbff886bc41cedbae",
    -+    "tests/batch-scripts.test.ts": "8ad40cea22744169010cfec72ba659d96783d19156572590fb467d39fb04f448",
    -+    "tests/batch-size-fit.test.ts": "9367286361e0897a21afc299d0f477ec65dd2a62eb5b6275878a58d5ec118c71",
    -     "tests/blueprint-call-refs.test.ts": "6da3a786b9ab9ed7f36099bc54d6e0367ff32afdf7591976792ed6ba98f3e423",
    -     "tests/blueprint-checkpoint-cadence.test.ts": "ea93c798a5717248311f66dc95b4e3f75042311b86174e0cc9d1ad123afe94c2",
    -     "tests/blueprint-pack-refs.test.ts": "aba521eb789c4a375b8c2b2c9470fbf66ea2271374648217028d810053bed435",
    -@@
    -     "tests/context-page-cli.test.ts": "f34fb500e9656e09a6cebcbe9a59d0a0b57168f6b3ebd8f35597ccf662cd94d0",
    -     "tests/context-pages.test.ts": "2dcbb5769484cd7890819af27b1a075b088f1d2a6b928530870ab0347ecea32e",
    -     "tests/context-paging-walk.test.ts": "22324ad8ea325fca9d340522c171fcdebf94abdd330264b516bfa3eb057b371e",
    -+    "tests/context7-connector.test.ts": "fe3bd4cf36d64ee5c82867211999a2c6016ad830562b07c3ae28dec267dd1078",
    -+    "tests/contracts-verify.test.ts": "9f78a89cc4c3c31a1de5efdd493af98ce8f624cd627a6496ac553d65a45ae5ce",
    -     "tests/declared-output-window.test.ts": "5390b5acbc264a631165d1f4086b9bcd8f59d4444d44d3060ed526d938d8def9",
    -     "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    -     "tests/deliverable-verification.test.ts": "2f9d0b70ff2019a184d5811d9133bbe16c0801ae75a67f53bc44e66b3bae635e",
    -     "tests/direct-variant-route.test.ts": "44f888bdc7243e224e01fbaf8594d346538ca023e56ae54bd0e1e39b230f431f",
    -+    "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    -+    "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    -     "tests/effort-evidence-reconcile.test.ts": "d21aac0142559cb0765116a3e6571ae890c602f965146666d8d91d94ab95c6ea",
    -     "tests/effort-evidence.test.ts": "12a8bf65e17f05c403f9a4078c5b8c40dcb4124a24a220dddb2c1bb70f683d50",
    -     "tests/effort-failures.test.ts": "146a20b26ce119da4baa32fc7645651fa44106ce6bcfdd71c6b49fd5c7c1cff0",
    -@@
    -     "tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts": "2f7fce6dfd3f73f4a08bbcd9f2fc6e4f9f22d49b6efd91a0613453c7bfe0c623",
    -     "tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts": "455dcbeda5644a53d9ecca361c9178d6e954c200dba24112cfa8b1f27683b54d",
    -     "tests/fixtures/context-acceptance/scratch-hook.ts": "9a0e63292d7195b10a68f5f8b1346b72618bd0e353382662f424cbe409b81465",
    --    "tests/fixtures/size-fit/size-fit-copy.ts": "7c2b02667d5ea7699b4b0e9c85ac8ab2f09837568333778cb429cb3aed70ca3e",
    --    "tests/fixtures/spec-root-probe.ts": "0192b4b44c7bc55c2182942e5d22fe4a7bd4e22e5d2d39405d109551793d3c16",
    -     "tests/fixtures/internal-gate-function/recordings/fidelity/project/src/utils/inner-content-styles.ts": "c8c1e07f94357c89eedf636a7e6482f3efdeeadbf58bf6af2a3bc52844fcb08d",
    -     "tests/fixtures/internal-gate-function/recordings/fidelity/project/src/utils/markdown.ts": "60a503e109ed3dcf9757c024841d4f86b99f43339ef28058ff67b3e1d1974e4b",
    -+    "tests/fixtures/size-fit/size-fit-copy.ts": "7c2b02667d5ea7699b4b0e9c85ac8ab2f09837568333778cb429cb3aed70ca3e",
    -+    "tests/fixtures/spec-root-probe.ts": "0192b4b44c7bc55c2182942e5d22fe4a7bd4e22e5d2d39405d109551793d3c16",
    -     "tests/fork-scratch.test.ts": "710d2daa0f29b571fe358a8dd38f8c5b633bb49442bac1a68f6440cbf6e9af45",
    -     "tests/frontmatter-fence-closure.test.ts": "7d3b23d49fdce79a98bbb3a86b5dfa1d303de899c7592fc453994a269130bedc",
    -+    "tests/gate-repairs-adapter.test.ts": "f9d64b687eb445fcbe5039f44667137f3b5b874d30e1fcb11af4cee362722b37",
    -+    "tests/gate-route-binding-live-list.test.ts": "c66e1a326c6de2c21ce89bd542b86e91d3e58ea0dbb3e313fb666417b514981f",
    -+    "tests/gate-route-binding-replay.test.ts": "dbdb17eb4e73073fdb4827742a115e8f752944f601a0a386464869337b1407b8",
    -+    "tests/gate-route-binding.test.ts": "36a0b3ce6d7364e1bb934b6623d9dbdd990e7f276160c59e25b0f98e75b5068c",
    -     "tests/gates.test.ts": "08bfc07cd7cf5f5cb8fc84d516f7cb789e2808eb0926bd0b3cf50ae60eecf1f5",
    -     "tests/git-ops.test.ts": "e70461384e8b889ccb10901e658547ad0e026626a3a109829ae34b5d9e34f650",
    -     "tests/handoff-fit.test.ts": "02ae010402d3944adfe0dc84ab5e2b90e4b7898966b6ce0034cf083eb6b30a9f",
    -+    "tests/handoff-resolver.test.ts": "2c071204c09d771c6092888267d8456d17b4b28e2905caf751f0a0f4933bf690",
    -     "tests/handoff-route.test.ts": "95a5d1c473f3953168af217c3b80f5b5ef750c1485afb138d7ac59a04530ca2b",
    -     "tests/handoff.test.ts": "ca6c2cd65326f687c9b0c9be45293f0249c8a7bed393291dcfc3c376921b6726",
    -     "tests/harness/index.ts": "fc6281ddc75e7304516e52e3a27f8a10c356415779e08698d68e2ce4da935edc",
    -@@
    -     "tests/harness/temp-project-root.ts": "69b130843a1df74a796fb9c0eeb171c94b6eb4901616a78b5159ab52b1473405",
    -     "tests/hash-canonical.test.ts": "7fe10dab6114d0438f9ea5ef67e885fba09fbb73ea463488906a839585eea743",
    -     "tests/hook-runtime-overhead.test.ts": "a4261a6a9ed45723594fa94f55857f177862b0b215289f62d88ea009f94b3509",
    -+    "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    -     "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
    -     "tests/hooks-selftest-hermeticity.test.ts": "61a06c933570cb5ace27a98178363dbe5340b4cfe9e4a87a551743bd3fbb9889",
    -     "tests/hooks-verify-chain.test.ts": "1dcc8d2a3a7f30380546263e693899691ee4c355dd956dc2f9c06e96f446dce3",
    -     "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    -+    "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    -+    "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    -+    "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    -+    "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    -     "tests/manifest-enforcement.test.ts": "a92cfe570fb938de14f2c7726353103e3197e0b90c8684480a1fd5f3722c9f7f",
    -     "tests/manual-gate-entry.test.ts": "06b5268728ade1e962bb3804622792538c8b0e05d13a0d977a8c5c02dc1c07d9",
    -     "tests/media-manifest-relocation.test.ts": "d8078d90a0a2380da2a9309f8ddcd25ba861e0c4af3a434b1f02fef428e4f1a3",
    -@@
    -     "tests/paths.test.ts": "b9dc5cd0a9246b53a5e62285d85046dced0a60394bad49d49f5d2fba91de50e3",
    -     "tests/pending-log-read.test.ts": "eaf0e7a8a3759917814efefc4a3e6986ceb288a6c6e20dbcdd0122b64d580b70",
    -     "tests/phase-actor.test.ts": "b41cd753cf0c2b103b83e2ad8ff4f5f5cf375122f044d5b889f755cb1f2080fc",
    -+    "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    -     "tests/phase-decomposition-rules.test.ts": "c35ec268cc6c1b7c7b3498f48657884c563261001521349ee68589829d6beb66",
    -     "tests/phase-precondition.test.ts": "fbc67a127770d7372c2cc8d3109d00ff22f39d826f4a9381294e27641a48349d",
    -     "tests/posttool-progression.test.ts": "071abc77f1ccb8fd75b57e24dd18df89171999fc87d74f77731e819d35ee567c",
    -+    "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    -     "tests/posttool-skill.test.ts": "49022b2d336a973563a435e37ea0611d74793e1e98298b39b474d3d9e0b078c2",
    -     "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    -     "tests/pretool-skill.test.ts": "c298067d419b0f14821b3931707be2af1c703c1104a01de608cd68df9273a1d0",
    -@@
    -     "tests/scan-section-shape-alignment.test.ts": "5705eef11e32cb08a8e517ecf7582bff4e4f1ba5cafb49ae6a5be4c877a6ee3b",
    -     "tests/scan-skill-shape.test.ts": "84655cab3f2a3fb50ba2e6476f71e1c30f8283906c156d4184e346a8210c90b7",
    -     "tests/secret-field-registry.test.ts": "4f91c9ace8668a194e4269969d9c760dc25e62cb5da48d2a2c890a29492ebf0f",
    -+    "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    -+    "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    -     "tests/session-lease-held.test.ts": "d6c0a22b208810928636a3a4528f9acd2546e4d12aaedd5af83f9ff824c1ee92",
    -+    "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    -     "tests/shared-promotion.test.ts": "a515ad83334927f46cc80c63056d304e94c3d2c5e3e42cd04647dc61a0cccf5b",
    -     "tests/site-state.test.ts": "f0ebf69d2429235fef1bdfd660c213ca04fa757a0ffecd4d14a1b6dbcccca4b4",
    -     "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
    -     "tests/skill-invocation-guard.test.ts": "7f8cab8910ce97c8ed0bdf27a452994c106ca7ce7c2fc56ff09743b5daf562d1",
    -+    "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    -     "tests/slot-dispatch.test.ts": "bd153f4bc03f561f3b6928568877cd8673a654936fb635a11390a7c47a9b712a",
    -     "tests/slot-render-fit.test.ts": "b8844279bb7e04825564ff940330a88a7eb274abd4eecf54408e98d73a8cf21e",
    -     "tests/slot-render.test.ts": "46f2aeefec5c0365b4a94450de2600bd28c4d4f723399cabe70c980f7cae8f0b",
    -@@
    -     "tests/validate-handoff-fixtures.test.ts": "f8a2620527a84ceb75e208fe173c7329aba3e9096d098e6a9684ab78d3e43059",
    -     "tests/validate-handoff-schema-at-most-one.test.ts": "8869b898f46848b8bd8c25f43d74f2c01d955489ff816f15b689b907663ac4d6",
    -     "tests/validate-handoff-schema-landing.test.ts": "f07274dbea17f7a8c3481b9ba812d1d53801b9e7de94905e42d6736a195a248f",
    -+    "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    -+    "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    -     "tests/validate-orchestrator-work.test.ts": "9d6daa990520b03c7622757017fc6d8682ad30cc8af15ce7ff1ec51b2c1cb2fd",
    -     "tests/validate-paragraph-rhythm.test.ts": "32fdfb14654e7734c524878d4ce276c7f5a3dbbc050ff08615dc5a1faf1f401e",
    -     "tests/validate-parallel-execution.test.ts": "e044d865b226ca354cd7804d8396a322ed56c39303967e1a888cf5d9363a5e06",
    -     "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    -+    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
    -     "tests/validate-spec-path.test.ts": "7f0ecfa8687adbfadc237ed8eb112e6631ba683baeeaa4e4180c41796c3f21a0",
    -     "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
    -+    "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    -+    "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
    -     "tests/verify-aliases.test.ts": "93e67847223c41fb8b3db4452810fd9b8ce8d1337a68569ccd277722d3fc0a57",
    -     "tests/walk-receipt.test.ts": "26b80f067eb1d8ba8513cd3a193e20a98b780c7e91b780f3739d3163190ee3af",
    -     "tests/workflow-forbidden-phrases.test.ts": "83f7524c9463240b5a060f435e141c2725e4b73afa5725abb6981a4c2cdf2ee8",
    -     "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
    --    "tests/batch-lane-fixtures.test.ts": "e399216b032c72afc95294d773afe959b0df904a5cd04ccfbff886bc41cedbae",
    --    "tests/batch-scripts.test.ts": "8ad40cea22744169010cfec72ba659d96783d19156572590fb467d39fb04f448",
    --    "tests/batch-size-fit.test.ts": "9367286361e0897a21afc299d0f477ec65dd2a62eb5b6275878a58d5ec118c71",
    --    "tests/context7-connector.test.ts": "fe3bd4cf36d64ee5c82867211999a2c6016ad830562b07c3ae28dec267dd1078",
    --    "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    --    "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    --    "tests/gate-repairs-adapter.test.ts": "f9d64b687eb445fcbe5039f44667137f3b5b874d30e1fcb11af4cee362722b37",
    --    "tests/handoff-resolver.test.ts": "2c071204c09d771c6092888267d8456d17b4b28e2905caf751f0a0f4933bf690",
    --    "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    --    "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    --    "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    --    "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    --    "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    --    "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    --    "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    --    "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    --    "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    --    "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    --    "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    --    "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    --    "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    --    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
    --    "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    --    "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
    --    "tests/contracts-verify.test.ts": "9f78a89cc4c3c31a1de5efdd493af98ce8f624cd627a6496ac553d65a45ae5ce",
    --    "tests/gate-route-binding.test.ts": "36a0b3ce6d7364e1bb934b6623d9dbdd990e7f276160c59e25b0f98e75b5068c",
    --    "tests/gate-route-binding-live-list.test.ts": "c66e1a326c6de2c21ce89bd542b86e91d3e58ea0dbb3e313fb666417b514981f",
    --    "tests/gate-route-binding-replay.test.ts": "dbdb17eb4e73073fdb4827742a115e8f752944f601a0a386464869337b1407b8",
    -+    "tests/motion-probe-judgment.test.ts": "9607bf139b9541a0098167523052646553461e1737f882dc62bdbc21904584ed",
    -     "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
    -     "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
    -     "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
    -@@
    -     "validation/validate-fork-scratch.ts": "2095bf24c8def05e2218a29e28f0098788b9c835e0c2eca324a42b5d6563c54c",
    -     "validation/validate-handoff-fixtures.ts": "dc9c4170b61742dd36f4fb5255e94dadeae65b677d4e0835bf698fd24958e980",
    -     "validation/validate-handoff-schema.ts": "43a9ec30fa5a4192dd8522b7d31ec539649f8c63afe09b6800683824a0ed1a9c",
    -+    "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
    -     "validation/validate-log-size.ts": "b15cb211885b407907b40d61c4cbef63e090e13527f31aaf28b63d0a4b4d4b54",
    -     "validation/validate-orchestrator-work.ts": "e609db0ede024a4259a04804e149140da52f07e7ec21ea981f90280d9930be37",
    -     "validation/validate-paragraph-rhythm.ts": "8fcfd5bb17fe39d13a4b67c52922bce641d6ed8c815e435b284db72bf59995c7",
    -     "validation/validate-parallel-execution.ts": "5a9f9eda78b4272879afa1c9f6cb53e75ce670a45c8c0cdc7f459d0d3609603a",
    -     "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
    -+    "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    -     "validation/validate-producer-consumer-bindings.ts": "d36a17d8a15b56ca2ea40cd24d6b63c1e53eea4987a53f5e4733e0d92fc366b4",
    -     "validation/validate-progression-tuple.ts": "e7e6f0efdb2dbea48efbfe9a2522637a38f549c078a60d452a37eccec51e12af",
    -     "validation/validate-section-contract.ts": "f9b7aad8be23b40b75e11e76d6178c9cbc8ce048c1b1608861773e6c052141d5",
    -+    "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    -     "validation/validate-skill-deps.ts": "7272a6d5705495ddd1a014cc5d89932f3cfd029d393e1ff43121656b52306422",
    -     "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
    -     "validation/validate-state-transition.ts": "71e32a327c50c777e9e7e5b02233754525cc495366ca23d080eea0d781c20234",
    -     "validation/validate-tool-budget.ts": "3dad691d0629520c11b5244cc7cbd4c32860609b359e03b275efd2a0e018bdb5",
    -     "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
    --    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
    --    "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
    --    "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    --    "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    +     "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
    +     "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    +     "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
     -    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f"
    -+    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185"
    ++    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f",
    ++    "tests/motion-probe-judgment.test.ts": "9607bf139b9541a0098167523052646553461e1737f882dc62bdbc21904584ed"
        }
    - }
    +-}
      \ No newline at end of file
    ++}
     
      ## .claude/hooks/tests/fixtures/motion-probe-judgment/README.md (new) ##
     @@
 5:  6e7ac5486 =  5:  45390b19c test(motion-coverage): reproduce reveal attribute order failure
 6:  830c4c6b2 =  6:  0a51360e5 fix(motion-coverage): inspect all reveal tag attributes
 7:  6fd84dd89 =  7:  b5474eb91 test(motion-probe): reproduce hidden ancestor opacity
 8:  30c8dca37 =  8:  ca4eed9a9 fix(motion-probe): account for ancestor opacity
 9:  ae8944b73 =  9:  8d1155113 test(motion-probe-judgment): real pages, maps, provenance replay assertions (F3)
10:  2c965f4ee ! 10:  ba1620a94 fix(motion-probe-judgment): judge product probe records on real pages (F3)
    @@ Commit message
     
      ## .claude/hooks/checksums.json ##
     @@
    - {
    --  "_generated": "2026-10-08T06:11:06.622Z",
    -+  "_generated": "2026-10-08T07:52:58.251Z",
    -   "_version": "1.0.0",
    -   "files": {
    +     "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    +     "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
          "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f",
    -@@
    -     "tests/walk-receipt.test.ts": "26b80f067eb1d8ba8513cd3a193e20a98b780c7e91b780f3739d3163190ee3af",
    -     "tests/workflow-forbidden-phrases.test.ts": "83f7524c9463240b5a060f435e141c2725e4b73afa5725abb6981a4c2cdf2ee8",
    -     "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
    --    "tests/motion-probe-judgment.test.ts": "9607bf139b9541a0098167523052646553461e1737f882dc62bdbc21904584ed",
    -+    "tests/motion-probe-judgment.test.ts": "5dfca107e536ce28e2650541ca32ac83857f98734c1e855f6c951be3c4932cf1",
    -     "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
    -     "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
    -     "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
    +-    "tests/motion-probe-judgment.test.ts": "9607bf139b9541a0098167523052646553461e1737f882dc62bdbc21904584ed"
    ++    "tests/motion-probe-judgment.test.ts": "5dfca107e536ce28e2650541ca32ac83857f98734c1e855f6c951be3c4932cf1"
    +   }
    + }
     
      ## .claude/hooks/tests/fixtures/motion-probe-judgment/README.md ##
     @@
```

### F4: Bun audit suite discovers the new Playwright spec

Real source: configured merge check `bun run framework:verify` runs `test:audit-design-impeccable`, whose Bun test command scans the entire `.claude/skills/test-audit-design-impeccable/test` directory. The new `test/motion-probe/motion-probe.spec.ts` is inside that discovery tree.

Consequence today: Bun loads Playwright's spec directly rather than through the Playwright runner. It throws `Playwright Test did not expect test.describe.configure() to be called here.` at spec line 64. The framework merge gate fails despite the consumer-local Playwright acceptance command passing. This is an integration defect from the leaf, not a base-only failure.

Required repair: keep the Playwright spec outside Bun's discovery tree, or use the repository's existing precise test-boundary pattern so each runner owns its own tests. Preserve both the Bun audit assertions and the consumer-local Playwright acceptance.

Failing trace in `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-merge-u9uyk_tk/verify.log` lines 6177–6206:
```text
.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts:
error: Playwright Test did not expect test.describe.configure() to be called here.
at .../motion-probe.spec.ts:64:15
2 pass
1 fail
1 error
Ran 3 tests across 2 files. [141.00ms]
test:audit-design-impeccable | Exited with code 1
```

Tested head: `ba1620a94990a59bf8de23ab1f381e5cac73db67`; rebase target: `9d839dc0bb0b022437788e26c9576845851eb1f7`. All five configured checks passed beforehand, including 2513 hook tests, two todo, zero failures. The complete framework merge command is still collecting its remaining results. No push has occurred.

### Merge check outcome

All five configured checks completed exit 0. The configured `verify` merge check completed exit 1. Exact commands, statuses and logs are retained in `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-merge-u9uyk_tk/results.json`.

The complete framework run identifies `test:audit-design-impeccable` as the failing child suite (F4). The rendered-review suite's 19 cases, summary checks, refine-freshness checks, and CSP suite completed successfully afterward. Final terminal output:
```text
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

No merge `--check`, push, issue completion, or broadcast was attempted because the required merge gate is red. Route F4 to A in check.fix under attempt `d8d65040-8b54-4a76-b172-e613a71765d1`. The rebase/range-diff and tested head above remain the merge evidence.

The first check.fix call was refused because the full check generated an untracked Python __pycache__ directory. Removed that test-generated cache (the worktree was clean before the run) and retried the same attempt.

## check.review re-check F4 — 2026-10-08

Repair base / prior reviewed head recorded at merge: `ba1620a94990a59bf8de23ab1f381e5cac73db67`.
Reviewed head: `e5cc7f134d6a7587b05fb6fa970c6ac10ec2d2b4`.
Scope: only A's seven-line runner-boundary repair.
Verdict: **ready**.

F4 resolved: the spec registers its Playwright suite only outside Bun, following the existing `dev-build-astro/test/emdash-kit/e2e.spec.ts` boundary pattern. Bun still discovers the file but does not invoke Playwright registration. All acceptance test bodies and expectations remain unchanged, and the real Playwright run executes all four tests. F1–F3 repairs are untouched. No new blocking defect was introduced.

Verification:

- Locked configured setup completed exit 0, no dependency changes.
- Reran the previously failing boundary: `bun test ./.claude/skills/test-audit-design-impeccable/test/`, exit 0, two aggregation tests pass, zero failures, four assertions. The Playwright spec is discovered without registration errors.
- A reports the full `bun run test:audit-design-impeccable` command exit 0, with red-before/pass-after evidence in implementation/report.md.
- Inspected `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/f4-motion-probe.log`: all four Playwright tests pass, all four blepsis page records generated, product records match Playwright observations. This confirms the guard does not disable the required acceptance path.
- Inspected `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/f4-selftest.log`: 2513 pass, two todo, zero failures, 176 files, completed result. Parity and contracts pass per A's repair report.
- Previous criterion evidence remains valid for untouched code. The full framework merge check belongs to the next merge pass and was not rerun here.

No documented behavior changed. No AREA.md changed. No separate B Nit or operator action remains. Worktree clean. Requested next phase: merge.

Test-Change trailer in the repair range: source is the real failed merge command documented in F4, and the guard changes runner registration without weakening any assertion.

- `e5cc7f134d6a` Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts added underBun runner guard per merge finding F4; no existing expectation changed

## Merge attempt d0ccc979-3c78-425b-aa63-7ec7b7a4ca67 — 2026-10-08

Rebase target: `1d0f1c422d82de316c2ecaaf64b7ed20d33ce416`. Prior reviewed head: `e5cc7f134d6a7587b05fb6fa970c6ac10ec2d2b4`. Resolved/tested head: `2088e87ebdf779a721bc68e3a065d18d55da30bd`.

Resolved import conflict by retaining both disallowed-assets and motion-probe imports. Retained main scheduling in package.json and added test:motion-probe to its sequential rest suite. Retained main checksum entries and updated only this leaf judgment-test hash from the respective commits. No expectations changed. Refreshed AKROGON_BASE from config after rebase.

```text
 1:  a1de70e1f =  1:  a2187d6f7 fix(motion-coverage): classify scripts per HTML spec, scope to declared reveals
 2:  7f1a43c56 =  2:  f54120b6f docs(motion-coverage): state declared-reveal static scope, --record line
 3:  a29970983 !  3:  500fb9811 feat(rendered-variant-review): rendered motion probe stage + consumer Playwright acceptance (U2)
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs
     +  copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
      } from 'node:fs';
      import { tmpdir } from 'node:os';
    - import { basename, dirname, extname, join, resolve } from 'node:path';
    + import { basename, dirname, join, resolve } from 'node:path';
     @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: import {
    -   openPage, probeTransform, setViewport, VIEWPORTS,
      } from '../../../_shared/libraries/page-measure.mjs';
      import { EXPR_CONVERSION_ACTIONS, EXPR_FIRST_SCREEN } from './lib/landing-measures.mjs';
    + import { disallowedFiles } from './lib/disallowed-assets.mjs';
     +import { assertMapBinding, runMotionProbe } from './lib/motion-probe.mjs';
      
      const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
    @@ package.json
          "test:mockup-prefix": "node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test",
          "test:script-execution-gate": "node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test",
          "test:variant-parity": "bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test",
    --    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:variant-review test:verify-spec-contracts test:invariant-adherence test:csp-spine",
    -+    "framework:verify:core": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:cf-workers-deploy test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:content-prep-live-plan test:satellite-vocabulary-enums test:satellite-ledger-write-paths test:satellite-ledger-instructions test:satellite-ledger-concurrency test:render-satellite test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:audit-satellite-network test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:variant-review test:verify-spec-contracts test:invariant-adherence test:csp-spine",
    +     "framework:verify:core": "bun run --parallel --no-exit-on-error test:render-satellite test:variant-review test:cf-workers-deploy test:audit-satellite-network framework:verify:rest",
    +-    "framework:verify:rest": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:file-route test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:satellite-vocabulary-enums test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine",
    ++    "framework:verify:rest": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:file-route test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:satellite-vocabulary-enums test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine",
          "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core",
          "framework:verify:fast": "bun run --sequential --no-exit-on-error hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index",
          "generate:deps": "bun .claude/workflow/scripts/generate-skill-deps.ts",
 4:  c31963ba6 !  4:  4923df65c test(motion-probe-judgment): recorded judgment runs + replay test (U3, criterion 10)
    @@ Commit message
     
      ## .claude/hooks/checksums.json ##
     @@
    -     "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
    -     "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    -     "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    --    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f"
    -+    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f",
    +     "validation/validate-state-transition.ts": "71e32a327c50c777e9e7e5b02233754525cc495366ca23d080eea0d781c20234",
    +     "validation/validate-tool-budget.ts": "3dad691d0629520c11b5244cc7cbd4c32860609b359e03b275efd2a0e018bdb5",
    +     "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
    +-    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185"
    ++    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
     +    "tests/motion-probe-judgment.test.ts": "9607bf139b9541a0098167523052646553461e1737f882dc62bdbc21904584ed"
        }
     -}
 5:  45390b19c =  5:  750c6b632 test(motion-coverage): reproduce reveal attribute order failure
 6:  0a51360e5 =  6:  f7ce3376f fix(motion-coverage): inspect all reveal tag attributes
 7:  b5474eb91 =  7:  b938e4c6d test(motion-probe): reproduce hidden ancestor opacity
 8:  ca4eed9a9 =  8:  5d828fd90 fix(motion-probe): account for ancestor opacity
 9:  8d1155113 =  9:  d3f54d659 test(motion-probe-judgment): real pages, maps, provenance replay assertions (F3)
10:  ba1620a94 ! 10:  a43db55e0 fix(motion-probe-judgment): judge product probe records on real pages (F3)
    @@ Commit message
     
      ## .claude/hooks/checksums.json ##
     @@
    -     "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    -     "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    -     "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f",
    +     "validation/validate-tool-budget.ts": "3dad691d0629520c11b5244cc7cbd4c32860609b359e03b275efd2a0e018bdb5",
    +     "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
    +     "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
     -    "tests/motion-probe-judgment.test.ts": "9607bf139b9541a0098167523052646553461e1737f882dc62bdbc21904584ed"
     +    "tests/motion-probe-judgment.test.ts": "5dfca107e536ce28e2650541ca32ac83857f98734c1e855f6c951be3c4932cf1"
        }
11:  e5cc7f134 = 11:  2088e87eb fix(motion-probe): skip Playwright suite under Bun discovery (F4)
```

### F5: parallel audit races with motion-probe temporary records

All five configured checks passed. Full framework merge gate exited 1 after 899 seconds. Tested head: `2088e87ebdf779a721bc68e3a065d18d55da30bd`. Target: `1d0f1c422d82de316c2ecaaf64b7ed20d33ce416`. Exact commands/results: `/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-merge-5k4_jrqm/results.json`.

Real source: main now runs satellite audit concurrently with the sequential rest suite containing motion-probe. The satellite inventory walks `.claude/skills` and reads discovered files. The motion-probe runner removes/recreates its `.temp/probe-records` files inside that scanned tree. The audit discovered reveal-probe.json, then its read failed with ENOENT. This integration race blocks the merge even though all four motion acceptance tests, product parity, and the F4 Bun audit suite passed.

Required repair: keep motion-probe generated scratch records outside the repository source tree using the task temporary directory. Preserve both suites and their assertions. Confirm the combined parallel framework gate passes.

Failing output:
```text
framework:verify:core | test:audit-satellite-network | 201 | 
framework:verify:core | test:audit-satellite-network | 202 | function discoveredClosedSetSurfacePaths(): string[] {
framework:verify:core | test:audit-satellite-network | 203 |   const roots = ['.claude/skills', '.claude/workspaces/seo/satellite-network'];
framework:verify:core | test:audit-satellite-network | 204 |   return Array.from(new Set(roots.flatMap((root) => walkFiles(root))
framework:verify:core | test:audit-satellite-network | 205 |     .map((path) => path.replace(/\\/g, '/'))
framework:verify:core | test:audit-satellite-network | 206 |     .filter((path) => isClosedSetSurface(path, readFileSync(path, 'utf8')))));
framework:verify:core | test:audit-satellite-network |                                                      ^
framework:verify:core | test:audit-satellite-network | ENOENT: no such file or directory, open '.claude/skills/test-audit-design-impeccable/test/motion-probe/.temp/probe-records/reveal-probe.json'
framework:verify:core | test:audit-satellite-network |     path: ".claude/skills/test-audit-design-impeccable/test/motion-probe/.temp/probe-records/reveal-probe.json",
framework:verify:core | test:audit-satellite-network |  syscall: "open",
framework:verify:core | test:audit-satellite-network |    errno: -2,
framework:verify:core | test:audit-satellite-network |     code: "ENOENT"
framework:verify:core | test:audit-satellite-network | 
framework:verify:core | test:audit-satellite-network |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:206:48)
framework:verify:core | test:audit-satellite-network |       at filter (1:11)
framework:verify:core | test:audit-satellite-network |       at discoveredClosedSetSurfacePaths (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:206:6)
framework:verify:core | test:audit-satellite-network |       at validateCrossLeafEnumInventory (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:192:27)
framework:verify:core | test:audit-satellite-network |       at run (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:2012:34)
framework:verify:core | test:audit-satellite-network |       at /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3825:23
framework:verify:core | test:audit-satellite-network | 
framework:verify:core | test:audit-satellite-network | Bun v1.4.3-canary.1+bd599f5af (Linux x64)
framework:verify:core | test:audit-satellite-network | Exited with code 1
```

Full framework terminal result: `framework:verify:core | Exited with code 1`; `error: script "framework:verify" exited with code 1`. No merge check registration or push attempted.

The full checks generated a checksum rewrite and Python bytecode cache from a clean worktree. Restored only that generated checksum rewrite to the tested HEAD and removed that generated cache before lifecycle routing. No source changes made after testing.

## check.review re-check F5 — 2026-10-08

Repair base: `2088e87ebdf779a721bc68e3a065d18d55da30bd` (rebased head recorded by B at merge).
Reviewed head: `3b2ec1960646e98337b7ce247ef3071ab00d1333`.
Scope: only F5 repair in the acceptance runner, spec output path and Playwright output configuration.
Verdict: **ready**.

F5 resolved: the configured acceptance runner creates a unique scratch directory under the process temporary directory, passes it to Playwright, writes states, product records and trace output there, then removes it after successful comparison. Parallel inventory walks of repository source no longer encounter files this runner creates or removes. Existing assertions and fixture bytes are unchanged. F1–F4 repairs remain intact. No new blocking defect was introduced.

Verification evidence inspected:
- `f5-motion-probe.log`: four Playwright tests pass, four product records generated outside the repository source tree, all observations match. Independently confirmed its printed scratch directory `motion-probe-4N5tV3` no longer exists.
- `f5-verify-core.log`: completed parallel framework core run, including the formerly failing satellite audit, sequential rest suite with motion-probe, and rendered variant review. All branches report Done, no failed exit lines. A records command exit 0 in implementation/report.md.
- `f5-selftest.log`: 2632 pass, six todo, zero failures, completed result. A records parity, contracts and audit-design-impeccable passing.
- Worktree clean. Previous criterion evidence retained for untouched behavior. No additional rerun needed because repaired boundary has completed live integration evidence. Full configured merge checks remain the merge pass responsibility.

No documented product behavior changed. No AREA.md changed. No separate B Nit or operator action remains.

Test-Change trailers in repair range (all cite the actual F5 parallel merge failure):
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`: moved scratch to run-scoped temp dir with env handoff.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts`: states file follows MOTION_PROBE_TEMP; no existing expectation changed.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts`: trace output follows MOTION_PROBE_TEMP.

Requested next phase: merge.

## Applied stack merge attempt 2436ed8f-1c64-4c05-a2cd-2c3571ddc5a9 — 2026-10-09

Target/base: `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`. Tested recorded top: `a8749c015e80197b1ccda4f9cb3859ad4b09aca3`. No fetch, rebase or commits performed on applied top. Carried members: deferred-gates-enable, landing-writing-brief, finished-site-review, csp-effective-policy-check. All five configured checks completed exit 0. Configured framework merge gate completed exit 1. Exact commands, statuses and log paths:
```json
[
  {
    "name": "parity",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'",
    "exit": 0,
    "seconds": 1.86,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-f26pdq7w/parity.log"
  },
  {
    "name": "contracts",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'",
    "exit": 0,
    "seconds": 5.73,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-f26pdq7w/contracts.log"
  },
  {
    "name": "test",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'",
    "exit": 0,
    "seconds": 7.31,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-f26pdq7w/test.log"
  },
  {
    "name": "test_changed",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c ': \"${AKROGON_BASE:?AKROGON_BASE is required}\" && bun run hooks:parity && bun run contracts:verify'",
    "exit": 0,
    "seconds": 7.32,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-f26pdq7w/test_changed.log"
  },
  {
    "name": "selftest",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'",
    "exit": 0,
    "seconds": 162.82,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-f26pdq7w/selftest.log"
  },
  {
    "name": "verify",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'",
    "exit": 1,
    "seconds": 622.44,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-f26pdq7w/verify.log"
  }
]
```

Required gate failures on the combined stack (not attributed to holder code without further repair review):

- F6: hooks:verify-libraries reports library-target-uncovered for dev-build-astro/SKILL.md and write-content/SKILL.md, both targeted/rendered-review.
- F7: test:meta-content-coverage fails both operator-disposition preservation tests at operator-dispositions.test.ts:54. The repair boundary reports GATE_RECEIPT_UNBOUND for run/fsr-test-verify, expected exit 0, actual 1.
- F8: configured lint exits 1 with one error. Its diagnostic cap hides the specific error among 12921 omitted diagnostics, so this artifact makes no unsupported claim about its source.

Failing output:
```text
framework:verify:fast | lint                               | Diagnostics not shown: 12921.
framework:verify:fast | lint                               | Checked 1295 files in 844ms. No fixes applied.
framework:verify:fast | lint                               | Found 1 error.
framework:verify:fast | lint                               | Found 1673 warnings.
framework:verify:fast | lint                               | Found 11267 infos.
framework:verify:fast | lint                               | lint ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               |   × Some errors were emitted while running checks.
framework:verify:fast | lint                               |   
framework:verify:fast | lint                               | 
framework:verify:fast | lint                               | Exited with code 1
framework:verify:fast | validators:verify-secret-env       | secret-env verifier ok
framework:verify:fast | validators:verify-secret-env       | Done in 5ms
framework:verify:fast | validators:verify-secret-env-index | secret-env index verifier self-test ok
framework:verify:fast | validators:verify-secret-env-index | secret-env index verifier ok
framework:verify:fast | validators:verify-secret-env-index | Done in 471ms
framework:verify:fast | Exited with code 1
framework:verify:core | test:cf-workers-deploy       | 
framework:verify:core | test:cf-workers-deploy       | .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | Context Loading Scan
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | ====================
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | FAIL [library-target-uncovered] .claude/skills/dev-build-astro/SKILL.md -> targeted/rendered-review
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | FAIL [library-target-uncovered] .claude/skills/write-content/SKILL.md -> targeted/rendered-review
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | 
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | Found 2 context-loading failures
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | Exited with code 1
framework:verify:core | framework:verify:rest-a      | hooks:verify-mojibake                          | Mojibake Scan
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | .claude/skills/test-verify/test/operator-dispositions.test.ts:
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 49 |       expect(emit.status, emit.stderr).toBe(0);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 50 |       const envelope: { repairs: Finding[]; operator_dispositions: Finding[] } = JSON.parse(readFileSync(join(root, 'run/repairs.json'), 'utf8')) as { repairs: Finding[]; operator_dispositions: Finding[] };
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 51 |       expect(envelope.repairs).toEqual(mixed ? [recorded.findings[0]] : []);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 52 |       expect(envelope.operator_dispositions).toEqual([operator]);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 53 |       const repair = spawnSync('bun', [join(repo, '.claude/skills/_shared/scripts/batch-lane.ts'), 'repair', 'run/repairs.json', 'handoffs', 'disposition', '1', 'objective.txt', '.spec/testing/logs/repair', 'development-render-verify', 'dev-assemble-batch', 'gate.json'], { cwd: root, env, encoding: 'utf8' });
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 54 |       expect(repair.status, repair.stderr).toBe(0);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            |                                                 ^
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | error: batch-lane: GATE_RECEIPT_UNBOUND:/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/site-review-disposition-ejGwSz/run:/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/site-review-disposition-ejGwSz/run/fsr-test-verify
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Expected: 0
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Received: 1
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-verify/test/operator-dispositions.test.ts:54:44)
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | (fail) operator dispositions survive operator-only pass without batch staging [50.00ms]
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 49 |       expect(emit.status, emit.stderr).toBe(0);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 50 |       const envelope: { repairs: Finding[]; operator_dispositions: Finding[] } = JSON.parse(readFileSync(join(root, 'run/repairs.json'), 'utf8')) as { repairs: Finding[]; operator_dispositions: Finding[] };
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 51 |       expect(envelope.repairs).toEqual(mixed ? [recorded.findings[0]] : []);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 52 |       expect(envelope.operator_dispositions).toEqual([operator]);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 53 |       const repair = spawnSync('bun', [join(repo, '.claude/skills/_shared/scripts/batch-lane.ts'), 'repair', 'run/repairs.json', 'handoffs', 'disposition', '1', 'objective.txt', '.spec/testing/logs/repair', 'development-render-verify', 'dev-assemble-batch', 'gate.json'], { cwd: root, env, encoding: 'utf8' });
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 54 |       expect(repair.status, repair.stderr).toBe(0);
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            |                                                 ^
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | error: batch-lane: GATE_RECEIPT_UNBOUND:/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/site-review-disposition-ZKW2No/run:/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/site-review-disposition-ZKW2No/run/fsr-test-verify
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Expected: 0
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Received: 1
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/motion-coverage-probes/.claude/skills/test-verify/test/operator-dispositions.test.ts:54:44)
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | (fail) operator dispositions survive mixed fail without batch staging [45.84ms]
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | 
framework:verify:core | test:cf-workers-deploy       |  1924 expect() calls
framework:verify:core | test:cf-workers-deploy       | Ran 352 tests across 3 files. [446.32s]
framework:verify:core | test:cf-workers-deploy       | Done in 446.33s
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

No merged --check, push, completion or broadcast was attempted. Routing red applied stack through check.fix under the same attempt. Restored only the test-generated context-loading coverage report and removed the generated Python bytecode cache before routing. The worktree was clean before checks.

## Applied stack merge attempt 3acfa999-46fe-402f-8543-e1917f810771 — 2026-10-09

Base/target: `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`. Tested recorded top: `b89a1559d6ee6b0c34d8561d5ec2932a230d7244`. Carried members: deferred-gates-enable and landing-writing-brief. No fetch, rebase or commits on applied top. All five configured checks and the full configured framework merge gate passed. No advisory failures configured. Exact evidence:
```json
[
  {
    "name": "parity",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'",
    "exit": 0,
    "seconds": 1.83,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-fk73gik2/parity.log"
  },
  {
    "name": "contracts",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'",
    "exit": 0,
    "seconds": 5.4,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-fk73gik2/contracts.log"
  },
  {
    "name": "test",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'",
    "exit": 0,
    "seconds": 7.32,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-fk73gik2/test.log"
  },
  {
    "name": "test_changed",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c ': \"${AKROGON_BASE:?AKROGON_BASE is required}\" && bun run hooks:parity && bun run contracts:verify'",
    "exit": 0,
    "seconds": 7.28,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-fk73gik2/test_changed.log"
  },
  {
    "name": "selftest",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'",
    "exit": 0,
    "seconds": 159.51,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-fk73gik2/selftest.log"
  },
  {
    "name": "verify",
    "command": "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'",
    "exit": 0,
    "seconds": 602.05,
    "log": "/tmp/akrogon-1000/motion-coverage-prob-2e5596a4e2e5/motion-stack-fk73gik2/verify.log"
  }
]
```

The earlier larger-stack failures F6–F8 do not recur on this reduced stack. Removed only check-generated Python bytecode cache, with no source change after testing. Requesting merge check registration under the recorded attempt.
