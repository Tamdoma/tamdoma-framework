# Plan: network-build-audit-repairs

Debate off (`debate: no`); synthesized directly from brief and locked design.

## Read first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `resolvePreflight` (349-365), `pageKindEntries` (868-890), `sampledPageFiles` (892-905), `checkLighthouse` (1292-1302), `runLighthouse` (1614-1637), `identityBindingFor` (1674-1689), `pairwiseResults`/`pair` (1852-1867).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `writeBaseConfig` (435), `makeSite`/`writeSiteDist`/`writeLighthouseFixture` (505-648), `writeRendererArtifacts` (700-733), `perSiteHandoff`/`networkHandoff`/`expectHalt`/`lighthouseRecorded` (1136-1345), existing cases at 1527-1642, 2660-2720, 3260.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `cross_site_content_overlap_threshold` (721-733), `_schema_version` const `0.6.0`.
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config{,.local-qa}.example.json` — marker at :164 / :142.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `satelliteConfigValidator` (250-262), `SatelliteNetworkConfig` (97-137).
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` — `siteGeography` (73-81), `siteRegion` (69-71), `SiteGeography`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `effectiveSite` (183-196); `.claude/skills/_shared/scripts/site-draws.ts` — `effectivePreviewSite`/`siteGeographyOf` (145-159).
- `.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json` — pairwise item (18-39).
- `.claude/skills/test-audit-satellite-network/kit/quickref.md`, `subroutines/validation/{preflight,check-lighthouse,network-content-overlap-pairwise}.md`.
- Recorded Lighthouse output: `issues/chart/satellite-audit-blockers/proofs/lighthouse-12.8.2-noindex.json` (copied into `test/fixtures/` because `issues/` is gitignored).
- `learnings/LESSONS.md` relevant: 2026-09-13 `bun test` needs `./` prefix; fixture runs use `bun ./.claude/.../run-fixtures.ts --only <substr>`.

## Decisions

- D1 — One default definition: schema `properties.cross_site_content_overlap_threshold.default` becomes `0.3` (`oneOf` still accepts the marker). Both shipped examples carry `0.3`. `satellite-ledger.ts` exports `satelliteConfigSchemaDefault(field: string): unknown` reading `../schemas/satellite-network-config.schema.json` file-relative (same pattern as `satelliteConfigValidator`). `audit-core` gains `resolveOverlapThreshold(config): { value: number; source: 'config' | 'schema_default'; sourceVersion?: string }`: a finite number returns `{ source: 'config' }`; the exact string `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` resolves `{ value, source: 'schema_default', sourceVersion: <schema $id> }` (schema-read value must be a finite number); `undefined` and every other value throw `AuditHalt('THRESHOLDS_NOT_CALIBRATED', 'cross_site_content_overlap_threshold')`. `resolvePreflight` drops the overlap field from the marker check (kept for `url_slug_jaccard_threshold`, `dom_structural_similarity_threshold`) and calls `resolveOverlapThreshold` instead, so marker/non-numeric/missing behavior is identical in every mode. `pairwiseResults` uses `resolveOverlapThreshold(config)` for the overlap `pair`.
- D2 — Provenance in `network-comparison.json`: pairwise item gains required `threshold_source: 'config' | 'schema_default'` and optional `threshold_source_version` (schema `$id`, present when `threshold_source` is `schema_default`). `data/network-comparison.schema.json` `_schema_version` const bumps `2.0.0` → `2.1.0` and `runNetworkComparisonStrict` writes `2.1.0`. Only the `cross_site_content_overlap` metric carries source info; the other three pairs write `threshold_source: 'config'` and never `threshold_source_version`.
- D3 — `lighthouse_sample_size_per_site` is a minimum: `sampledPageFiles` computes `required` (home + first entry per kind), then appends remaining entries (sha256-sorted) up to `Math.max(configured || required.length, required.length)`; slice caps at available pages. The `LIGHTHOUSE_SAMPLE_TOO_SMALL` halt and its `pageKindEntries` count are removed from `resolvePreflight`. Consumers verified to accept a longer list: `checkLighthouse` (sample vs recorded drift compare), `runLighthouse` (iterates), `checkRenderedContrast`/`expectedContrastPages`/`assertContrastSample` (same list), `workflow/scripts/run-satellite-{live,update}-replay.ts` and `workspaces/seo/satellite-network/test/run-fixture-network.ts` (iterate).
- D4 — `noindex` exemption authority is the sitemap flag only: `SitemapDocument.pages` gains `noindex?: boolean`; `pageKindEntries` returns `noindex` (html-fallback entries get `undefined`, never exempt). `checkLighthouse` builds `noindexBySlug` keyed by `slugForHtml(dist, entry.file_path)` (the drift-check slug). For a flagged sampled page, the rendered file must contain `<meta name="robots" content="noindex">` (renderer emits exactly this at `render-page.ts:448`); a flagged page without it halts `LIGHTHOUSE_NOINDEX_META_MISSING` naming the slug. A flagged page skips only the `seo` floor; every other floor still applies. A page with the meta but no flag keeps the seo floor (`LIGHTHOUSE_FLOOR_FAILED`).
- D5 — One effective-site geography rule in `pool-paths.ts`: new exported `siteOverrideFor(config, siteId)` (per_site_overrides lookup, `undefined` when absent) and `effectiveSiteGeography(config, siteId): SiteGeography` = `{ city: override.target_city ?? site.target_city, region: siteRegion(site, config.geography.region), country: config.geography.country }`, throwing `Error('PLAN_SITE_NOT_IN_CONFIG: ' + siteId)` on unknown site. `config` param types are structural (`sites`, `geography`, `per_site_overrides?`) so `SatelliteNetworkConfig`, `PlanConfigFull` and `AuditConfig` all satisfy it. `network-plan.ts` `effectiveSite` takes `target_city`/`region` from it; `site-draws.ts` `effectivePreviewSite`/`siteGeographyOf` consume it; `identityBindingFor` derives `{ city, region, country }` from it (keeping its `IDENTITY_BINDING_MISMATCH` wrap when site/geography/persona unavailable). `AuditConfig` gains `per_site_overrides?: Array<{ site_id: string; overrides?: { target_city?: string } }>`. `build-pools.ts`/`prepare-briefs.ts` keep their copies — outside this leaf's owned surface.
- D6 — Tests keep independent expected values: `writeRendererArtifacts` mirrors the rule with literals (`options.city ?? override?.target_city ?? site?.target_city`, `options.region ?? site?.region ?? config.geography?.region`); the identity case also asserts `schema.json._identity_binding_hash` equals a hand-computed `identityBindingHash(null, 'persona-site-3', { city: 'Flagstaff', region: 'WA', country: 'US' }, siteSeed(configHash, 'site-3'))`. The noindex proof uses the committed raw Lighthouse 12.8.2 JSON transformed through the same `score()` rounding (seo 0.63 → 63); it is never hand-tuned.
- D7 — Fixture-runner edits: `SiteOptions` gains `sitemapNoindex?: string[]` (sitemap row flag, by page slug) and `noindexMeta?: string[]` (inject `<meta name="robots" content="noindex">` before `</head>`); `writeBaseConfig` supports `per_site_overrides` via spread. Existing `THRESHOLDS_NOT_CALIBRATED` case retargets to `url_slug_jaccard_threshold`; `LIGHTHOUSE_SAMPLE_TOO_SMALL` case is replaced by a passing minimum-coverage case; `content overlap is text-sensitive` gains `threshold_source === 'config'` assertions.
- D8 — Docs updated in the same change: `kit/quickref.md` (Calibration Halt Workflow, Threshold Reference row for overlap = `0.3` default policy, halt table: drop `LIGHTHOUSE_SAMPLE_TOO_SMALL`, add `LIGHTHOUSE_NOINDEX_META_MISSING`), `subroutines/validation/preflight.md` (marker resolves for overlap; still halts for other fields/missing/non-numeric), `check-lighthouse.md` (sample is a minimum; noindex flag exempts seo floor only when meta renders; halt list updated), `network-content-overlap-pairwise.md` (marker resolution + provenance fields).
- D9 — Serial-solo run: every unit touches `audit-core.ts` or must land before it; each wave holds one unit, so per implement-issue's rule slot A implements the plan with no workers.

## Open-for-the-plan answers

- "How the audit reads the schema default": `satelliteConfigSchemaDefault` in `satellite-ledger.ts` (the existing config-schema reader home) — D1.
- "Every caller of `sampledPageFiles`": listed in D3; all iterate or compare the same list.
- "Which module owns the single rule": `pool-paths.ts` (`effectiveSiteGeography` + `siteOverrideFor`) — D5.

## Units (serial-solo: one unit per wave)

### Wave 1 — U1 `schema-default`
Owns: `schemas/satellite-network-config.schema.json`, `examples/satellite-network-config.example.json`, `examples/satellite-network-config.local-qa.example.json`, `workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`satelliteConfigSchemaDefault` export).
Depends on: none.

### Wave 2 — U2 `audit-repairs`
Owns: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `data/network-comparison.schema.json`, `workspaces/seo/satellite-network/lib/pool-paths.ts`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/skills/_shared/scripts/site-draws.ts`, `kit/quickref.md`, `subroutines/validation/{preflight,check-lighthouse,network-content-overlap-pairwise}.md`.
Depends on: U1 (schema default + reader must exist at runtime).
Shared test resource: none (fixture runner is committed at plan time, before product code).

Doc checklist: `kit/quickref.md`, `subroutines/validation/preflight.md`, `check-lighthouse.md`, `network-content-overlap-pairwise.md` (one line each above). No agent docs, SKILL.md or hooks docs affected.

## Criterion → proof map

All proof commands run in the leaf worktree via `akrogon run-check --name <label> -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only '<substr>'` (runner exists at AKROGON_BASE; `--only` filters case names). Size: seconds each. Rerun trigger: any change under the unit's owned paths or to the fixture runner.

### Criterion 1 (marker → 0.3, provenance, shipped defaults, halt preserved)
- `T1a 'shipped overlap policy is 0.3'` (new): reads schema default and both examples; observes the literal 0.3.
- `T1b 'overlap marker passes per-site'` (new): `writeBaseConfig` marker, `runPerSite` completes without `THRESHOLDS_NOT_CALIBRATED`.
- `T1c 'overlap marker resolves to schema default with provenance'` (new): near-copy pair → `overall_status 'blocked'`, overlap pair `status 'fail'`, `threshold 0.3`, `threshold_source 'schema_default'`, `threshold_source_version` = schema `$id`; distinct pair → `'pass'`. Boundary: real `runNetworkComparison` + `postAudit` schema validation, catching a provenance field the schema rejects.
- `T1d 'explicit overlap threshold is used as configured'`: existing `content overlap is text-sensitive` case plus `threshold === 0.3 && threshold_source === 'config'` assertions.
- `T1e 'overlap threshold missing or non-numeric halts'` (new): `THRESHOLDS_NOT_CALIBRATED` on `'soon'` and on the field deleted; existing `THRESHOLDS_NOT_CALIBRATED` case retargeted to `url_slug_jaccard_threshold` keeps marker-halt coverage for other fields.

### Criterion 2 (sample size is a minimum)
- `T2 'lighthouse sample is a minimum over page kinds'` (new, replaces `LIGHTHOUSE_SAMPLE_TOO_SMALL` expectHalt): 7 pages, 5 kinds (`home, service, service, article, article, topic_cluster, geo_cluster`), `lighthouse_sample_size_per_site: 3` → passes; recorded list proves exact sample `[index, page-2, page-4, page-6, page-7]`. Second leg: 3 kinds, size 6 → required 3 + sha256-ordered extras up to 6; third leg: size above page count → capped at all pages. `LIGHTHOUSE_SAMPLE_DRIFT` on a wrong recorded list is what fails if any consumer sees a different list (checked implicitly: contrast fixture derives from the same recorded paths in `perSiteHandoff`).

### Criterion 3 (noindex seo exemption)
- `T3 'sitemap noindex flag exempts only the seo floor'` (new): sitemap `noindex: true` on `page-2` + rendered meta; recorded output built from committed `test/fixtures/lighthouse-12.8.2-noindex.json` (Lighthouse 12.8.2, 2026-10-19, `runLighthouse` command form, raw at `issues/chart/satellite-audit-blockers/proofs/`). seo 63 passes while `page-2` with performance 60 halts `LIGHTHOUSE_FLOOR_FAILED` naming `page-2:performance`; flagged page with meta removed halts `LIGHTHOUSE_NOINDEX_META_MISSING`; meta present without flag halts `LIGHTHOUSE_FLOOR_FAILED` `page-2:seo`. Replayed under standing-design's recorded-output rule: model-facing inputs are the page URL list + floors; consumers replaying it are `checkLighthouse`/`perSiteHandoff`.

### Criterion 4 (identity re-derivation parity)
- `T4 'identity binding re-derives shared effective-site geography'` (new): config `geography.region 'WA'`; `site-1` inherits region (no `region` field), `site-2` own `region 'AZ'`, `site-3` `target_city` overridden to `Flagstaff` via `per_site_overrides`; each `runPerSite` passes `check-schema-validity`, proving audit derivation == writer binding; `site-3`'s recorded hash asserted equal to the hand-computed binding. Tamper coverage: existing `IDENTITY_BINDING_MISMATCH` case.
- Structural one-rule consumption (planner/draws/audit) verified by existing suites: `test:satellite-network-plan`, `test:satellite-network` after the refactor.

### Criterion 5 (red at base, green after)
- Each new case is run on the base tree via `run-check` before product code; failing output recorded below.

## Red-run record

All seven planned cases ran red on the base tree via `akrogon run-check` (logs under `implementation/`):

- `check red-shipped-overlap-policy: 1` — schema default and examples carry the marker, not 0.3 (`check-red-shipped-overlap-policy-1792445110514-562380.log`).
- `check red-marker-resolves: 1` — per-site run halts `THRESHOLDS_NOT_CALIBRATED: cross_site_content_overlap_threshold` today (`check-red-marker-resolves-1792445113883-562671.log`).
- `check red-overlap-invalid-halts: 1` — `'soon'` passes preflight silently; `undefined` halts as before (`check-red-overlap-invalid-halts-1792445115917-562876.log`).
- `check red-sample-minimum: 1` — `LIGHTHOUSE_SAMPLE_TOO_SMALL: 3 < 5` (`check-red-sample-minimum-1792445118195-563069.log`).
- `check red-noindex-seo: 1` — `LIGHTHOUSE_FLOOR_FAILED: page-2:seo` with recorded seo 63 (`check-red-noindex-seo-1792445118527-563187.log`).
- `check red-identity-geography-2: 1` — TypeError `geography.region.toLowerCase` inside `identityBindingFor` (`audit-core.ts:1684`): the audit drops inherited region into `identityBindingHash` instead of applying `siteRegion`, the exact criterion-4 defect (`check-red-identity-geography-2-1792445153570-566501.log`).
- `check red-explicit-threshold-provenance: 1` — overlap row lacks `threshold`/`threshold_source` assertions (`check-red-explicit-threshold-provenance-1792445121671-563599.log`).
- `check sanity-marker-still-halts: 0` — retargeted `THRESHOLDS_NOT_CALIBRATED` case (on `url_slug_jaccard_threshold`) stays green at base (`check-sanity-marker-still-halts-1792445125689-564144.log`).

## Blockers

None. No credentials required (`env_names: []`). Lighthouse proof replayed from recording; no fresh Lighthouse run (not on PATH, not needed).

## Implementation notes

- 2026-10-19 (check.fix, review-B F1): `threshold_source_version` records the config schema's `_schema_version` const (`0.6.0` today), not its `$id`. Design 1a requires "the default policy (with its version)"; the `$id` is an unversioned schema identity. `satelliteConfigSchemaDefault` returns `schemaVersion` (the `_schema_version` const) and `resolveOverlapThreshold` propagates it; the marker test asserts that version. Refines D1/D2; locked decisions unchanged.
