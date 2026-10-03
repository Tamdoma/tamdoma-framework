# W3-U8 wiring-applied: package.json proposals -> package.json

## Per-proposal outcomes

### pkg-proposals-mockup.md (W1-U1)
- none proposed (test:variant-plan already edited by the unit) — nothing to apply.

### pkg-proposals-wsc.md (W1-U2)
- add test:data-led-pr-campaign — APPLIED; script added, wired into framework:verify:core after test:content-prep-live-plan (all P2 verdicts keep, D8 default).

### pkg-proposals-arch.md (W1-U3)
- add test:offer-import-gate — APPLIED; wired after test:analytics-apply-gate.
- add test:offer-tracking — APPLIED (script added; verified green: bun run test:offer-tracking, exit 0), DECLINED for chain membership: Playwright browser check (chromium, ~40-80 s); repo convention keeps Playwright-dependent suites ad-hoc (test:e2e:* pattern, AREA.md formspark precedent), not in framework:verify:core.
- add test:analytics-selftest-aggregation — APPLIED; wired after test:offer-import-gate.

### pkg-proposals-tcq.md (W2-U4)
- add test:meta-content-coverage — APPLIED; wired after test:report-coverage.
- optional remove test:report-coverage from chain — DECLINED: proposal itself marks removal "not required"; rewritten check stays green, D8 keep-wired default applies.

### pkg-proposals-design.md (W2-U5)
- add test:ecommerce-coverage — APPLIED; wired after test:local-business-coverage (proposal's suggested position).
- chain membership for test:stem-sampling — APPLIED; wired after test:ecommerce-coverage, following test:local-business-coverage as proposed.
- verify-satellite-tokens.mjs — no action: consumed via verification-gates.json + verification-gates.test.ts; correctly not proposed.

### pkg-proposals-audit.md (W2-U6)
- add test:backlink-kit-smoke — APPLIED (script added), DECLINED for chain membership: proposal itself flags it as an operator-level ad-hoc check (run after editing kit entries per kit/INDEX.md), same class as Playwright e2e scripts.
- add test:backlink-canonical-pull-fixture — APPLIED; wired after test:ahrefs-client.
- add test:backlink-diff-fixture — APPLIED; wired in the same backlink block.
- add test:backlink-disavow-tail-build — APPLIED; wired in the same backlink block.
- add test:backlink-single-cohort-benchmark — APPLIED; wired in the same backlink block.
- add test:backlink-toxicity-spam-kits — APPLIED; wired in the same backlink block.
- add test:backlink-validation-fixtures — APPLIED; wired in the same backlink block.
- add test:backlink-promotion-smoke — APPLIED; wired in the same backlink block.

### pkg-proposals-admin.md (W3-U7)
- none proposed — nothing to apply.

## framework:verify:core membership map (before -> after)

74 members before, 87 after. No removals, no renames; 13 members added.

- 1-21 unchanged: hooks:verify:core .. test:ahrefs-client
- +22 test:backlink-canonical-pull-fixture (new)
- +23 test:backlink-diff-fixture (new)
- +24 test:backlink-disavow-tail-build (new)
- +25 test:backlink-single-cohort-benchmark (new)
- +26 test:backlink-toxicity-spam-kits (new)
- +27 test:backlink-validation-fixtures (new)
- +28 test:backlink-promotion-smoke (new)
- 22->29 test:index-urls-runner
- 23->30 test:content-quality
- 24->31 test:report-coverage
- +32 test:meta-content-coverage (new)
- 25->33 test:redirect-continuity
- 26->34 test:local-business-coverage
- +35 test:ecommerce-coverage (new)
- +36 test:stem-sampling (newly wired; script existed)
- 27->37 test:markdown-field-coverage
- 28->38 test:canonical-section-coherence
- 29->39 test:composition-rules
- 30->40 test:section-required-fields
- 31->41 test:section-content-purity
- 32->42 test:canonical-data-sources
- 33->43 test:n1-content-source
- 34->44 test:analytics-id-gate
- 35->45 test:gtm-import-gate
- 36->46 test:analytics-apply-gate
- +47 test:offer-import-gate (new)
- +48 test:analytics-selftest-aggregation (new)
- 37->49 test:consent-jurisdiction
- 38-62->50-74 unchanged: test:schema-conformance .. test:content-prep-live-plan (63 test:content-prep-live-plan -> 75)
- +76 test:data-led-pr-campaign (new)
- 64-74->77-87 unchanged: test:satellite-vocabulary-enums .. test:satellite-shutdown-proof

Scripts added but intentionally not chained (ad-hoc per proposal/convention): test:offer-tracking, test:backlink-kit-smoke.
