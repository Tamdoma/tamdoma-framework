# Audit repairs (#307, #308, #309)

## Question

### Q1 (#307)

Is `lighthouse_sample_size_per_site` a minimum (sample = max(config, page kinds present)) or a hard budget the audit must respect even when it is below the page-kind count?

### Q2 (#308)

Which signal exempts a page from the Lighthouse seo floor: the sitemap `noindex` flag (planner intent), the rendered robots meta, or something else, and do other floors stay?

### Q3 (#309)

How does the audit's identity re-derivation get its geography: the shared effective-site rule the writer uses, or a local fix of region only?

### Carries

- Whole-config hash binding (see [overlap-threshold](overlap-threshold.md) Carries): fixes must work without editing an in-flight config.
- Prior decision Q10: one page per emitted kind is captured for review (`issues/chart/satellite-network-simplify/forks/quality-proof.md` Taken Q10).
- Standing design: writer and checker share one rule definition.
- Autopilot: A answers, recorded as A's pick.

## Findings

- #307: preflight refuses `(config || 0) < pageKindCount` (`audit-core.ts:364-365`); sampler takes every kind first, then `slice(0, config || required.length)` (`:892-905`), so a config below the kind count truncates kinds. Schema default 5 (`satellite-network-config.schema.json:827-831`); fixtures use 8 (`run-fixtures.ts:451`).
- #308: `checkLighthouse` (`audit-core.ts:1292-1302`) applies every floor to every sampled page with no exemption. The renderer writes the robots meta from the sitemap flag (`dev-render-satellite/scripts/render-page.ts:50,448`; sitemap schema `arch-differentiate-satellite-anatomy/data/sitemap.schema.json:125,168`). The audit's `SitemapDocument` type (`audit-core.ts:191-193`) does not read `noindex` yet; `pageKindEntries` (`:868-890`) reads the sitemap.
- #309: audit builds `{ city: site.target_city, region: site.region }` (`audit-core.ts:1683`). The writer's draws use `effectivePreviewSite` + `siteGeographyOf` (`_shared/scripts/site-draws.ts:145-159`): override `target_city` from `per_site_overrides`, region via `siteRegion`. So the audit also diverges on overridden target_city, not only region (A, inspected 2026-10-19; B asked for this to be verified, R1).
- Lighthouse is not installed on this machine (`which lighthouse` empty, 2026-10-19); `runLighthouse` (`:1614-1620`) shells `lighthouse`; the audit accepts recorded output via `LIGHTHOUSE_TEST_RECORDED_OUTPUT`.

## Taken
- 2026-10-19, A's pick under autopilot, not operator words: `1a 2a 3a`; split one issue, one leaf (A,B).
  - Q1 1a: sample size is a minimum. Home plus one page per emitted kind, then deterministic extras up to the configured count, capped by available pages; the preflight refusal at `audit-core.ts:364-365` is removed; every consumer of `sampledPageFiles` sees the same sample (B). Rejected: hard budget (drops required kinds, contradicts Q10); raising the default (strands in-flight configs).
  - Q2 2a: the sitemap `noindex` flag exempts only the seo floor; every other floor stays; a flagged page must render the robots noindex meta and fails if it does not; a page with the meta but no flag fails the seo floor as today (B); the flag is looked up by the same slug the drift check uses (A). Rejected: rendered meta alone (accidental noindex passes); lower global floor (weakens every page). Proof: real Lighthouse 12.8.2 run below.
  - Q3 3a: one shared effective-site rule (per_site_overrides target_city, inherited region) consumed by the planner (`network-plan.ts:183` copy), the draws (`site-draws.ts:145` copy) and `identityBindingFor`. Rejected: region-only fix (overridden city still mismatches; second rule copy). Tests assert expected bindings independently for inherited region, explicit region, overridden city and tampering (B).
  - Standing dissent: none.

## Proof: Lighthouse on noindex vs indexable page

- Command: `CHROME_PATH=/usr/bin/chromium lighthouse <url> --output=json --quiet '--chrome-flags=--headless --disable-crash-reporter'` (the `runLighthouse` command form, `audit-core.ts:1620`), pages served by `python3 -m http.server` on 127.0.0.1.
- Inputs: two minimal pages, identical except the robots meta, kept at `issues/chart/satellite-audit-blockers/proofs/lighthouse-site/`.
- Identity: local OS user ivan, no account.
- Version: Lighthouse 12.8.2 (npm, installed in a scratch dir), Chromium at /usr/bin/chromium.
- Date: 2026-10-19.
- Result: indexable page scored performance, accessibility, best-practices and seo all 1.0, with is-crawlable 1. The noindex page scored seo 0.63 with is-crawlable 0, and every other category 1.0. Recordings: `proofs/lighthouse-12.8.2-indexable.json`, `proofs/lighthouse-12.8.2-noindex.json`.
- Cleanup: the server was stopped (port 8765 closed, checked with `ss`) and the scratch install was deleted.
- Limits: this machine has no Lighthouse or exiftool on PATH, so the leaf proves gate logic by replaying these recordings through `LIGHTHOUSE_TEST_RECORDED_OUTPUT`. It does not prove scores for real satellite pages.
