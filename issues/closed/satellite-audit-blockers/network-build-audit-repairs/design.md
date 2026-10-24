# Design: network-build-audit-repairs

## Binding decisions, verbatim

### overlap-threshold Q1 (issues/chart/satellite-audit-blockers/forks/overlap-threshold.md, A's pick under autopilot, 2026-10-19)

1a. 0.3 becomes the explicit default policy, defined once as the config schema `default` for `cross_site_content_overlap_threshold`; shipped examples carry 0.3. The audit resolves only the exact legacy marker `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` to that schema default at the overlap gate (raw config untouched, so hashes hold), keeps explicit numbers, and keeps validation failures for missing or other invalid values (B, R1). Per-site mode stops halting on the marker for this field only. Network comparison output records the effective threshold and that the default policy (with its version) supplied it (A,B). `kit/quickref.md` Calibration Halt Workflow and Threshold Reference are updated in the same change (B).

- Reason: blocking authority stays (Q11), in-flight networks pass without a config edit (X1), one definition removes drift.
- Rejected: advisory on marker (drops Q11 blocking authority); calibration phase or config edit (breaks identity binding, strands in-flight networks); numeric example/schema default alone (in-flight networks stay stuck).
- Avoidance carried as binding: one definition (schema default); done-criterion where a marker config with a near-copy pair above 0.3 still halts and a distinct pair passes; other placeholder fields keep their rules.

### audit-repairs (issues/chart/satellite-audit-blockers/forks/audit-repairs.md, A's pick under autopilot, 2026-10-19)

- Q1 1a: sample size is a minimum. Home plus one page per emitted kind, then deterministic extras up to the configured count, capped by available pages; the preflight refusal at `audit-core.ts:364-365` is removed; every consumer of `sampledPageFiles` sees the same sample (B). Rejected: hard budget (drops required kinds, contradicts Q10); raising the default (strands in-flight configs).
- Q2 2a: the sitemap `noindex` flag exempts only the seo floor; every other floor stays; a flagged page must render the robots noindex meta and fails if it does not; a page with the meta but no flag fails the seo floor as today (B); the flag is looked up by the same slug the drift check uses (A). Rejected: rendered meta alone (accidental noindex passes); lower global floor (weakens every page).
- Q3 3a: one shared effective-site rule (per_site_overrides target_city, inherited region) consumed by the planner (`network-plan.ts:183` copy), the draws (`site-draws.ts:145` copy) and `identityBindingFor`. Rejected: region-only fix (overridden city still mismatches; second rule copy). Tests assert expected bindings independently for inherited region, explicit region, overridden city and tampering (B).

### Cross-chart lock

Whole-config hash binding: no fix may require editing an in-flight network config (`network-plan.ts:525-533`, `audit-core.ts:1682-1686`); no migration walk (`issues/chart/satellite-network-operations/forks/config-migration.md`, operator 4a, 2026-09-13).

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf:

- Bug fixes: each of the four halts gets a red-first reproduction at the audit's real boundary (`test/run-fixtures.ts` cases running per-site and network modes), then passes.
- Recorded output: Lighthouse is an outside stage. The seo exemption is proven by replaying recorded output through the existing `LIGHTHOUSE_TEST_RECORDED_OUTPUT` / `lighthouse_recorded_output` path. The noindex seo score 63 and the indexable scores come from the charting run: Lighthouse 12.8.2, 2026-10-19, raw JSON at `issues/chart/satellite-audit-blockers/proofs/lighthouse-12.8.2-{noindex,indexable}.json`, captured with the `runLighthouse` command form. The fixture names that source and is not hand-tuned. No fresh Lighthouse run is required, and this machine has no Lighthouse on PATH.
- Writer and checker share one rule: one effective-site geography function and one default threshold definition, both read by writer and checker. Tests keep independent expected values: hand-computed bindings and the literal 0.3.
- No new machinery. Use the existing fixture runner and recorded-output path.

## Leaf architecture

Owned surfaces:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `resolvePreflight`, `pairwiseResults` / `pair` (threshold resolution and provenance in the comparison output), `sampledPageFiles`, `checkLighthouse`, `SitemapDocument` / `pageKindEntries` (carry `noindex`), `identityBindingFor`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` and its fixtures.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md`, plus the network-comparison schema in `data/` if the provenance field needs a schema entry.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`cross_site_content_overlap_threshold` default only; the `oneOf` still accepts the marker) and the two example configs in `.claude/workspaces/seo/satellite-network/examples/`.
- The shared effective-site rule: `.claude/skills/_shared/scripts/site-draws.ts` `effectivePreviewSite`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `effectiveSite`, `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` `siteGeography`.

States and preconditions changed:

- Threshold value at the gate: today `Number(config.cross_site_content_overlap_threshold)` in `pairwiseResults`, which the preflight protects. After the change, the gate resolves the marker itself. Open for the plan: how the audit reads the schema default. The existing config-schema reader is in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (A,B), so check whether it can be reused.
- Sample list: `sampledPageFiles` is consumed by `checkLighthouse`, `runLighthouse` and any contrast or capture consumer. Open for the plan: list every caller and confirm each accepts a longer list.
- Sitemap rows: `pageKindEntries` drops fields other than slug, kind and route. The noindex flag must reach `checkLighthouse` keyed by the slug the drift check compares (`slugForHtml`).
- Page kinds and the generated 404 (A,B): "every page kind" means the kinds the sitemap lists. The renderer's generated `404.html` (`render404`, `pageKind: 'not_found'`, `noindex: true`; written separately by `site-dist.ts`) is not a sitemap page, so it is not sampled while the sitemap lists pages, and this leaf does not change that. The fallback in `pageKindEntries` for a site with no sitemap rows stays as it is and gets no exemption. Only the sitemap flag is exemption authority. A robots meta alone never is.
- Effective site: `network-plan.ts` `EffectiveSite` and `site-draws.ts` `EffectiveSite` are two copies of one rule. Open for the plan: which module owns the single rule, as long as the planner, the draws and the audit import it.

Exclusions: other placeholder-default thresholds keep their current rules. No config migration. No change to identity hash inputs other than the effective geography the writer already uses.

Dependencies: none.
