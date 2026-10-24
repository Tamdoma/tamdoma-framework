# Review A — network-build-audit-repairs

Base `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`, reviewed head `85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`. Debate: no (direct synthesis); `learnings/LESSONS.md` not review input.

## Traced findings

- **D1 resolution**: `resolveOverlapThreshold` (audit-core.ts ~322) — finite number → `config`; exact `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` → `satelliteConfigSchemaDefault` → `{value, source:'schema_default', sourceVersion: schemaId}`; anything else (missing, non-numeric, non-finite) halts `THRESHOLDS_NOT_CALIBRATED`. `resolvePreflight` excludes the overlap field from the marker filter and calls the resolver once for validation. Correct per D1.
- **D2 provenance**: pairwise overlap row records `threshold_source`/`threshold_source_version`; dom/jaccard rows record `'config'`; `design_system_uniqueness` omits it (threshold hardcoded 0, not config-sourced). Plan text said "required on every pairwise item" — schema `allOf` requires it only on `cross_site_content_overlap` rows, and emitting `'config'` for the hardcoded design threshold would be false provenance. Criterion (overlap provenance, default-policy visibility) met; the omission is recorded in the report. Not a defect.
- **D3 sampling**: `Math.max(configured || 0, required.length)`; required = home + first entry per kind; extras sha256-sorted. `LIGHTHOUSE_SAMPLE_TOO_SMALL` removed; check-lighthouse.md/quickref.md updated. Correct.
- **D4 noindex**: flag read off `SitemapDocument.pages[].noindex`; `checkLighthouse` exempts `seo` only for flagged slugs and halts `LIGHTHOUSE_NOINDEX_META_MISSING` on a sampled flagged page without the literal `<meta name="robots" content="noindex">`. Realistic source confirmed: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:689` writes `noindex: true` for `thank_you` pages and `dev-render-satellite/scripts/render-page.ts:448` emits exactly that meta string, so flag+meta is a real reachable path (meta check only spans sampled pages, matching Lighthouse scope).
- **D5 geography**: `effectiveSiteGeography`/`siteOverrideFor` in `pool-paths.ts` returns `{city: override?.target_city ?? site.target_city, region: siteRegion(site, network.region), country}`; consumed by `network-plan.effectiveSite`, `site-draws.effectivePreviewSite`, `identityBindingFor`. `identityBindingFor` now guards `geography.region` instead of blindly casting `site.region` (the base-tree crash). `AuditConfig.per_site_overrides` added; planner/draws keep their own `site_type` resolution. Correct.
- **Test changes**: `THRESHOLDS_NOT_CALIBRATED` case retargeted to `url_slug_jaccard` (halts preserved where designed); `LIGHTHOUSE_SAMPLE_TOO_SMALL` case replaced by the minimum-sample case; 5 new cases. The sample-minimum case uses a `recordSample` helper plus a direct `sampledPageFiles(resolve(filled))` call because extras order depends on absolute temp paths — recorded as a proof-command correction in the report; the recorded list is still asserted against the sampler's output, and removing the fill slice would red via `LIGHTHOUSE_SAMPLE_DRIFT`. Acceptable equivalence.
- **AREA/doc check**: quickref + 3 subroutine docs updated to match (marker resolution, noindex exemption, halt tables). `LIGHTHOUSE_SAMPLE_TOO_SMALL` no longer referenced anywhere. No dead pointers found in the diff.

## Verification evidence

- `check green-shipped-overlap-policy: 0`, `check green-marker-resolves: 0`, `check green-overlap-invalid-halts: 0`, `check green-explicit-threshold: 0`, `check green-thresholds-marker: 0`, `check green-sample-minimum-4: 0`, `check green-noindex-seo-2: 0`, `check green-identity-geography-2: 0` — all logs under `leaf/implementation/check-*.log`.
- Regressions: `check audit-fixtures-full: 0`, `check audit-bun-test: 0` (30), `check plan-suite: 0` (174), `check satellite-network-suite: 0` (78), `check fixture-network: 0`.
- `verify leaf 85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c: green` (check-cheap-1792445756554-699297.log).
- Red-first: tests committed at `919a3cf01` before product code; plan.md red-run record shows all seven new/retargeted cases red at base.

## Verdict

`ready` — all five done-criteria proven green on head, no defects found.
