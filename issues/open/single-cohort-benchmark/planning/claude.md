# Position

The brief's diagnosis is confirmed against the live surfaces: discovery dedupes every candidate into one flat `manifest.competitors[]` and keeps cluster provenance only as the never-consumed `source_clusters[]` annotation `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`. The benchmark then emits one `CompetitorBenchmark` under one inherited lens and documents the collapse as a "known comparative-analysis limitation" `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`. My position is that the fix should **segment the comparison, not the data acquisition**: keep one deduped pull set (pull cost is per registrable domain, and a domain can compete in several lines), and introduce per-line cohorts as *membership groupings* over that set, with the benchmark computing one cohort result per targeted line under that line's lens. The provenance needed for SERP-derived membership already exists in `source_clusters[]` — the defect is that nothing consumes it, so the smallest honest fix is to add the consumer rather than re-key the acquisition pipeline.

Two cross-issue facts materially reshape the plan as written:

1. **The ahrefs-cost-contract dependency is already satisfied.** The brief's 2026-06-09 addendum says to sequence after `issues/open/ahrefs-cost-contract.md`; that issue has merged and its folder was removed (git: `fab84e8d chore(ahrefs-cost-contract): remove merged issue folder`). The live setup surface now carries the revised cost lane this issue must build on: `project-cost` writes `manifest.projected_quota_cost` from bounded query profiles, and `competitor_pull_cap` (default 3) flows from setup through projection to the pull `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`. Fork 3's ceiling should extend this lane, not the superseded `target_pull_cost + (15 × 3 × per_endpoint_cost)` formula still quoted in the brief's Findings.
2. **Two open P-draft siblings rewrite the same discovery surface.** `issues/open/serp-discovery-contract.md` reports the documented SERP endpoint 404s against the live Ahrefs v3 API and rewrites the endpoint/params/parser as one contract unit; `issues/open/cluster-taxonomy-contract.md` rewrites discovery's query derivation (single-token → multi-word service-and-location intent) and the cluster-vocabulary precedence this issue uses as its cohort key. Workstream 3 (configurable depth, brand-exclusion class, operator-supplied input) edits the same procedure steps both siblings edit. Configurable SERP depth is meaningless against an endpoint that 404s, and the per-line cohort key depends on the cluster-vocabulary contract being deterministic across phases.

# Recommended Direction

**1. Cohort model — additive membership, not a keyed re-shape.** Keep `manifest.competitors[]` flat and deduped exactly as today (one `DiscoveredCompetitor` per registrable domain, merged `source_clusters[]`) `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`. Add `manifest.discovery.cohorts[]`, written **only** on segmented runs: `{ cluster_id, cohort_source: "serp" | "operator", members: competitor_slug[] }`. SERP-cohort membership is derived deterministically from `source_clusters[]` (a competitor belongs to every targeted line it was discovered for); operator-declared lines carry explicit member lists and skip SERP for that line (Fork 2). Absence of `cohorts` means today's global cohort — the degenerate single-line manifest is byte-identical.

**2. Benchmark types — additive optional segmentation.** `CompetitorBenchmark` keeps all six existing fields verbatim and gains a `cohorts` map present only on segmented runs, keyed by `cluster_id` in ascending order for determinism:

```typescript
interface CohortBenchmark {
  cluster_id: string;
  cohort_source: "serp" | "operator";
  lens: { service_tokens: string[]; cluster_taxonomy_scope: string };
  competitors: Record<string, BucketDistribution>;
  cluster_coverage: ClusterCoverage;
  observations: BenchmarkObservation[];
  competitor_count: number;
}
```

The acceptance criterion "single-line case byte-equivalent to today" *forces* absence-when-global: a new always-present discriminator field (however cleaner as a discriminated union) would change the persisted `competitor-benchmark.json` on every legacy run and fail the criterion `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`. Per-line observation IDs are namespaced `<observation_id>@line:<cluster_id>`, mirroring the existing `<endpoint_id>@competitor:<slug>` convention in `manifest.pulls[]` `.claude/docs/reference-index.md`. The per-line empty cohort reuses the existing no-competitor branch semantics per cohort (empty `competitors`, empty `observations`, `competitor_count: 0`) — a line with no found/declared competitors reports honestly empty and never borrows another line's members.

**3. Per-line lens — scope the service vocabulary, keep the target's identity global.** Scope `service_tokens` and the `cluster_taxonomy` slice to the line under comparison; keep `location_tokens` and `body_scrape_sentinels` target-global, because they describe the target's geography and scrape detection rather than the service line. This retires cross-vertical over-clustering (oil-delivery competitors are no longer clustered against HVAC vocabulary) while the rewritten `## Comparative Inheritance Limitation` states the honest residual: within a line, competitors still inherit the target's location tokens and sentinels `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

**4. Discovery reach — extend the merged cost lane.**
- `discovery.serp_depth` (default 3 = today's `limit=3`), with projected spend `targeted_lines × serp_depth` SERP calls plus up to `competitor_pull_cap` pulls per line (deduped across lines), projected by extending `project-cost` in `scripts/libraries/ahrefs-cost.ts` and disclosed through the existing `manifest.projected_quota_cost` preflight lane; the operator-set per-run ceiling (`discovery.max_discovery_units`) gates at the same doctor checkpoint `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`.
- Add `filter_national_brands` as a fourth default-filter class alongside `filter_domains`/`filter_aggregators`, with drops recorded as `SerpExclusionRecord` (`matched_filter_rule`, `filter_source: "default"`) exactly like today, and analyst opt-outs flowing through the existing `filter_overrides[]` channel `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`.
- `discovery.declared_competitors: Record<cluster_id, {host, registrable_domain?}[]>` as manifest-owned **setup-time** state (precedent: `competitor_pull_cap` and `toxicity_window_days` are setup inputs; `filter_overrides[]` is manifest-owned analyst config), normalized through the existing slug-derivation rule with the documented multi-segment-TLD override — this is the designed contract that replaces mid-run manifest editing.
- The operator line-scoping control is `discovery.competitive_lines: cluster_id[]` in the same setup input set; absent means today's global behavior with zero added ceremony.

**5. Reports, CSV, diff.** Segmented runs write `competitor-benchmark.csv` with a leading `line` column; global runs keep today's exact columns (byte-equivalence again forces conditional shape). `analysis/diff-vs-prior-run` keys segmented rows on the composite (line, existing row key); the first segmented run against a blended prior pack rides the existing first-run baseline-sentinel branch with no new mechanism (Fork 4) `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`. The client report's deterministic five-findings selection rule must be extended with a pinned per-line interleave (round-robin across targeted lines in `cluster_id` order, then the existing selection order within each line) — otherwise which lines surface in a five-slot report becomes arbitrary `.claude/docs/reference-index.md`.

**6. Sequencing.** Implement Workstreams 1/2 (cohort model, lens, types) freely; sequence Workstream 3's SERP-touching edits **after** `serp-discovery-contract` lands (its endpoint/parser realignment is the surface depth configuration plugs into) and coordinate the cohort-key assumption with `cluster-taxonomy-contract` (its vocabulary-determinism fix is a correctness precondition for keying cohorts on `cluster_id`). The operator-declared-competitor path has no SERP dependency and can land first — it is also the immediate workaround for brand-dominated lines.

# Risks

1. **Quota blow-up (high, mitigated).** Per-line discovery multiplies SERP calls by targeted-line count and pulls by up to `competitor_pull_cap` per line. Mitigation is structural: ceiling + preflight disclosure through the merged `project-cost` lane, and cross-line pull dedupe (a domain competing in three lines is pulled once).
2. **Cohorts still empty after depth + brand filters (medium).** Some lines are genuinely brand-only in SERPs. The per-cohort empty branch keeps the report honest, and the operator-declared path is the designed escape hatch; the plan should not promise depth alone fixes brand domination.
3. **Three-issue write collision on `competitor-discovery.md` (high if unmanaged).** This issue plus both P-draft siblings rewrite the same subroutine; git will not flag semantic conflicts on different lines. Needs explicit sequencing in the synthesized plan, not just an addendum note.
4. **Silent byte-equivalence regression (medium).** Any innocently always-on field in the manifest, JSON artifact, or CSV breaks the degenerate case. Pin with a fixture asserting the single-line artifacts are byte-identical to a pre-change golden copy.
5. **Determinism drift in per-line emit order (low).** Lock cohort iteration to `cluster_id` ascending everywhere (JSON map emission, CSV row order, observation order, report section order), matching the existing tie-break conventions `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`.
6. **Stale cost formula in the brief (low, planning hygiene).** Findings still cite `target_pull_cost + (15 × 3 × per_endpoint_cost)`; the live surface is the bounded-profile projection. Synthesis should rewrite the Findings/Fork 3 wording against the merged surface so implementation doesn't target a formula that no longer exists `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`.

# Simpler Alternative

Run the audit N times, once per targeted line, each with a line-scoped vocabulary — zero type changes, zero new cohort model. Rejected: it multiplies target-side pull spend by N (the expensive half this issue explicitly excludes from change), produces N promoted packs colliding on the single `<site-slug>` canonical path, breaks diff-vs-prior-run's one-pack-per-site assumption, and pushes the segmentation burden onto operator ceremony — violating the zero-ceremony constraint in spirit. The membership-grouping model gets per-line truth at one acquisition cost.

A genuinely smaller in-scope cut, if synthesis wants one: land the operator-declared-competitor path plus the per-line benchmark types first (no SERP changes at all), and defer configurable depth + brand filters until `serp-discovery-contract` merges. That delivers the robertbpayne-class fix (declare locals per line) without touching the broken endpoint surface.

# Checklist

- [ ] Workstream 1: add `manifest.discovery.cohorts[]` (`cluster_id`, `cohort_source`, `members[]`), derived from `source_clusters[]` for SERP lines and explicit for declared lines; absent on global runs.
- [ ] Workstream 1: keep `manifest.competitors[]` flat/deduped; no re-keying of the pull pipeline.
- [ ] Workstream 1: add `CohortBenchmark` and optional `CompetitorBenchmark.cohorts` keyed by ascending `cluster_id`; six existing fields untouched.
- [ ] Workstream 1: golden-copy fixture proving single-line `manifest.json`, `competitor-benchmark.json`, and `competitor-benchmark.csv` are byte-identical to today.
- [ ] Workstream 2: per-line lens scopes `service_tokens` + `cluster_taxonomy`; `location_tokens` + `body_scrape_sentinels` stay target-global; rewrite `## Comparative Inheritance Limitation` to state the residual honestly.
- [ ] Workstream 2: namespace per-line observation IDs as `<observation_id>@line:<cluster_id>`; per-cohort empty branch mirrors the existing no-competitor branch.
- [ ] Workstream 3: `discovery.competitive_lines[]`, `discovery.serp_depth`, `discovery.max_discovery_units`, `discovery.declared_competitors` as setup-time manifest-owned inputs; declared lines skip SERP.
- [ ] Workstream 3: extend `project-cost` / `scripts/libraries/ahrefs-cost.ts` to project lines × depth + per-line pulls; ceiling gates at the credentials-doctor checkpoint with preflight disclosure.
- [ ] Workstream 3: add `filter_national_brands` default class; exclusions keep `matched_filter_rule` + `filter_source`; sequence SERP-touching edits after `serp-discovery-contract`, coordinate cohort-key semantics with `cluster-taxonomy-contract`.
- [ ] Workstream 4: `line` column on segmented CSV only; composite (line, row-key) diff keys; first segmented run uses the existing baseline sentinel; pin the client-report per-line five-findings interleave.
- [ ] Workstream 5: multi-line fixture proving no cross-line member or vocabulary leakage; promotion smoke passes (clean, poison, unjustified, cumulative) on a segmented pack; update subroutine `## Verification` lists and the blueprint `## Skill Gap Analysis` reconciliation.

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent position.

## Addendum Log

- 2026-06-08 — Scaffold created during seed import; held pending grill answers per the planning grill gate.
- 2026-06-10 — Independent planning position written against the post-grill brief. Confirmed both anchor contracts live; found the ahrefs-cost-contract dependency already merged (build on `project-cost`/`projected_quota_cost`/`competitor_pull_cap`) and flagged the open `serp-discovery-contract` + `cluster-taxonomy-contract` siblings as same-surface sequencing constraints for Workstream 3.
