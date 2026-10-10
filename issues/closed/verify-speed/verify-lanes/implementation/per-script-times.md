# Per-script times, slowest first (run 2, complete record)

Source: `full-verify.log` (run 2, 2026-10-08, leaf head `3d66c040b`, exit 0). Extraction: top-level `Done in` lines per lane member (rest members, the four heavy lanes, fast members), parsed to seconds, sorted descending. Nested `bun run` compositions print extra sub-`Done` lines contained in the outer script time; listed separately below, not ranked. Run 1 key numbers stay in `report.md`; its raw log is `full-verify-run1-superseded.log`.

| secs | raw | lane | script |
|---:|---|---|---|
| 521.11 | 521.11undefined | test:render-satellite | test:render-satellite (lane) |
| 503.43 | 503.43undefined | test:variant-review | test:variant-review (lane) |
| 439.50 | 439.50undefined | test:cf-workers-deploy | test:cf-workers-deploy (lane) |
| 148.79 | 148.79undefined | fast | hooks:selftest |
| 135.67 | 135.67undefined | test:audit-satellite-network | test:audit-satellite-network (lane) |
| 51.75 | 51.75undefined | rest | test:variant-parity |
| 51.48 | 51.48undefined | rest | test:e2e:emdash-kit |
| 37.44 | 37.44undefined | rest | test:offer-tracking |
| 34.26 | 34.26undefined | rest | test:lens-connector |
| 26.24 | 26.24undefined | rest | test:satellite-network |
| 25.78 | 25.78undefined | rest | test:mpa-navigation |
| 23.11 | 23.11undefined | rest | test:satellite-content |
| 23.03 | 23.03undefined | rest | test:satellite-ledger-concurrency |
| 22.51 | 22.51undefined | rest | test:version-migration |
| 21.33 | 21.33undefined | rest | test:sb-runner-reporting |
| 20.81 | 20.81undefined | rest | test:cast-satellite-status-report |
| 20.53 | 20.53undefined | rest | test:factory-update |
| 13.08 | 13.08undefined | rest | test:satellite-network-plan |
| 13.02 | 13.02undefined | rest | test:index-urls-runner |
| 10.84 | 10.84undefined | rest | test:cf-pages-deploy |
| 10.81 | 10.81undefined | rest | test:script-execution-gate |
| 8.01 | 8.01undefined | rest | test:renderer-expectations |
| 6.69 | 6.69undefined | rest | test:emdash-kit |
| 6.65 | 6.65undefined | rest | test:sb-mpa-meta |
| 5.60 | 5.60undefined | fast | contracts:verify |
| 5.36 | 5.36undefined | rest | test:lead-trigger |
| 5.08 | 5.08undefined | rest | test:satellite-fixture-network |
| 4.22 | 4.22undefined | rest | test:ahrefs-env-runner |
| 3.67 | 3.67undefined | rest | test:drip-cadence |
| 3.55 | 3.55undefined | rest | test:satellite-update-discard |
| 2.38 | 2.38undefined | rest | test:extract-template-family |
| 1.97 | 1.97undefined | rest | test:entity-identity |
| 1.89 | 1.89undefined | fast | skills:typecheck |
| 1.86 | 1.86undefined | fast | hooks:parity |
| 1.77 | 1.77undefined | rest | test:satellite-network-decommission |
| 1.76 | 1.76undefined | fast | hooks:typecheck |
| 1.64 | 1.64undefined | rest | test:analytics-selftest-aggregation |
| 1.52 | 1.52undefined | rest | test:section-required-fields |
| 1.42 | 1.42undefined | rest | test:image-prop-wiring |
| 1.40 | 1.40undefined | rest | test:motion-coverage |
| 1.26 | 1.26undefined | rest | test:n1-content-source |
| 1.17 | 1.17undefined | rest | test:satellite-shutdown-proof |
| 1.11 | 1.11undefined | rest | test:gtm-import-gate |
| 1.05 | 1.05undefined | rest | test:satellite-anatomy |
| 1.04 | 1.04undefined | rest | test:satellite-tokens |
| 1.03 | 1.03undefined | rest | test:data-led-pr-campaign |
| 1.00 | 1.00undefined | rest | test:migrate-deploy-workers:typecheck |
| 0.97 | 972undefined | rest | test:section-content-purity |
| 0.94 | 940undefined | rest | test:content-prep-live-plan |
| 0.84 | 841undefined | rest | test:csp-spine |
| 0.82 | 818undefined | rest | test:redirect-continuity |
| 0.78 | 776undefined | rest | test:canonical-data-sources |
| 0.73 | 732undefined | fast | lint |
| 0.72 | 719undefined | rest | test:cast-draft-changelog |
| 0.70 | 705undefined | rest | test:sb-lens-meta |
| 0.52 | 520undefined | fast | hooks:typecheck:state-fixtures |
| 0.51 | 512undefined | fast | validators:verify-secret-env-index |
| 0.48 | 485undefined | fast | fingerprint:typecheck |
| 0.41 | 412undefined | rest | test:satellite-network-blueprint |
| 0.41 | 407undefined | rest | test:meta-content-coverage |
| 0.33 | 333undefined | rest | test:sb-bootstrap-image-slots |
| 0.27 | 273undefined | rest | skills:scan |
| 0.23 | 225undefined | rest | test:content-quality |
| 0.21 | 213undefined | rest | test:renderer-colour |
| 0.21 | 213undefined | rest | test:sb-arch-selftests |
| 0.19 | 187undefined | rest | test:integrations |
| 0.18 | 184undefined | rest | test:provider-discovery |
| 0.17 | 165undefined | rest | test:audit-design-impeccable |
| 0.16 | 159undefined | rest | test:satellite-network-paths |
| 0.15 | 148undefined | rest | validators:verify-motion-vocabulary-fixtures |
| 0.14 | 139undefined | rest | test:canonical-section-coherence |
| 0.14 | 135undefined | rest | hooks:verify-libraries |
| 0.13 | 129undefined | rest | test:sb-offer-reporting |
| 0.13 | 127undefined | rest | test:mockup-prefix |
| 0.13 | 127undefined | rest | test:variant-plan |
| 0.12 | 120undefined | rest | test:sitemap-finalizer |
| 0.11 | 106undefined | rest | validators:verify-render-coverage-fixtures |
| 0.10 | 102undefined | rest | test:sb-consent-lifecycle |
| 0.09 | 89undefined | rest | test:satellite-ledger-instructions |
| 0.09 | 88undefined | rest | validators:verify-mockup-coverage-fixtures |
| 0.09 | 88undefined | rest | test:section-traceability |
| 0.09 | 86undefined | rest | test:cf-workers-setup |
| 0.08 | 81undefined | rest | test:composition-rules |
| 0.08 | 78undefined | rest | test:font-delivery |
| 0.07 | 73undefined | rest | test:site-url |
| 0.06 | 63undefined | rest | hooks:verify-mojibake |
| 0.06 | 63undefined | rest | test:backlink-promotion-smoke |
| 0.06 | 62undefined | rest | test:sb-route-source |
| 0.06 | 62undefined | rest | test:offer-import-gate |
| 0.06 | 59undefined | rest | test:cf-domain-purchase |
| 0.06 | 57undefined | rest | test:analytics-apply-gate |
| 0.06 | 56undefined | rest | test:sitemap-shape |
| 0.05 | 54undefined | rest | validators:verify-fixtures |
| 0.05 | 52undefined | rest | test:token-contrast |
| 0.05 | 50undefined | rest | test:backlink-canonical-pull-fixture |
| 0.05 | 49undefined | rest | test:network-link-plan |
| 0.04 | 45undefined | rest | test:nav-closure |
| 0.04 | 44undefined | rest | test:schema-conformance |
| 0.04 | 44undefined | rest | test:sb-h1-meta |
| 0.04 | 44undefined | rest | test:backlink-validation-fixtures |
| 0.04 | 43undefined | rest | test:local-business-coverage |
| 0.04 | 43undefined | rest | test:sb-404-gate |
| 0.04 | 41undefined | rest | test:sb-archetype-intent |
| 0.04 | 38undefined | rest | validators:verify-image-slot-coverage-fixtures |
| 0.04 | 35undefined | rest | test:sb-pitch-selftests |
| 0.03 | 33undefined | rest | test:satellite-ledger-write-paths |
| 0.03 | 32undefined | rest | test:sb-cf-domain-meta |
| 0.03 | 30undefined | rest | test:backlink-toxicity-spam-kits |
| 0.03 | 29undefined | rest | integrations:verify |
| 0.03 | 27undefined | rest | test:analytics-id-gate |
| 0.03 | 27undefined | rest | test:backlink-single-cohort-benchmark |
| 0.03 | 27undefined | rest | test:backlink-kit-smoke |
| 0.03 | 26undefined | rest | test:mockup-refine |
| 0.03 | 26undefined | rest | test:sb-offer-scoping |
| 0.02 | 24undefined | rest | test:schema-version-bumps |
| 0.02 | 22undefined | rest | test:nonindexable-archetypes |
| 0.02 | 22undefined | rest | test:satellite-vocabulary-enums |
| 0.02 | 21undefined | rest | test:page-map |
| 0.02 | 21undefined | rest | test:backlink-diff-fixture |
| 0.02 | 19undefined | rest | test:sb-markdown-leak |
| 0.02 | 19undefined | rest | test:sb-offer-forms |
| 0.02 | 17undefined | rest | test:ahrefs-client |
| 0.02 | 17undefined | rest | test:sb-offer-privacy |
| 0.01 | 15undefined | rest | test:backlink-disavow-tail-build |
| 0.01 | 14undefined | rest | test:sb-offer-reservation |
| 0.01 | 14undefined | rest | test:journey-diffusion |
| 0.01 | 13undefined | rest | validators:rule-consistency |
| 0.01 | 11undefined | rest | sections:scan |
| 0.01 | 10undefined | rest | test:consent-jurisdiction |
| 0.01 | 10undefined | rest | test:sb-pattern-page-url |
| 0.01 | 9undefined | rest | test:file-route |
| 0.01 | 9undefined | rest | test:stem-sampling |
| 0.01 | 9undefined | rest | test:proper-noun-consistency |
| 0.01 | 7undefined | rest | test:font-inputs |
| 0.01 | 7undefined | rest | test:ecommerce-coverage |
| 0.01 | 7undefined | rest | test:verify-spec-contracts |
| 0.01 | 6undefined | fast | validators:verify-secret-env |
| 0.01 | 6undefined | rest | validators:verify-repo-paths-fixtures |
| 0.01 | 6undefined | rest | test:markdown-field-coverage |
| 0.01 | 5undefined | rest | test:report-coverage |
| 0.01 | 5undefined | rest | test:invariant-adherence |

## Nested sub-runs (14 lines, contained in outer times)

- test:motion-coverage > test:sb-motion-astro 748undefined
- test:motion-coverage > test:sb-motion-pitch 644undefined
- test:redirect-continuity > test:redirect-continuity:tsc 621undefined
- test:redirect-continuity > test:redirect-continuity:fixtures 194undefined
- test:sitemap-finalizer > test:sb-sitemap-finalizer 84undefined
- test:sitemap-finalizer > test:sb-sitemap-prune 32undefined
- test:sb-arch-selftests > test:sb-arch-markdown-fields 67undefined
- test:sb-arch-selftests > test:sb-arch-head-slot 68undefined
- test:sb-arch-selftests > test:sb-arch-motion-mount 69undefined
- test:sb-arch-selftests > test:sb-scan-helpers 8undefined
- test:sb-pitch-selftests > test:sb-pitch-markdown-leak 18undefined
- test:sb-pitch-selftests > test:sb-pitch-motion-mount 15undefined
- test:cf-domain-purchase > test:cf-domain-purchase:fixtures 17undefined
- test:cf-domain-purchase > test:cf-domain-purchase:unit 39undefined
