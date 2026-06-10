# Position

The plan should treat this as a contract reshaping issue, not as a reporting patch. The current competitive path discovers competitors after target clustering, writes one deduped `manifest.competitors[]`, and lets later pull and benchmark steps consume that flat competitor set, so a report-only fix would still allow one line's competitors to become another line's comparison cohort. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`.

The smallest durable model is a segmented competitive envelope keyed by existing `cluster_id`, with a legacy serialization path for the single-cohort case. The benchmark contract should keep the existing `CompetitorBenchmark` shape byte-equivalent when exactly one competitive cohort is active, and introduce a segmented shape only when the operator scopes more than one `cluster_id`. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

The implementation should reuse the current target clustering, competitor pull, CSV normalise, diff, renderer, and promotion surfaces instead of introducing a new service-line subsystem. Framework skills are supposed to produce bounded deliverables through existing phase and subroutine contracts, and the backlink audit blueprint already routes discovery, competitor pull, benchmark, diff, report, and promotion through named subroutines. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.

# Recommended Direction

Use a two-layer contract:

1. `cluster_id` remains the only cohort key. Do not create a named-line abstraction.
2. The manifest records cohort membership separately from raw competitor pulls.
3. Competitor raw data remains keyed by competitor slug so the same company can be pulled once and referenced by multiple cohorts when it genuinely belongs to multiple cohorts.
4. The benchmark reads cohort membership and computes one line-scoped benchmark per active `cluster_id`.
5. Single-cohort runs serialize through the current flat artifact shapes.

For discovery, I recommend adding a segmented discovery model around the existing `DiscoveredCompetitor` record rather than rewriting the record itself. A multi-line run should write cohort entries such as `manifest.discovery.cohorts[cluster_id]` with `source: "serp" | "operator"`, `queried_keyword`, `competitor_slugs`, `exclusions`, `discovery_cap`, and `competitor_pull_cap`; the existing `manifest.competitors[]` can remain the deduped pull list, but it must stop being the benchmark cohort authority. Discovery currently dedupes by `competitor_slug`, merges `source_clusters[]`, and persists one flat list, so this separates what was pulled from which line is allowed to compare against it without duplicating raw CSVs. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`.

For operator-supplied competitors, discovery should create the line cohort from the declaration and skip SERP discovery for that `cluster_id`. That should still produce honest discovery metadata: the cohort source should be `operator`, SERP query fields should be absent or explicitly non-applicable in the cohort record, and exclusions should remain discovery exclusions rather than analyst overrides. The current contract already separates `manifest.filter_overrides[]` from `DiscoveryArtifact.exclusions[]`, so the new input should preserve that audit split. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`.

For cost, the implementation should extend the current projected-cost primitive instead of reviving the older formula recorded in the planning brief. The live setup path already computes `manifest.projected_quota_cost` through `project-cost`, uses a request floor, and passes `competitor_pull_cap` before the credentials doctor gate; segmented discovery should add active cohort count, SERP depth, and the operator ceiling to that same projection surface. `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`; `.claude/skills/test-audit-backlink-portfolio/kit/ahrefs-signal-reference/ahrefs-pricing.md`.

For benchmark types, I recommend:

```ts
interface SegmentedCompetitorBenchmark {
  schema_version: 2;
  cohort_key: "cluster_id";
  cohorts: Record<string, CompetitorBenchmarkCohort>;
}

interface CompetitorBenchmarkCohort {
  cluster_id: string;
  target: BucketDistribution;
  competitors: Record<string, BucketDistribution>;
  cluster_shape: Record<string, ClusterCoverage>;
  observations: BenchmarkObservation[];
  competitor_count: number;
}
```

`CompetitorBenchmarkCohort` intentionally mirrors the current `CompetitorBenchmark` fields. That keeps the implementation mechanical: one cohort is the existing benchmark; multiple cohorts are a map of the existing benchmark shape. The current benchmark already computes target bucket distribution, competitor bucket distributions, cluster coverage, observations, and competitor count, so the new work should loop that existing computation over active cohorts with a line-scoped comparison lens rather than building a second classifier. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

For the comparison lens, each cohort should classify and cluster against the target's line-scoped cluster taxonomy slice for that `cluster_id`. The current benchmark explicitly inherits `service_tokens`, `location_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy` as one global lens; the fix is to keep using the existing classification and clustering contracts while narrowing the lens per active cohort. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

For promotion and diff, do not add artifacts. `competitor-benchmark.csv` should gain a leading `cluster_id` column only for segmented runs, while single-cohort CSV output stays unchanged. `diff.json` should use the existing baseline sentinel behavior when the prior pack is an old blended pack, then compare segmented-to-segmented runs afterward. Promotion already allowlists exactly nine artifacts and smoke-tests diff readiness, so the shape change belongs inside the existing `competitor-benchmark.csv` and `diff.json`, not in a new promoted file. `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`; `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`.

For report rendering, the team report should render a line-by-line competitive section with full cohort tables, while the client report should summarize independent per-line position in qualitative language. Both renderers already consume `competitor_benchmark` and `run_diff`, and both render baseline notices when `run_diff.baseline == true`, so they should consume the segmented benchmark value directly rather than recomputing competitive facts. `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`.

# Risks

- **Legacy equivalence risk**: If the implementation adds even harmless-looking fields to single-cohort artifacts, the issue fails its no-added-ceremony constraint. The execution plan should require fixture-level byte comparison for single-cohort `competitor-benchmark.json`, `competitor-benchmark.csv`, `report-team.md`, `report-client.md`, and `diff.json` where those files are expected to remain unchanged.
- **Flat-list leakage risk**: Keeping `manifest.competitors[]` as the pull list is low complexity, but only if every benchmark and renderer reads cohort membership from `manifest.discovery.cohorts`. Any consumer that treats the flat list as the comparison cohort will recreate the bug.
- **Cost-surface collision risk**: The planning brief mentions an `ahrefs-cost-contract` dependency; the live files already show the projected-cost surface exists. The implementation should update that existing projection code and setup contract only once, with no parallel quota formula. `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`.
- **Same competitor in multiple cohorts**: A competitor can legitimately appear in more than one line. Pulling it once is fine; using it for a line where it was not discovered or declared is not. The cohort membership record must be the authority.
- **CSV migration risk**: `competitor-benchmark.csv` is both promoted and read by diff fixtures. The segmented CSV needs an explicit schema marker or migration sentinel path so old blended packs baseline cleanly instead of being half-parsed as segmented data. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`; `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`.

# Simpler Alternative

The tempting smaller patch is to keep discovery flat and make `analysis/competitor-benchmark` group competitors by `source_clusters[]`. I do not recommend it. `source_clusters[]` is provenance after dedupe, not a declared cohort contract; it does not represent operator-supplied replacement semantics, per-line exclusions, per-line cost accounting, or a line-specific comparison lens. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

A valid simplification inside the recommended path is to avoid new raw output directories. Keep `raw/competitors/<slug>/` as the physical competitor pull cache, then use cohort membership to decide which slug participates in each line's benchmark. That preserves the current competitor pull and normalisation shape while fixing the benchmark authority.

# Checklist

- [ ] Update the planning synthesis to name the exact segmented benchmark layout: legacy `CompetitorBenchmark` for one active cohort; `SegmentedCompetitorBenchmark` for multi-cohort runs.
- [ ] Define `manifest.discovery.cohorts[cluster_id]` as the benchmark cohort authority, separate from flat `manifest.competitors[]` as the deduped pull list.
- [ ] Preserve `raw/competitors/<slug>/` as the physical competitor pull path unless implementation inspection proves `data/csv-normalise` cannot support that reuse.
- [ ] Add operator input for active competitive `cluster_id` values and per-line declared competitors; declared competitors replace SERP discovery for that line.
- [ ] Add a national-brand, retailer, and manufacturer default exclusion class with `matched_filter_rule` and `filter_source` records.
- [ ] Extend `projectAhrefsRunCost` and `phases/whole-skill-setup` so projected cost accounts for active cohort count, SERP depth, competitor pull cap, and the operator ceiling.
- [ ] Update `analysis/competitor-discovery` verification for per-line SERP cohorts, operator-supplied cohorts, national-brand exclusions, and no leakage from one cohort to another.
- [ ] Update `data/ahrefs-competitor-pull` verification so one physical competitor pull can satisfy multiple cohort references without expanding the benchmark cohort.
- [ ] Update `analysis/competitor-benchmark` to run the existing bucket, cluster, and observation computation per active cohort under a line-scoped lens.
- [ ] Update `competitor-benchmark.csv` serialization: unchanged columns for legacy one-cohort output; `cluster_id`-scoped rows for segmented output.
- [ ] Update `analysis/diff-vs-prior-run` and `run-diff-contract` so old blended packs produce the clean-break baseline sentinel and segmented packs diff normally.
- [ ] Update team and client report renderers to consume the segmented benchmark directly and render independent per-line competitive position.
- [ ] Keep the promotion allowlist at exactly nine artifacts and update promotion smoke fixtures for segmented `competitor-benchmark.csv` and `diff.json`.
- [ ] Add single-line regression fixtures that prove zero added operator input and byte-equivalent output where the issue requires equivalence.
- [ ] Add multi-line fixtures with at least two active `cluster_id` cohorts where one cohort uses SERP discovery, one uses operator-supplied competitors, and neither line borrows the other's competitors.

## Rebuttal Addendum

Claude's position usefully tightens three points from my first pass. I agree that raw competitor acquisition should stay deduped by competitor slug, that the old quota formula in the planning brief must be rewritten against the now-live `project-cost` lane, and that SERP-touching work should be coordinated with the open SERP and cluster-taxonomy issues because all three touch `analysis/competitor-discovery.md`. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`.

My remaining objection is to Claude's benchmark-shape recommendation. Adding an optional `cohorts` map onto the existing `CompetitorBenchmark` while keeping the six current top-level fields creates two authorities on segmented runs: the legacy top-level `competitors` / `cluster_shape` fields and the new per-cohort fields. The current benchmark contract has exactly one `competitors` map and one `cluster_shape`, so leaving those fields present in a segmented artifact risks preserving the blended global benchmark the issue exists to remove. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

The safer synthesis is still a two-shape contract: legacy `CompetitorBenchmark` serialized byte-for-byte for the zero-ceremony global/single-cohort path, and an explicit segmented benchmark shape only when multiple active `cluster_id` cohorts exist. That satisfies Claude's byte-equivalence concern without forcing segmented artifacts to carry a stale global summary. If implementation wants TypeScript ergonomics, use a discriminated union at the reader boundary where the segmented variant has `schema_version: 2` and `cohort_key: "cluster_id"`; do not add a discriminator to legacy single-cohort JSON because that would break the issue's byte-equivalence requirement. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

I also disagree that the smallest honest fix is "add the consumer" of `source_clusters[]`. `source_clusters[]` is enough to derive SERP membership, but it is not enough to represent operator-supplied replacement, per-line skipped SERP, per-line exclusions, per-line discovery caps, or per-line cost disclosure. The cohort record should become the benchmark authority after discovery writes it; `source_clusters[]` can remain provenance inside each flat `DiscoveredCompetitor`, not the durable cohort contract. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`.

On lens scope, Claude's refinement is better than my broader wording: line-scoped comparison should narrow `service_tokens` and the `cluster_taxonomy` slice, while `location_tokens` and `body_scrape_sentinels` can remain target-global unless implementation inspection proves a real line-level state exists for them. The current limitation names all four inherited inputs, but the defect observed by this issue is cross-service over-clustering, not a separate geography or scrape-sentinel ownership model. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`.

On reports and CSV, I would keep the machine-facing column name `cluster_id`, not `line`. The user-facing report can call each section a service line, but the planning brief already resolved the durable cohort key as `cluster_id`; using `line` in promoted CSV makes the artifact less exact and invites a future named-line abstraction the brief explicitly rejects. Promotion should still stay inside the existing nine-artifact allowlist, and the first segmented run against an old blended prior pack should use the baseline-sentinel path rather than trying to map old global rows into per-cluster rows. `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`; `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`.

Finally, I agree with Claude that the synthesis should update the stale cost wording in the planning brief. The live setup path now projects bounded pulls into `manifest.projected_quota_cost`, and `projectAhrefsRunCost` already models discovery as its own projected pull, so the implementation plan should extend that function with active cohort count, SERP depth, deduped competitor pull count, and an operator ceiling. `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`.

## Addendum Log

- 2026-06-08 - Scaffold created during seed import.
- 2026-06-10 - Codex independent planning position written from the sharpened planning brief and live backlink-audit contracts; Claude's position was not read for this pass.
- 2026-06-10 - Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read for this pass.
