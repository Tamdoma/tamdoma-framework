# U6 verdicts — dev-build-astro verify surface, scenario-level audit (F4)

Base: `7044eeaf6`. Scope: `.claude/skills/dev-build-astro/scripts/verify-*.js|ts`, `scripts/fixtures/**`,
`scripts/lib/**` (repair-only), and the owned `test/` fixture dirs. Every row answers the locked question
("would a real guarantee breaking — required behavior, security, money/spend, data — be caught?") per
scenario/assertion group. `kit/pattern-page-url.test.ts` is U2-owned (whole-file keep already recorded);
`test/offer-*`, `test/mpa-navigation`, `test/emdash-kit`, `test/{lead-trigger,version-migration}`,
`test/runner-reporting/` are out of scope. Result: no code changes — every scenario in the named mixed file
and the rest of the surface has a named contract or runs the real shipped checker.

## verify-canonical-data-source-fixtures.js (B's named example, split)

file | scenario/assertion-group | verdict | guarantee-or-reason | evidence
---|---|---|---|---
verify-canonical-data-source-fixtures.js | pass-county-grouped, variant-default-positive, variant-service-slug-positive | keep | verify-composition-coverage.js must accept a correctly declared canonical dataSource end-to-end | real subprocess runs the shipped gate on materialized project+composition-maps; exit 0 asserted
verify-canonical-data-source-fixtures.js | fail-missing-dataset, fail-orphan-dataset, fail-empty-dataset | keep | gate must reject missing, orphan, and empty canonical datasets so sections cannot render absent data | subprocess exit!=0 + named failure text asserted ("missing generated dataset", "Orphan projection dataset", "non-empty JSON array")
verify-canonical-data-source-fixtures.js | variant-unknown-negative, variant-mandatory-negative | keep | unknown variant and absent per-page variant must be rejected (CANONICAL_VARIANT_UNKNOWN contract, shared-data-prepass Step 3 rules 6/11) | subprocess exit!=0 + output text asserted
verify-canonical-data-source-fixtures.js | fail-props-owned-links | keep | dataSource-owned defining prop "links" may not be supplied via composition props (composition-validator Gate 8.6) | subprocess exit!=0 + 'dataSource-owned defining prop "links"' asserted
verify-canonical-data-source-fixtures.js | fail-empty-source | keep | test-local copy `projectCountyGroupedCities` mirrors shared-data-prepass Step 3.3 input slice (county-parent dropdown.groups[] / county footer.columns[]) and Gate 8.4 non-empty-slice check; fixture expectedFailure is hand-authored | helper resolves empty county slice; expectedFailure CANONICAL_DATASET_EMPTY is declared data, not derived
verify-canonical-data-source-fixtures.js | fail-props-mismatch | keep | test-local copy `assertNoPropsMismatch` mirrors composition-validator Gate 8.5 (projection output shape must be assignable to consuming component Props); narrow regex covers the county-grouped flat-items case only | fixture Props interface with flat items triggers named "Props compatibility failure"; general assignability check is an agent procedure, noted limitation
verify-canonical-data-source-fixtures.js | fail-writer-enumeration | keep | test-local copy `detectCanonicalEnumeration` mirrors write-content prep Step 2.6b CANONICAL_SOURCE_VIOLATION (extract-unit-specs.md, write-content kit/contracts.md:96); allowlist keys match the contract's named writer-owned fields | fixture field `citiesInCountyWithOfficeCleaning` detected; expectedFailure hand-authored
verify-canonical-data-source-fixtures.js | pass-related-page-routes | keep | `projectRelatedPageRoutes` is the shared lib/navigation reference implementation of prepass Step 3.6 / content-extraction Step 2.6 (container resolution, normalized-href self-exclusion, slug/id derivation) — shipped code, not a local copy | dataset asserted equal to hand-authored fixture expectedDataset; self-exclusion asserted
verify-canonical-data-source-fixtures.js | fail-related-page-routes-family-of-one | keep | family-of-one slice must be empty -> CANONICAL_DATASET_EMPTY (prepass 3.6 / canonical-data-sources.md navigation-residency obligation) | shared helper returns []; expectedFailure hand-authored
verify-canonical-data-source-fixtures.js | fail-related-page-routes-non-resident | keep | non-resident page must resolve no container -> CANONICAL_VARIANT_UNKNOWN (prepass 3.6) | shared helper returns null; expectedFailure hand-authored
verify-canonical-data-source-fixtures.js | pass-flat-link-list | keep | two groups: (a) fixture integrity — declares the extension-point projection the harness treats as fixture-only; (b) doc-contract — canonical-data-sources.md rows (flat-link-list non-production, county-grouped variants + item shape, related-page-routes mandatory variant + residency obligation) and service-area-grid.md label/href Props are the agent-facing contract; drift breaks executing agents. Same doc-contract pattern as design-create-compositions verify-canonical-section-coherence-fixtures.js:150 | all five doc regexes assert the contract rows; service-area-grid.md label/href asserted and stale name/url rejected
verify-canonical-data-source-fixtures.js | county-grouped-city-item-shape | keep | fixture corpus conformance — dataset files must carry the documented `cities: Array<{label; href; isFeatured?}>` shape and must not use stale name/url | `assertCountyGroupedCityItemShape` runs over two fixture project datasets; label/href required, name/url forbidden
test/canonical-data-source-fixtures/ | all 15 case dirs | keep | inputs to kept scenarios above; expectedFailure/expectedDataset values are hand-authored contract, not derived from code under test | runner aggregates per-case (failures array); exit 1 on any failure

## Other owned fixture runners

file | scenario/assertion-group | verdict | guarantee-or-reason | evidence
---|---|---|---|---
verify-section-required-fields-fixtures.js | fixture walk (16 dirs) | keep | composition-coverage required-field contract: empty required fields fail, populated/conditional pass | real subprocess on materialized fixtures; expectStatus + expectIncludes; aggregates failures
verify-section-content-purity-fixtures.js | fixture walk (11 dirs) | keep | content-purity contract: disclaimer/parenthetical/prefix text must not leak into section data | real subprocess; expectStatus + expectIncludes; aggregates
verify-section-content-purity-fixtures.js | DISCLAIMER_PHRASES single-token lock | keep | a single-token phrase would false-positive-match ordinary section data — checks the checker's rule constant | asserts every entry in lib/composition/section-contract.js DISCLAIMER_PHRASES contains whitespace; aggregated
verify-n1-content-source-fixtures.js | fixture walk (9 dirs) | keep | N:1 content_source derived-key resolution, manifest cardinality, duplicate-body strict mode | real subprocess incl. --no-strict flag path; aggregates
verify-image-prop-wiring-fixtures.js | fixture walk (14 dirs) | keep | image prop wiring contract incl. halt cases, TS-data unverifiable path, satellite slots | real subprocess on materialized fixtures; aggregates
verify-image-prop-wiring-fixtures.js | runTwice idempotency | keep | verifier writes must be byte-identical across reruns (idempotent build guarantee) | second run exit 0 + byte-equal data file asserted
verify-route-source-fixtures.js | 7 named cases | keep | INLINE_URL_SYNTHESIS must block slug-derived hrefs and accept canonical route props/data hrefs/CSS-safe replaces | exercises shipped checkInlineUrlSynthesis export on test/route-source-fixtures; minViolations on multi-violation case; aggregates
verify-extract-template-family-fixtures.ts | per-family pass/fail runs | keep | extractor must emit per-family outputs and halt on empty fields/shape mismatch | real subprocess of extract-template-family.ts per family; expectStatus + expectIncludes; aggregates
verify-extract-template-family-fixtures.ts | deterministic rerun | keep | second run must produce byte-identical output set (determinism guarantee) | file-walk snapshot compared after second run
verify-extract-template-family-fixtures.ts | expectedFiles + absentFiles goldens | keep | hand-authored golden data files pin the extraction output contract; CUSTOM pages must not be script-extracted | byte-equal produced vs expected/ per declared rel path; absent paths asserted missing

## Owned gate self-tests (scripts/fixtures/** inputs)

file | scenario/assertion-group | verdict | guarantee-or-reason | evidence
---|---|---|---|---
verify-404.js --self-test | 11 cases | keep | blocking default-404 gate: real 404 page, noindex, zero canonical/og:url/twitter:url head tags (SEO+UX) | fixture project dirs incl. substring/comment-only/body-only adversarial cases; per-case finding asserted; aggregates
verify-archetype-intent.js --self-test | 5 cases | keep | declared noindex archetype routes must be built and stamped noindex | manifest shape cases + noindex findings; aggregates
verify-consent-lifecycle.js --self-test | 16 cases | keep | Consent Mode v2 lifecycle must not be permanently closed (legal/security) | simple_banner/external_cmp/none config families, pass+fail; aggregates
verify-h1-meta-content.js --self-test | 4 cases | keep | exactly one non-empty H1 per indexable route | pass/fail/missing/empty dist fixtures; aggregates
verify-markdown-leak.js --self-test | 4 cases | keep | authored markdown must not leak into shipped HTML | shared markdown-leak-walker over fixtures; aggregates
verify-analytics-id.js --self-test | 5 fixture cases | keep | analytics loader IDs must be real, provider-matched (spend/data) | real-id/placeholder/empty/wrong-provider/no-analytics fixtures; aggregates
verify-analytics-id.js --self-test | rules-source parity | keep | apply-config.md must keep citing scripts/analytics-id-rules.js — the doc→code pointer that keeps the denylist shared | includes-check on subroutines/analytics/apply-config.md
verify-nav-closure.js --self-test | 11 cases | keep | nav closure: every indexable route nav-resident or declared, no dangling nav hrefs | orphan/dangling/stale/malformed + 4 pass cases; aggregates
verify-page-map.js --self-test | 10 cases | keep | .page-map.json ↔ dist route parity and data-route agreement | inline file-set cases; PAGE_MAP_SEED_BREAK seam is the failure-surface proof for the meta-test; aggregates
verify-schema-conformance.js --self-test | 13 cases | keep | one bound Schema.org @graph per indexable route, resolved @ids, no producer tokens | fixture dirs per failure class; aggregates
verify-script-execution.js --self-test | 5 cases | keep | analytics container actually executes via browser-core adapter (money/spend) | stub adapter invocation recorded; adapter binary+entrypoint asserted; aggregates
verify-script-execution.js --self-test | artifact assertions | keep | pass/fail/noop verdicts and container/loader evidence recorded in the run artifact | assertArtifact checks verdict/containerGlobal/loaderRequest/reason per case
verify-sitemap.js --self-test | 26 cases | keep | sitemap-shape gate: loc shape, route parity, head-tag contract, origin record | fixture dirs per finding class incl. multifile/noindex/origin cases; aggregates
verify-sitemap.js | --runtime emdash (verifyEmdashDist) | keep | emdash sitemap contract: page-entry-map buckets, static routes, collection-route 404s | covered by dev-build-emdash test/gates/sitemap-emdash.test.ts (spawns the real script)
verify-motion-coverage.js --self-test | integration cases + motion-runtime lane | keep | reveal-element visibility contract; inner runMotionRuntimeFixtures executes kit browser fixtures incl. js-disabled and reduced-motion | pass/fail fixture dirs + delegated aggregated runner
verify-mockup-prefix.js --self-test | layout-template-contract | keep | kit/pattern-layout-template.astro must carry the mockup sentinel wiring and MPA mount points the transform depends on; these literals are the contract | direct reads of the kit template; required/Forbidden tokens asserted
verify-mockup-prefix.js --self-test | transform-contract | keep | prefix-safe transform of real dist fixture (hrefs, srcset, base tag, CSS escapes, script bodies untouched) | runs transformDist on copied fixture; exact output assertions + zero violations on re-inspect
verify-mockup-prefix.js --self-test | named failure/carrier/CSS/invalid cases (15 records) | keep | each MOCKUP_* violation and carrier condition must fire; invalid CSS must leave files unwritten | verifyExpectedFailure/verifyCarrierFailure + atomicity assert; aggregated via record()
verify-mockup-prefix.js --self-test | marker calibration records (mockup-shim, production-router, bridge-emitted-markers) | keep | router/bridge marker detection must discriminate shim vs production HTML | inspectHtml marker counts asserted on three corpora
verify-nonindexable-archetypes.js --self-test | cases.json walk | keep | nonindexable archetype matcher must route-match terminal segments per kit policy JSON | match-mode lock + per-case expected; aggregates via failures array
verify-variant-parity.ts --self-test | fixture walk (14 dirs) | keep | playwright parity harness must pass clean variants and fail on named field per fixture | real browser run per fixture; expect.json field-scoped failure assertion; aggregates

## verify-astro-architecture.js self-test modes (check exports exercised on fixtures)

mode | scenario/assertion-group | verdict | guarantee-or-reason | evidence
---|---|---|---|---
--self-test-markdown-fields | 4 fixtures | keep | md()/mdInline() must wrap markdownFields; missing component map must fail | checkBareProseInterpolation + checkNestedParagraphSetHtml on test/markdown-field-fixtures; aggregates
--self-test-layout-head-slot | 2 fixtures | keep | BaseLayout must preserve the named head slot carrier | checkHeadSlotCarrier on test/layout-head-slot-fixtures; aggregates
--self-test-sitemap-finalizer | 8 cases | keep | astro.config + sitemap-finalizer.cjs must be the byte-exact framework contract pair | checkSitemapFinalizer on test/sitemap-finalizer-fixtures incl. decoy/misplaced/comment-only cases; kit helper copied per case; aggregates
--self-test-site-url | 4 cases | keep | site: must resolve through resolveSiteUrl with byte-exact site-url.cjs | checkSiteUrl on test/site-url-fixtures incl. placeholder case; aggregates
--self-test-font-delivery | 10 base + 4 scoped/merged cases | keep | dist must satisfy font-delivery.json (@font-face coverage, declared families/files); offer-scoped merge semantics incl. unbound-must-ignore-scoped | checkFontDeliveryEvidence on scripts/fixtures/font-delivery + generated merged inventories; aggregates
--self-test-motion-mount | 9 cases | keep | MPA lifecycle contract: layout-level mount, variant mount parity, order, no double-mount | checkMotionMount on generated layouts/manifests; MOTION_MOUNT_SEED_BREAK seam is the meta-test proof seam; aggregates

## Production checkers without owned coverage (uncovered lanes — open, run unchanged)

file | scenario/assertion-group | verdict | guarantee-or-reason | evidence
---|---|---|---|---
verify-composition-coverage.js | blocking gate | keep | render-coverage authority; sole checker consumed by all five owned fixture runners | exercised via subprocess by kept runners above
verify-astro-data-granularity.js | blocking gate | keep | dist JSON size budget + bundle ban | live coverage via test:mpa-navigation step (U2-owned runner); no self-test
verify-astro-checksums.js | checksum registry | open | no self-test, no gate entry, no coverage | doc reference only; registration-or-removal is a wave-2 decision — runs unchanged
verify-content-specimen.js | specimen structure | open | doc-invoked Gate 3 command; no self-test, no coverage | verification-gates.md command block; runs unchanged
verify-metadata-boundary.js | metadata boundary | open | doc-invoked Gate 3 command; no self-test, no coverage | verification-gates.md command block; runs unchanged
verify-mockup-fidelity.js | mockup fidelity | open | doc-referenced (Gate 1 when mockup_path present); no self-test, no coverage | component-library-analysis.md; runs unchanged

## Owned verify files whose coverage lives outside this unit

file | verdict | evidence
---|---|---
verify-emdash-queries.ts | keep | dev-build-emdash gate; covered by test/emdash-kit/queries.test.ts (U2-owned)
verify-emdash-seed.ts | keep | dev-build-emdash gate; covered by test/emdash-kit/seed.test.ts (U2-owned)

## Shared libs consumed by the above (scripts/lib/**, repair-only — no changes needed)

lib/composition/canonical-data-source.js, lib/navigation/index.js (projectRelatedPageRoutes), lib/architecture/*.js,
lib/composition/*.js, lib/mockup-prefix/*.js | keep | production code exercised by the kept self-tests/runners above; no repair findings

## Consumed fixture dirs

test/{section-required-fields,section-content-purity,n1-content-source-fixtures,image-prop-wiring,route-source-fixtures,extract-template-family-fixtures,canonical-data-source-fixtures,markdown-field-fixtures,layout-head-slot-fixtures,sitemap-finalizer-fixtures,site-url-fixtures,variant-parity-fixtures} | keep | inputs to kept runners; pass+fail cases both present in each dir
scripts/fixtures/{verify-404,analytics-id,archetype-intent,consent-lifecycle,h1-meta-content,markdown-leak,mockup-prefix,motion-coverage,nav-closure,nonindexable-archetypes,schema-conformance,script-execution-gate,sitemap,font-delivery} | keep | inputs to kept self-tests

## Notes

- No file in the owned surface required an edit: every mixed group has either a real shipped checker (subprocess/export) or a named contract the test-local copy mirrors. No Test-Change trailers needed.
- Limitation carried into the report: the three test-local copies verify only their own narrow heuristic, not the agent's actual adherence to the doc procedures (Gate 8.5 uses a regex, not a Props parser; Step 2.6b detection is name/shape-based). Kept as "test-local copy" per design Q1; no clean executable replacement exists because the production path is an agent-executed doc contract.
- canonical-data-sources.md "Fixture Coverage Boundary" says the harness exercises "the shared scripts/lib/navigation/ projection helper" for the seven agent-mediated fixtures; that is only true for the three related-page-routes cases (empty-source/props-mismatch/writer-enumeration use test-local copies). Doc is outside owned paths — flagged for A.
- seed-break seams (PAGE_MAP_SEED_BREAK, MOTION_MOUNT_SEED_BREAK) are meta-test proof seams, not production branches; unchanged.
