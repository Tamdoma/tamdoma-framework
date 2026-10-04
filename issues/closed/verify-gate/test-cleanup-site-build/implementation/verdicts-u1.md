# U1 verdicts — dev-build-astro scripts + consumed fixtures
Base: 23fe38631. All owned scripts green at baseline; all rows judged against the locked question
("if a real guarantee broke — required behavior, security, money/spend, data — would this check catch it?").
Meta-test proof for every changed runner: bun test ./.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js (25/25 pass — two corrupted cases both named, exit!=0).

file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command
---|---|---|---|---|---
verify-section-required-fields-fixtures.js | keep | fixture-walks test/section-required-fields against real verify-composition-coverage.js; catches a broken required-field guarantee; repaired fail-fast → aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:section-required-fields`
verify-section-content-purity-fixtures.js | keep | same shape; disclaimer/narrative purity is a content guarantee; aggregates + disclaimer single-token lock aggregated | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:section-content-purity`
verify-canonical-data-source-fixtures.js | open (mixed; see U6) | 16 named scenarios incl. doc-contract reads of canonical-data-sources.md + service-area-grid.md; doc claims are the contract; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:canonical-data-sources`
verify-n1-content-source-fixtures.js | keep | N:1 content_source resolution is a render-data guarantee; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:n1-content-source`
verify-image-prop-wiring-fixtures.js | keep | image prop wiring + idempotent rerun is a build-data guarantee; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:image-prop-wiring`
verify-route-source-fixtures.js | keep | INLINE_URL_SYNTHESIS detector cases; unregistered orphan — wave-2 register note; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `node scripts/verify-route-source-fixtures.js`
verify-extract-template-family-fixtures.ts | keep | golden expectedFiles are hand-written, derived-from-spec outputs; determinism re-run is a real guarantee; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:extract-template-family`
verify-analytics-id.js --self-test | keep | analytics ID presence/provider is a spend/data guarantee; aggregates + rules-source parity kept | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:analytics-id-gate`
verify-schema-conformance.js --self-test | keep | Schema.org @graph contract per indexable route; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:schema-conformance`
verify-sitemap.js --self-test | keep | sitemap shape/route parity/head-tag contract; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:sitemap-shape`
verify-nav-closure.js --self-test | keep | nav closure + dangling href is a required-behavior guarantee; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:nav-closure`
verify-page-map.js --self-test | keep | page-map vs dist route parity; inline cases → PAGE_MAP_SEED_BREAK seam; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:page-map`
verify-mockup-prefix.js --self-test | keep | 18 named scenarios (transform-contract, carrier, script literals, helper template); prefix-safe transform is a required-behavior guarantee; aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:mockup-prefix`
verify-script-execution.js --self-test | keep | proves analytics container actually executes via stub adapter — money/spend guarantee; aggregates + adapter assertions folded in | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:script-execution-gate`
verify-motion-coverage.js --self-test | keep | reveal-element visibility contract + motion-runtime browser fixtures (inner runner already aggregates); aggregates | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:motion-coverage`
verify-variant-parity.ts --self-test | keep | already aggregates per-fixture with named output; playwright parity is a render guarantee | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:variant-parity`
verify-astro-architecture.js --self-test-sitemap-finalizer | keep | finalizer/config pair contract; aggregates; env root added | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:sitemap-finalizer (A && B chain → wave-2 note: U4 restructure)`
verify-astro-architecture.js --self-test-site-url | keep | site-url helper contract; aggregates; env root added | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:site-url`
verify-astro-architecture.js --self-test-font-delivery | keep | already aggregated (failures counter); unchanged — no meta-test required | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:font-delivery`
verify-astro-architecture.js --self-test-markdown-fields | keep | md()/mdInline bare-prose contract; aggregates + named fixture messages; env root added; UNREGISTERED — wave-2 note | self | n/a (kept; aggregation proven by meta-test, not removal) | `node scripts/verify-astro-architecture.js --self-test-markdown-fields`
verify-astro-architecture.js --self-test-layout-head-slot | keep | head-slot carrier contract; aggregates; env root added; UNREGISTERED — wave-2 note | self | n/a (kept; aggregation proven by meta-test, not removal) | `node scripts/verify-astro-architecture.js --self-test-layout-head-slot`
verify-astro-architecture.js --self-test-motion-mount | keep | motion-mount contract; inline cases → MOTION_MOUNT_SEED_BREAK seam; aggregates; UNREGISTERED — wave-2 note | self | n/a (kept; aggregation proven by meta-test, not removal) | `node scripts/verify-astro-architecture.js --self-test-motion-mount`
verify-nonindexable-archetypes.js --self-test | keep | already aggregates (failures array); unchanged | self | n/a (kept; aggregation proven by meta-test, not removal) | `bun run test:nonindexable-archetypes`
verify-404.js --self-test | keep | blocking gate default-404: real 404/noindex/tag-free head is an SEO+UX guarantee; aggregates; UNREGISTERED — wave-2 note | self | n/a | `node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test`
verify-archetype-intent.js --self-test | keep | blocking gate archetype-intent: noindex stamping of declared routes; aggregates; UNREGISTERED — wave-2 note | self | n/a | `node .claude/skills/dev-build-astro/scripts/verify-archetype-intent.js --self-test`
verify-consent-lifecycle.js --self-test | keep | blocking gate consent-lifecycle: Consent Mode v2 lifecycle = legal/security guarantee; aggregates; UNREGISTERED — wave-2 note | self | n/a | `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test`
verify-h1-meta-content.js --self-test | keep | blocking gate h1-meta-content: one non-empty H1 per indexable route; aggregates; UNREGISTERED — wave-2 note | self | n/a | `node .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`
verify-markdown-leak.js --self-test | keep | blocking gate markdown-leak-dist: authored markup leaking into shipped HTML; aggregates; UNREGISTERED — wave-2 note | self | n/a | `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test`

## Runtime gates without a --self-test (production code; informational rows)

file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command
---|---|---|---|---|---
verify-404.js (gate runtime) | keep | blocking gate; covered by own --self-test + test:mpa-navigation step | self | n/a | gate invocation at build-verify
verify-archetype-intent.js (gate runtime) | keep | blocking gate; covered by own --self-test | self | n/a | gate invocation
verify-astro-checksums.js | informational | L5 checksum registry script; hooks/README reference only; no self-test, no gate entry, no test coverage | none | n/a | none registered
verify-astro-data-granularity.js | informational | blocking gate data-granularity (JSON size budget + bundle ban); covered live by test:mpa-navigation step; no self-test | test:mpa-navigation | n/a | bun run test:mpa-navigation (U2-owned runner)
verify-composition-coverage.js | keep | blocking gate + sole render-coverage authority; exercised by 5 owned fixture runners above | fixture runners | n/a | test:section-required-fields et al
verify-content-specimen.js | informational | doc-referenced checker (verification-gates.md, whole-skill-default.md); no self-test, no coverage | none | n/a | none registered
verify-h1-meta-content.js (gate runtime) | keep | covered by own --self-test + mpa-navigation | self | n/a | gate invocation
verify-markdown-leak.js (gate runtime) | keep | covered by own --self-test + mpa-navigation | self | n/a | gate invocation
verify-metadata-boundary.js | informational | doc-referenced checker (deliverable-metadata-boundary.md); no self-test, no coverage | none | n/a | none registered
verify-mockup-fidelity.js | informational | doc-referenced checker (component-library-analysis.md); no self-test, no coverage | none | n/a | none registered
verify-consent-lifecycle.js (gate runtime) | keep | covered by own --self-test + mpa-navigation | self | n/a | gate invocation
verify-emdash-queries.ts | keep | dev-build-emdash gate; has test coverage via test/emdash-kit/queries.test.ts (U2-owned) | queries.test.ts | n/a | bun run test:emdash-kit
verify-emdash-seed.ts | keep | dev-build-emdash gate; covered via test/emdash-kit/seed.test.ts (U2-owned) | seed.test.ts | n/a | bun run test:emdash-kit

## Helpers / non-verify owned files

file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command
---|---|---|---|---|---
motion-runtime-fixtures.js | keep | inner browser-fixture runner already aggregates per-fixture (failures counter, named [FAIL]) — unchanged | self | n/a | bun run test:motion-coverage
transform-mockup-prefix.js | keep | production transform; covered by verify-mockup-prefix --self-test transform-contract scenario | self-test | n/a | bun run test:mockup-prefix
migrate-to-baseline.js | informational | migration engine; covered by U2-owned test:version-migration runner | test:version-migration | n/a | bun run test:version-migration
extract-template-family.ts | keep | production extractor; covered by owned fixture runner | fixture runner | n/a | bun run test:extract-template-family
dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts | informational | generator (skills:generate-schemas), not a check | n/a | n/a | bun run skills:generate-schemas

## Consumed fixture dirs (owned inputs; verdict travels with their runner)

fixture dir | verdict | evidence | seeded-break proof
---|---|---|---
test/section-required-fields | keep | inputs to kept runner | meta-test: flip expectStatus in 2 fixture.json → both named, exit 1
test/section-content-purity | keep | same | same mechanism
test/n1-content-source-fixtures | keep | same | same mechanism
test/image-prop-wiring | keep | same | same mechanism
test/route-source-fixtures | keep | same | dir-swap of opposite-expectation cases
test/canonical-data-source-fixtures | keep | same | corrupt expectedFailure + localProjectionRegistry fields
test/extract-template-family-fixtures | keep | same | flip families[].expectStatus
test/markdown-field-fixtures | keep | input to arch mode | dir-swap pass/fail
test/layout-head-slot-fixtures | keep | same | dir-swap pass/fail
test/sitemap-finalizer-fixtures | keep | same | dir-swap current/missing-import
test/site-url-fixtures | keep | same | dir-swap current/placeholder
test/variant-parity-fixtures | keep | input to aggregating runner (unchanged) | n/a
scripts/fixtures/{verify-404,analytics-id,archetype-intent,consent-lifecycle,h1-meta-content,markdown-leak,mockup-prefix,motion-coverage,nav-closure,schema-conformance,script-execution-gate,sitemap,font-delivery,nonindexable-archetypes,prune-sitemap-noindex} | keep | inputs to kept self-tests | meta-test dir-swaps per runner; font-delivery/nonindexable/prune runners unchanged

## Notes for wave 2 (U4)

- Register: verify-404, verify-archetype-intent, verify-consent-lifecycle, verify-h1-meta-content, verify-markdown-leak --self-test modes; arch --self-test-markdown-fields, --self-test-layout-head-slot, --self-test-motion-mount; verify-route-source-fixtures.js; test/runner-reporting meta-test.
- A && B chains: test:motion-coverage (B = dev-create-pitch verifier, U3-owned), test:sitemap-finalizer (B = prune-sitemap-noindex.js --self-test). Both underlyers aggregate; restructure to bun run --sequential or single runner.
- Doc-only checkers with zero coverage (no self-test, no gate, no test): verify-astro-checksums.js, verify-content-specimen.js, verify-metadata-boundary.js, verify-mockup-fidelity.js — candidates for registration-or-removal decision.
- No check was removed/replaced/advisory-ized, so no D3 seeded-break fixtures were required (criterion 2 applies only to removals).
