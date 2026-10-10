# Per-script times, slowest first (record run)

Source: `record-full-verify.log` (2026-10-08, leaf head `71b670527`, exit 0). Extraction: top-level `Done in` lines per lane member (rest-a/rest-b members, the four heavy lanes, fast members), parsed to seconds, sorted descending. Nested `bun run` compositions print extra sub-`Done` lines contained in the outer script time; listed separately below, not ranked.

| secs | raw | lane | script |
|---:|---|---|---|
| 444.69 | 444.69s | framework:verify:core | test:cf-workers-deploy |
| 376.79 | 376.79s | framework:verify:core | test:render-satellite |
| 264.40 | 264.40s | framework:verify:core | framework:verify:rest-a |
| 254.10 | 254.10s | framework:verify:core | framework:verify:rest-b |
| 156.79 | 156.79s | framework:verify:fast | hooks:selftest |
| 145.51 | 145.51s | framework:verify:core | test:audit-satellite-network |
| 136.02 | 136.02s | framework:verify:core | test:variant-review |
| 64.33 | 64.33s | framework:verify:rest-b | test:e2e:emdash-kit |
| 54.03 | 54.03s | framework:verify:rest-b | test:variant-parity |
| 38.03 | 38.03s | framework:verify:rest-b | test:offer-tracking |
| 34.74 | 34.74s | framework:verify:rest-a | test:lens-connector |
| 28.37 | 28.37s | framework:verify:rest-a | test:satellite-network |
| 28.14 | 28.14s | framework:verify:rest-a | test:satellite-content |
| 26.81 | 26.81s | framework:verify:rest-a | test:factory-update |
| 26.25 | 26.25s | framework:verify:rest-b | test:mpa-navigation |
| 24.90 | 24.90s | framework:verify:rest-a | test:cast-satellite-status-report |
| 24.59 | 24.59s | framework:verify:rest-b | test:version-migration |
| 23.00 | 23.00s | framework:verify:rest-a | test:sb-runner-reporting |
| 15.77 | 15.77s | framework:verify:rest-a | test:satellite-network-plan |
| 13.12 | 13.12s | framework:verify:rest-b | test:cf-pages-deploy |
| 13.02 | 13.02s | framework:verify:rest-a | test:index-urls-runner |
| 10.82 | 10.82s | framework:verify:rest-a | test:script-execution-gate |
| 10.10 | 10.10s | framework:verify:rest-b | test:emdash-kit |
| 10.02 | 10.02s | framework:verify:rest-a | test:renderer-expectations |
| 8.15 | 8.15s | framework:verify:rest-b | test:sb-mpa-meta |
| 6.56 | 6.56s | framework:verify:rest-b | test:lead-trigger |
| 5.66 | 5.66s | framework:verify:rest-a | test:satellite-fixture-network |
| 5.63 | 5.63s | framework:verify:fast | contracts:verify |
| 5.19 | 5.19s | framework:verify:rest-a | test:drip-cadence |
| 4.26 | 4.26s | framework:verify:rest-a | test:ahrefs-env-runner |
| 4.14 | 4.14s | framework:verify:rest-a | test:extract-template-family |
| 3.97 | 3.97s | framework:verify:rest-a | test:satellite-update-discard |
| 2.47 | 2.47s | framework:verify:rest-a | test:motion-coverage |
| 2.21 | 2.21s | framework:verify:fast | hooks:typecheck |
| 2.17 | 2.17s | framework:verify:rest-a | test:satellite-network-decommission |
| 1.94 | 1.94s | framework:verify:rest-a | test:image-prop-wiring |
| 1.91 | 1.91s | framework:verify:fast | skills:typecheck |
| 1.86 | 1.86s | framework:verify:fast | hooks:parity |
| 1.84 | 1.84s | framework:verify:rest-a | test:entity-identity |
| 1.74 | 1.74s | framework:verify:rest-b | test:analytics-selftest-aggregation |
| 1.73 | 1.73s | framework:verify:rest-b | test:migrate-deploy-workers:typecheck |
| 1.69 | 1.69s | framework:verify:rest-a | test:section-required-fields |
| 1.65 | 1.65s | framework:verify:rest-a | test:satellite-tokens |
| 1.50 | 1.50s | framework:verify:rest-a | test:n1-content-source |
| 1.30 | 1.30s | framework:verify:rest-a | test:redirect-continuity |
| 1.22 | 1.22s | framework:verify:rest-a | test:satellite-anatomy |
| 1.17 | 1.17s | framework:verify:rest-a | test:gtm-import-gate |
| 1.07 | 1.07s | framework:verify:rest-a | test:section-content-purity |
| 1.05 | 1.05s | framework:verify:rest-b | test:data-led-pr-campaign |
| 1.04 | 1.04s | framework:verify:rest-a | test:satellite-shutdown-proof |
| 1.03 | 1.03s | framework:verify:rest-b | test:csp-spine |
| 0.99 | 987ms | framework:verify:fast | lint |
| 0.97 | 969ms | framework:verify:rest-a | test:canonical-data-sources |
| 0.78 | 776ms | framework:verify:rest-b | test:sb-lens-meta |
| 0.74 | 741ms | framework:verify:rest-b | test:cast-draft-changelog |
| 0.69 | 688ms | framework:verify:rest-a | test:satellite-network-blueprint |
| 0.56 | 565ms | framework:verify:fast | hooks:typecheck:state-fixtures |
| 0.53 | 527ms | framework:verify:fast | fingerprint:typecheck |
| 0.52 | 522ms | framework:verify:rest-b | test:sb-bootstrap-image-slots |
| 0.50 | 497ms | framework:verify:fast | validators:verify-secret-env-index |
| 0.41 | 409ms | framework:verify:rest-b | test:meta-content-coverage |
| 0.37 | 370ms | framework:verify:rest-a | skills:scan |
| 0.27 | 265ms | framework:verify:rest-a | test:content-quality |
| 0.24 | 238ms | framework:verify:rest-a | validators:verify-motion-vocabulary-fixtures |
| 0.22 | 223ms | framework:verify:rest-a | test:sb-arch-selftests |
| 0.22 | 218ms | framework:verify:rest-a | test:satellite-network-paths |
| 0.21 | 214ms | framework:verify:rest-a | test:audit-design-impeccable |
| 0.20 | 205ms | framework:verify:rest-a | test:integrations |
| 0.20 | 204ms | framework:verify:rest-a | test:provider-discovery |
| 0.20 | 203ms | framework:verify:rest-a | hooks:verify-libraries |
| 0.20 | 200ms | framework:verify:rest-a | test:renderer-colour |
| 0.18 | 184ms | framework:verify:rest-a | test:mockup-prefix |
| 0.16 | 159ms | framework:verify:rest-b | test:sb-offer-reporting |
| 0.16 | 158ms | framework:verify:rest-a | test:sitemap-finalizer |
| 0.14 | 144ms | framework:verify:rest-a | test:variant-plan |
| 0.14 | 142ms | framework:verify:rest-a | validators:verify-render-coverage-fixtures |
| 0.14 | 141ms | framework:verify:rest-a | hooks:verify-mojibake |
| 0.14 | 139ms | framework:verify:rest-a | test:canonical-section-coherence |
| 0.14 | 136ms | framework:verify:rest-a | test:section-traceability |
| 0.14 | 135ms | framework:verify:rest-b | test:cf-workers-setup |
| 0.10 | 103ms | framework:verify:rest-a | test:sb-consent-lifecycle |
| 0.09 | 94ms | framework:verify:rest-a | test:site-url |
| 0.09 | 88ms | framework:verify:rest-a | validators:verify-mockup-coverage-fixtures |
| 0.08 | 78ms | framework:verify:rest-a | test:sitemap-shape |
| 0.08 | 78ms | framework:verify:rest-a | test:token-contrast |
| 0.07 | 75ms | framework:verify:rest-a | test:composition-rules |
| 0.07 | 74ms | framework:verify:rest-a | test:font-delivery |
| 0.07 | 70ms | framework:verify:rest-b | test:cf-domain-purchase |
| 0.07 | 69ms | framework:verify:rest-a | validators:verify-fixtures |
| 0.07 | 67ms | framework:verify:rest-a | validators:verify-image-slot-coverage-fixtures |
| 0.07 | 67ms | framework:verify:rest-b | test:backlink-promotion-smoke |
| 0.07 | 67ms | framework:verify:rest-a | test:sb-route-source |
| 0.06 | 60ms | framework:verify:rest-b | test:offer-import-gate |
| 0.06 | 58ms | framework:verify:rest-a | test:analytics-apply-gate |
| 0.06 | 57ms | framework:verify:rest-b | test:backlink-canonical-pull-fixture |
| 0.06 | 55ms | framework:verify:rest-a | test:nav-closure |
| 0.05 | 51ms | framework:verify:rest-a | test:local-business-coverage |
| 0.05 | 50ms | framework:verify:rest-a | test:schema-conformance |
| 0.05 | 49ms | framework:verify:rest-b | test:backlink-validation-fixtures |
| 0.05 | 47ms | framework:verify:rest-a | test:sb-404-gate |
| 0.04 | 45ms | framework:verify:rest-a | test:network-link-plan |
| 0.04 | 43ms | framework:verify:rest-a | test:mockup-refine |
| 0.04 | 41ms | framework:verify:rest-b | test:sb-pitch-selftests |
| 0.04 | 39ms | framework:verify:rest-a | test:sb-archetype-intent |
| 0.04 | 36ms | framework:verify:rest-a | test:sb-h1-meta |
| 0.03 | 32ms | framework:verify:rest-b | test:backlink-toxicity-spam-kits |
| 0.03 | 31ms | framework:verify:rest-b | test:sb-offer-scoping |
| 0.03 | 31ms | framework:verify:rest-a | integrations:verify |
| 0.03 | 31ms | framework:verify:rest-a | test:schema-version-bumps |
| 0.03 | 29ms | framework:verify:rest-b | test:sb-cf-domain-meta |
| 0.03 | 29ms | framework:verify:rest-b | test:backlink-single-cohort-benchmark |
| 0.03 | 25ms | framework:verify:rest-b | test:backlink-kit-smoke |
| 0.02 | 24ms | framework:verify:rest-a | test:analytics-id-gate |
| 0.02 | 23ms | framework:verify:rest-a | test:satellite-vocabulary-enums |
| 0.02 | 21ms | framework:verify:rest-a | test:nonindexable-archetypes |
| 0.02 | 19ms | framework:verify:rest-b | test:backlink-diff-fixture |
| 0.02 | 19ms | framework:verify:rest-a | test:sb-markdown-leak |
| 0.02 | 18ms | framework:verify:rest-a | test:page-map |
| 0.02 | 17ms | framework:verify:rest-b | test:backlink-disavow-tail-build |
| 0.02 | 16ms | framework:verify:rest-b | test:sb-offer-forms |
| 0.02 | 16ms | framework:verify:rest-b | test:sb-offer-privacy |
| 0.02 | 16ms | framework:verify:rest-b | test:sb-pattern-page-url |
| 0.02 | 16ms | framework:verify:rest-a | test:ahrefs-client |
| 0.02 | 16ms | framework:verify:rest-b | test:journey-diffusion |
| 0.01 | 15ms | framework:verify:rest-a | sections:scan |
| 0.01 | 14ms | framework:verify:rest-a | validators:rule-consistency |
| 0.01 | 14ms | framework:verify:rest-a | test:file-route |
| 0.01 | 13ms | framework:verify:rest-b | test:sb-offer-reservation |
| 0.01 | 11ms | framework:verify:rest-a | test:consent-jurisdiction |
| 0.01 | 11ms | framework:verify:rest-b | test:proper-noun-consistency |
| 0.01 | 9ms | framework:verify:rest-a | validators:verify-repo-paths-fixtures |
| 0.01 | 9ms | framework:verify:rest-a | test:font-inputs |
| 0.01 | 9ms | framework:verify:rest-b | test:stem-sampling |
| 0.01 | 7ms | framework:verify:rest-a | test:report-coverage |
| 0.01 | 7ms | framework:verify:rest-a | test:markdown-field-coverage |
| 0.01 | 7ms | framework:verify:rest-b | test:verify-spec-contracts |
| 0.01 | 6ms | framework:verify:rest-b | test:ecommerce-coverage |
| 0.01 | 6ms | framework:verify:rest-b | test:invariant-adherence |
| 0.01 | 5ms | framework:verify:fast | validators:verify-secret-env |

## Nested compositions (contained, not ranked)

- 1.34s (1.34s): framework:verify:rest-a      | test:motion-coverage                           | test:sb-motion-astro
- 1.13s (1.13s): framework:verify:rest-a      | test:motion-coverage                           | test:sb-motion-pitch
- 0.92s (916ms): framework:verify:rest-a      | test:redirect-continuity                       | test:redirect-continuity:tsc
- 0.38s (378ms): framework:verify:rest-a      | test:redirect-continuity                       | test:redirect-continuity:fixtures
- 0.10s (99ms): framework:verify:rest-a      | test:sitemap-finalizer                         | test:sb-sitemap-finalizer
- 0.07s (74ms): framework:verify:rest-a      | test:sb-arch-selftests                         | test:sb-arch-markdown-fields
- 0.07s (71ms): framework:verify:rest-a      | test:sb-arch-selftests                         | test:sb-arch-motion-mount
- 0.07s (65ms): framework:verify:rest-a      | test:sb-arch-selftests                         | test:sb-arch-head-slot
- 0.06s (56ms): framework:verify:rest-a      | test:sitemap-finalizer                         | test:sb-sitemap-prune
- 0.05s (49ms): framework:verify:rest-b      | test:cf-domain-purchase               | test:cf-domain-purchase:unit
- 0.02s (19ms): framework:verify:rest-b      | test:sb-pitch-selftests               | test:sb-pitch-markdown-leak
- 0.02s (19ms): framework:verify:rest-b      | test:sb-pitch-selftests               | test:sb-pitch-motion-mount
- 0.02s (18ms): framework:verify:rest-b      | test:cf-domain-purchase               | test:cf-domain-purchase:fixtures
- 0.01s (11ms): framework:verify:rest-a      | test:sb-arch-selftests                         | test:sb-scan-helpers
