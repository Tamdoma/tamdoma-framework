# Planning Brief

Issue root: `issues/open/single-cohort-benchmark/`
Seed: `issues/open/single-cohort-benchmark.md`

## User Intent Snapshot

- **Requested change**: Make the competitive half of the `backlink-portfolio-audit` blueprint segment by service line for multi-service-line clients — discover competitors per targeted line, benchmark the target against each line's own cohort under that line's own comparison lens, and report each line's competitive position independently — instead of collapsing everything into one global cohort and one blended cross-cluster benchmark.
- **Outcome sought**: A multi-line audit (e.g. HVAC + heating + water heaters + oil delivery + indoor air quality) produces one competitor cohort and one benchmark per operator-targeted line, each reported independently; competitors found/declared for one line are never silently used as the comparison set for another line; a single-line client still gets exactly today's output with no added ceremony.
- **Why this matters now**: The collapse is systemic, not a one-off bad run. Discovery dedupes all candidates into one flat `manifest.competitors[]` (cluster origin kept only as a `source_clusters[]` annotation), and `analysis/competitor-benchmark` emits one `CompetitorBenchmark` under one inherited lens and documents cross-vertical over-clustering as an accepted limitation. Every multi-line audit reproduces the defect: on the observed run, four of five service clusters showed structural zeroes because only the oil-delivery cluster surfaced locals, and the whole profile was benchmarked against three oil-delivery companies.
- **Constraints and exclusions**: Do not regress single-line audits (one-cohort case stays the zero-ceremony default). Stay in the competitive half only — no target-side analysis (toxicity, disavow, patent detectors, anchor classification). The operator-supplied-competitor input must be a designed, documented contract, not a re-blessing of mid-run manifest editing. Preserve the promotion contract's nine-artifact allowlist and disavow non-promotion rules. Keep discovery's audit records honest (per-line exclusions, including any new national-brand class, still recorded with `matched_filter_rule` and `filter_source`, distinct from analyst `filter_overrides[]`).
- **Decision trigger**: The cohort key is the existing `cluster_id` taxonomy (operator-scoped); operator-supplied competitors replace SERP discovery for their line; discovery cost is governed by an operator-set per-run ceiling with preflight disclosure; and diff-vs-prior-run takes a clean break with a baseline sentinel across the migration boundary. Planning advances once the per-line benchmark type layout is pinned in the consultant positions and the locked types can represent per-line segmentation while the degenerate one-cohort case is provably unchanged.

## Scope

In scope (systemic, the competitive half):

- **Cohort model** shared by `analysis/competitor-discovery` and `analysis/competitor-benchmark`: a competitor cohort is scoped per targeted line, keyed to the existing exact-match `cluster_id` taxonomy (no new line abstraction); the operator scopes which lines get a competitive run, and the single global cohort remains the zero-ceremony default.
- **Comparison-lens model** in `analysis/competitor-benchmark`: a per-line lens scoping `service_tokens` and the `cluster_taxonomy` slice to the line under comparison, with `location_tokens` and `body_scrape_sentinels` remaining target-global — retiring the documented "Comparative Inheritance Limitation" for the multi-line case.
- **Locked data shapes** that carry competitor and benchmark results — `DiscoveryArtifact`/`manifest.competitors[]`, `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, `BenchmarkObservation` — extended per the pinned two-shape contract in `## Decision`, with the single-line case byte-identical.
- **Discovery reach** so per-line cohorts are actually findable: configurable SERP depth beyond the fixed top-3 governed by an operator-set per-run call/quota ceiling with preflight cost disclosure; a national-brand/retailer/manufacturer exclusion class in the default filters (distinct from the existing aggregator list); and a first-class, documented operator-supplied competitor input (per line) that replaces SERP discovery for any line it is declared on.
- **Reporting + promotion + operator scoping**: how per-line position renders in the team and client reports; how the promotion contract's competitor artifacts (`competitor-benchmark.csv`, `diff.json`) carry the per-line shape without breaking the nine-artifact allowlist or the diff-vs-prior-run contract; and an operator setup-time control for which lines get a competitive run.

Explicitly out of scope (incidental/local — do not carry into the systemic fix):

- The specific robertbpayne.com run, its five excluded national-brand candidates, and the one-off manual manifest curation used to drop them. That curation is evidence, not scope.
- Re-running or re-promoting any existing audit.
- Target-side analysis (toxicity, disavow, patent detectors, anchor classification) — this issue is strictly the competitive half.
- Tuning any single client's `target-vocabulary.yaml`.

## Non-Goals

- A forced issue series. The seed's own analysis concludes three of the four workstreams touch `analysis/competitor-discovery`, so `files_disjoint` does not hold; this stays one issue with sequenced workstreams.
- A new operator-declared "named line" abstraction that groups several clusters. The cohort key is the existing `cluster_id` taxonomy; the operator scopes which clusters/lines get a competitive run rather than authoring a separate line model.
- Augmenting (merging) operator-supplied competitors with SERP results. Operator-declared competitors replace SERP discovery for their line.
- Bypassing or expanding the promotion allowlist beyond its nine artifacts.
- A back-compat mapping from old blended packs onto the segmented shape. The migration boundary is a clean break with a baseline sentinel.
- Replacing the existing `cluster_id` taxonomy or the five-bucket anchor classification with a parallel scheme.
- Any change that adds required operator input to the single-line path.

## Deliverables

- A per-line cohort model spanning `analysis/competitor-discovery` and `analysis/competitor-benchmark`: flat deduped `manifest.competitors[]` stays the pull list; explicit cohort membership records under `manifest.discovery.cohorts` become the benchmark authority; the single-line case is preserved as the degenerate one-cohort case with byte-identical artifacts.
- The pinned two-shape benchmark contract (see `## Decision`): legacy `CompetitorBenchmark` byte-for-byte on the unchanged path; `SegmentedCompetitorBenchmark` with per-cohort `target`, `cohort_source`, and lens records when segmentation inputs are present in setup.
- A per-line comparison lens in `analysis/competitor-benchmark` that retires the "Comparative Inheritance Limitation" for the multi-line case and restates the honest residual (target-global `location_tokens` and `body_scrape_sentinels`).
- Discovery-reach changes: configurable SERP depth; a national-brand/retailer/manufacturer exclusion class added to default filters; and a documented operator-supplied competitor input (per line) with honest exclusion records.
- Report rendering of per-line competitive position in `report/render-team-report` and `report/render-client-report`, including a pinned per-line interleave for the client report's five-findings selection.
- Promotion + diff handling so `competitor-benchmark.csv` and `diff.json` carry the per-line shape within the nine-artifact allowlist, with a deliberate clean-break migration branch for old blended prior packs modeled on the existing baseline sentinel.
- An operator setup-time control for which lines receive a competitive run.
- Verification/regression coverage proving the single-line case is byte-equivalent to today and the multi-line case produces independent per-line cohorts and benchmarks.

## Inputs Reviewed

- `issues/open/single-cohort-benchmark.md` — seed report (source material).
- `planning/claude.md` and `planning/codex.md` — both independent positions, both rebuttal addendums, plus the operator-requested deeper rebuttal round on each side.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` — single-cohort discovery contract, default filters, run-level caps, flat exclusions.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md` — single-lens, single-cohort benchmark contract and its "Comparative Inheritance Limitation".
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` — live `project-cost` lane: `manifest.projected_quota_cost`, setup-supplied `discovery.competitor_pull_cap`, credentials-doctor gate.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md` — baseline sentinel fires only when the prior pack path does not exist; incompatible prior `schema_version` HALTs.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — phase order, promotion contract (nine artifacts), Skill Gap Analysis.
- `.claude/docs/reference-index.md` — parent-skill summary confirming `competitor-benchmark.json`, `diff-vs-prior-run`, and the nine-artifact promotion pack.
- `issues/config.yaml` — grounding configuration.

## Findings

1. **Discovery is single-cohort by construction.** `competitor-discovery.md` dedupes all candidates into one flat `manifest.competitors[]`; cluster provenance survives only as `DiscoveredCompetitor.source_clusters[]` and is never used to keep cohorts separate downstream. Depth is fixed (`limit=3`; run-level `manifest.discovery.discovery_cap: 15`); `competitor_pull_cap` (default 3) is run-level discovery state. Default filters exclude wikipedia/`*.gov`/`*.edu`/aggregators but **not** national retailers or manufacturers, so brand-dominated lines yield no locals in the shallow window. There is no first-class operator-supplied-competitor path. Exclusions are one flat `exclusions[]` audit list whose `SerpExclusionRecord` entries already carry `source_cluster_id`.
2. **Benchmark is single-lens and single-cohort by contract.** `competitor-benchmark.md` Locked Types emit one `CompetitorBenchmark` with six fields (`target_slug`, `target`, `competitors`, `cluster_shape`, `observations`, `competitor_count`). Its `## Comparative Inheritance Limitation` (lines 34–36) states competitors inherit the target's `service_tokens`, `location_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy` so the benchmark "uses one comparison lens," and accepts cross-vertical over-clustering as "a known comparative-analysis limitation." This is the systemic decision the issue reverses for multi-line clients.
3. **The limitation is invisible at the blueprint level.** The blueprint `## Skill Gap Analysis` reports `Gap Type: None` for backlink-analysis while the subroutine documents a real comparative limitation. This issue is the reconciliation: for multi-service-line targets it is a systemic gap, not accepted-by-design.
4. **Promotion and diff carry competitor shape, and the diff contract is stricter than first assumed.** The promotion contract promotes exactly nine artifacts including `competitor-benchmark.csv` and `diff.json`. `analysis/diff-vs-prior-run` returns the baseline sentinel **only** when the prior pack path does not exist (Procedure step 3) and HALTs on incompatible prior `schema_version` (step 5). An old blended pack at the same site path would therefore neither baseline nor diff cleanly against a segmented run — the migration boundary needs its own deliberate clean-break branch modeled on the sentinel, not a reuse of the first-run branch as-is.
5. **The cost surface is the merged `project-cost` lane, not the brief's original formula.** `ahrefs-cost-contract` has merged; `phases/whole-skill-setup.md` now dispatches `project-cost` before the credentials doctor, writes `manifest.projected_quota_cost` from bounded query profiles (`projected_quota_cost = sum(max(50, row_cap * sum(unique field unit costs)) * request_count)` with constants in `scripts/libraries/ahrefs-cost.ts`), and passes setup-supplied `discovery.competitor_pull_cap` to the projection. Fork 3's ceiling extends this lane; the superseded `target_pull_cost + (15 × 3 × per_endpoint_cost)` formula must not be revived.
6. **Two open P-draft siblings rewrite the same discovery surface.** `issues/open/serp-discovery-contract.md` (the documented SERP endpoint 404s against the live Ahrefs v3 API; endpoint/params/parser rewritten as one contract unit) and `issues/open/cluster-taxonomy-contract.md` (query derivation and cluster-vocabulary determinism — the semantics of this issue's cohort key) both edit the `analysis/competitor-discovery` procedure area Workstream 3 touches. Git will not flag semantic conflicts on different lines; sequencing is a planning obligation (see `## Dependencies`).

## Judge Synthesis

Both consultants converged on the same skeleton independently: `cluster_id` as the only cohort key with operator scoping and no named-line abstraction; `manifest.competitors[]` kept flat and deduped as the pull list with explicit cohort membership records as the benchmark authority; the existing bucket/cluster/observation computation looped per active cohort under a narrowed lens instead of a second classifier; the cost ceiling built on the merged `project-cost` projection; the segmented shape carried inside the existing `competitor-benchmark.csv` and `diff.json` within the nine-artifact allowlist; and the clean-break baseline across the migration boundary.

The two rebuttal rounds (the second operator-requested) resolved every contested point, in both directions:

- **Two-shape benchmark contract (Codex's objection, Claude conceded).** Claude's additive-optional `cohorts` field would have left the blended global `competitors`/`cluster_shape` alive inside segmented artifacts — two authorities, one of them the defect. The contract is two shapes: legacy `CompetitorBenchmark` byte-for-byte, or a distinct segmented shape with no global comparison fields.
- **Serialization discriminator (Claude's objection, Codex conceded).** Keying legacy serialization on "exactly one active cohort" would collapse an operator-scoped single-line run to legacy bytes, destroying `cohort_source` and the lens record the segmented contract exists to state. The discriminator is segmentation-inputs-present-in-setup; byte-equivalence is owed only to the unchanged no-added-input path.
- **Lean cohort records (Claude's objection, Codex conceded).** `discovery_cap` and `competitor_pull_cap` are run-level discovery state, exclusions are one flat audit list already carrying `source_cluster_id` per record, and cost disclosure is the run-level preflight projection. Per-cohort copies would recreate the dual-authority problem. Cohort records are membership authorities only, plus `queried_keyword` as genuinely per-cohort SERP state (Claude conceded this field in).
- **Cohort fields beyond the legacy six (Claude's objection, Codex conceded).** Each benchmark cohort carries its own `target` distribution (Codex's correction, Claude conceded), plus `cohort_source` and the per-line lens record — the honesty replacement for the retired global inheritance statement.
- **Lens scope (Claude's refinement, Codex accepted).** Per-line `service_tokens` + `cluster_taxonomy` slice; `location_tokens` + `body_scrape_sentinels` stay target-global unless implementation inspection proves real line-level state exists for them.
- **CSV vocabulary (Codex's objection, Claude conceded).** The machine-facing segmented column is `cluster_id`, not `line`; reports may say "service line."
- **Diff-contract correction (Codex's deeper round, confirmed against the live surface).** The existing sentinel fires only on a missing prior pack and schema mismatches HALT, so the migration adds a deliberate old-blended-pack clean-break branch modeled on the sentinel.
- **Sibling sequencing (Claude's objection, Codex accepted).** SERP-touching edits sequence after `serp-discovery-contract`; cohort-key semantics coordinate with `cluster-taxonomy-contract`; the operator-declared path and benchmark types proceed independently.

One fork survived to synthesis and is resolved here on evidence, not authorship:

### Fork: persist `cohort_key: "cluster_id"` on the segmented artifact?

**What this choice means:** whether the segmented JSON carries a self-describing constant naming its cohort key, alongside `schema_version: 2`.

**Claude:** drop it — `schema_version: 2` alone discriminates the union at the reader boundary, and `cohort_key` can never legally vary (Non-Goals forbid a parallel cohort scheme), so it is a constant restating a resolved fork as dead weight in every persisted artifact.

**Codex:** keep it for artifact self-description — downstream consumers read artifacts, not planning prose; but if omitted, compensate by making the segmented type name, JSON schema, CSV header, and verification fixtures all unambiguously cluster-keyed.

**Merged decision:** drop `cohort_key`, adopt Codex's compensation in full. The artifact is already saturated with the key's identity — the `cohorts` map is keyed by `cluster_id`, every cohort record carries a `cluster_id` field, and the segmented CSV column is `cluster_id` — so the constant adds no information a reader could act on. The compensation (cluster-keyed type name, schema, CSV header, and fixtures) is binding on implementation. Tradeoff accepted: a hypothetical future cohort-key change would need a `schema_version` bump rather than a field flip, which the Non-Goals make the correct cost.

## Decision

The pinned contract, binding on the implementation phase:

**Discovery.** `manifest.competitors[]` stays flat and deduped (one `DiscoveredCompetitor` per registrable domain, merged `source_clusters[]`); the pull pipeline is not re-keyed. Segmented runs additionally write `manifest.discovery.cohorts`, a map keyed by `cluster_id` in ascending order, each record carrying `cohort_source: "serp" | "operator"`, `members: competitor_slug[]`, and `queried_keyword` on SERP-sourced records only. SERP membership is derived deterministically from `source_clusters[]` at write time; after the write, the cohort record is the sole benchmark authority and `source_clusters[]` is pure provenance. Operator-declared lines carry explicit member lists and skip SERP for that line. Caps (`manifest.discovery.discovery_cap`, `manifest.discovery.competitor_pull_cap`), the flat `exclusions[]` audit list (each record already carrying `source_cluster_id`), and cost disclosure stay at their existing run-level homes. The map is absent on global runs — the single-line manifest is byte-identical.

**Setup inputs (all optional; absence means today's global behavior).** `discovery.competitive_lines: cluster_id[]` (which lines get a competitive run), `discovery.declared_competitors: Record<cluster_id, {host, registrable_domain?}[]>` (normalized through the existing slug-derivation rule), `discovery.serp_depth` (default 3 = today's `limit=3`), `discovery.max_discovery_units` (operator per-run ceiling).

**Serialization discriminator.** Presence of `discovery.competitive_lines` or `discovery.declared_competitors` in setup selects the segmented shapes — even when exactly one cohort results. Absence of both selects the legacy shapes byte-for-byte.

**Benchmark types.**

```typescript
interface SegmentedCompetitorBenchmark {
  schema_version: 2;
  target_slug: string;
  cohorts: Record<string, CompetitorBenchmarkCohort>; // keyed by cluster_id, ascending
}

interface CompetitorBenchmarkCohort {
  cluster_id: string;
  cohort_source: "serp" | "operator";
  lens: { service_tokens: string[]; cluster_taxonomy_scope: string };
  target: BucketDistribution;
  competitors: Record<string, BucketDistribution>;
  cluster_shape: Record<string, ClusterCoverage>;
  observations: BenchmarkObservation[];
  competitor_count: number;
}
```

Legacy `CompetitorBenchmark` keeps its six fields verbatim with no added discriminator. Readers use a discriminated union on the presence of `schema_version: 2`. Per-line observation IDs are namespaced `<observation_id>@line:<cluster_id>`, mirroring the existing `<endpoint_id>@competitor:<slug>` convention. A cohort with no found/declared competitors reuses the existing no-competitor branch semantics per cohort (empty `competitors`, empty `observations`, `competitor_count: 0`) and never borrows another line's members.

**Lens.** Per cohort: `service_tokens` and the `cluster_taxonomy` slice scoped to the cohort's `cluster_id`; `location_tokens` and `body_scrape_sentinels` target-global. The `## Comparative Inheritance Limitation` section is rewritten to state the honest residual for segmented runs and the unchanged statement for legacy runs.

**Cost.** One extension of `project-cost` / `scripts/libraries/ahrefs-cost.ts`: projected spend adds active cohort count × `serp_depth` SERP calls plus deduped competitor pulls (a domain in three cohorts is pulled once, bounded by run-level `competitor_pull_cap`); `discovery.max_discovery_units` gates at the existing credentials-doctor checkpoint with the projection disclosed through `manifest.projected_quota_cost`. No parallel quota formula.

**Filters.** `filter_national_brands` added as a default-filter class alongside the existing classes; drops recorded as `SerpExclusionRecord` with `matched_filter_rule` and `filter_source: "default"`; analyst opt-outs flow through the existing `filter_overrides[]` channel.

**CSV, diff, reports.** Segmented `competitor-benchmark.csv` gains a leading `cluster_id` column; legacy CSV is unchanged. Segmented-to-segmented diffs key rows on the composite (`cluster_id`, existing row key). The migration boundary gets a deliberate clean-break branch: when the prior pack is an old blended pack and the current run is segmented, emit a migration baseline notice modeled on the existing `BaselineSentinel` instead of half-parsing or HALTing on schema mismatch. The team report renders per-line cohort tables; the client report summarizes per-line position qualitatively, with the five-findings selection extended by a pinned interleave (round-robin across targeted lines in ascending `cluster_id` order, then the existing selection order within each line). Determinism rule everywhere: cohort iteration is `cluster_id` ascending (JSON map emission, CSV row order, observation order, report section order).

## Dependencies

- **Merged (satisfied):** `ahrefs-cost-contract` — the live `project-cost` lane is the surface Fork 3 extends.
- **Open, same-surface (sequencing binding):** `serp-discovery-contract` (P-draft) — the documented SERP endpoint 404s live; configurable depth, brand filters, and any SERP query/parser edits in Workstream 3 land **after** it merges. `cluster-taxonomy-contract` (P-draft) — rewrites query derivation and cluster-vocabulary determinism; the cohort key's semantics must be coordinated with it before implementation pins cohort derivation.
- **Independent (may land first):** the operator-declared-competitor path, the cohort model, the benchmark types, the lens, CSV/diff/report changes — none touch the SERP endpoint surface, and the declared path is the immediate workaround for brand-dominated lines.

## Detailed Checklist

### Workstream 1 — Per-line cohort model (core)

- [ ] Keep `manifest.competitors[]` flat/deduped as the pull list; no re-keying of the pull pipeline; `raw/competitors/<slug>/` stays the physical pull cache, referenced by multiple cohorts when membership warrants.
- [ ] Add `manifest.discovery.cohorts` (map keyed by ascending `cluster_id`; fields `cohort_source`, `members[]`, `queried_keyword` on SERP records only), written only when segmentation inputs are present; derive SERP membership deterministically from `source_clusters[]` at write time.
- [ ] Keep caps, the flat `exclusions[]` list, and cost disclosure at their existing run-level homes; no per-cohort copies.
- [ ] Add `SegmentedCompetitorBenchmark` / `CompetitorBenchmarkCohort` exactly as pinned in `## Decision`; legacy `CompetitorBenchmark` six fields untouched, no discriminator added to legacy JSON.
- [ ] Implement the segmentation-inputs serialization discriminator (presence of `discovery.competitive_lines` or `discovery.declared_competitors`).
- [ ] Golden-copy fixture proving single-line `manifest.json`, `competitor-benchmark.json`, and `competitor-benchmark.csv` are byte-identical to today.

### Workstream 2 — Per-line comparison lens

- [ ] Scope `service_tokens` and the `cluster_taxonomy` slice per cohort; keep `location_tokens` and `body_scrape_sentinels` target-global unless implementation inspection proves line-level state exists.
- [ ] Loop the existing bucket/cluster/observation computation per active cohort; do not introduce a parallel classifier; compute the per-cohort `target` distribution under that cohort's lens.
- [ ] Namespace per-line observation IDs `<observation_id>@line:<cluster_id>`; per-cohort empty branch mirrors the existing no-competitor branch.
- [ ] Rewrite `## Comparative Inheritance Limitation` to state the segmented residual honestly and keep the accurate legacy statement.
- [ ] Confirm cross-vertical over-clustering no longer occurs when lines are segmented.

### Workstream 3 — Discovery reach (sequenced after `serp-discovery-contract` for SERP-touching items)

- [ ] Add setup inputs `discovery.competitive_lines[]`, `discovery.declared_competitors`, `discovery.serp_depth` (default 3), `discovery.max_discovery_units`; declared lines skip SERP; declarations normalize through the existing slug-derivation rule (multi-segment-TLD override documented). The declared path has no SERP dependency and may land first.
- [ ] Extend `project-cost` / `scripts/libraries/ahrefs-cost.ts` to project cohorts × depth + deduped pulls; ceiling gates at the credentials-doctor checkpoint; disclosure via `manifest.projected_quota_cost`. One cost lane only.
- [ ] Add the `filter_national_brands` default class, distinct from the aggregator list; exclusions keep `matched_filter_rule` + `filter_source`; analyst opt-outs via `filter_overrides[]`.
- [ ] Sequence SERP depth/query/parser edits after `serp-discovery-contract`; coordinate cohort-key semantics with `cluster-taxonomy-contract` before pinning cohort derivation.

### Workstream 4 — Reporting + promotion + diff

- [ ] Render per-line cohort tables in `report/render-team-report`; qualitative per-line position in `report/render-client-report` with the pinned five-findings round-robin interleave (ascending `cluster_id`, then existing selection order within each line).
- [ ] Segmented `competitor-benchmark.csv`: leading `cluster_id` column; legacy CSV byte-identical; promotion allowlist stays at exactly nine artifacts.
- [ ] `analysis/diff-vs-prior-run` + `run-diff-contract`: composite (`cluster_id`, row key) diff keys for segmented-to-segmented; add the deliberate old-blended-pack clean-break branch modeled on `BaselineSentinel` (the existing sentinel fires only on a missing prior pack; schema mismatch HALTs — do not reuse those branches as-is).
- [ ] Lock cohort iteration to ascending `cluster_id` across JSON emission, CSV rows, observations, and report sections.

### Workstream 5 — Verification and regression

- [ ] Prove the single-line case byte-equivalent to today with zero added required input (golden-copy fixtures from Workstream 1).
- [ ] Multi-line fixture with at least two active cohorts — one SERP-sourced, one operator-declared — proving no cross-line member or vocabulary leakage and honest empty-cohort reporting.
- [ ] Fixture proving an operator-scoped single-line run serializes as the segmented shape with one cohort (discriminator correctness).
- [ ] Promotion smoke passes (clean, poison, unjustified, cumulative) on a segmented pack; diff-readiness on the promoted pack; migration clean-break fixture against an old blended prior pack.
- [ ] Update subroutine `## Verification` checklists and the blueprint `## Skill Gap Analysis` reconciliation; keep the segmented type name, JSON schema, CSV header, and fixtures unambiguously cluster-keyed (the `cohort_key` compensation).

## Acceptance Criteria

- A multi-service-line audit produces, for each operator-targeted line, a competitor cohort and a benchmark scoped to that line, reported independently.
- Competitors discovered/declared for one line are never silently used as the comparison set for another line.
- Each line's benchmark is computed under that line's comparison lens (per-line `service_tokens` + `cluster_taxonomy` slice; target-global `location_tokens` + `body_scrape_sentinels`); cross-vertical over-clustering no longer occurs for the multi-line case.
- An operator can supply known competitors for a line directly, without hand-editing run artifacts mid-flight; declared competitors replace SERP discovery for that line.
- Discovery can surface local competitors in brand-dominated lines via configurable depth (bounded by an operator-set per-run ceiling with preflight disclosure through the `project-cost` lane) and a national-brand exclusion class.
- A single-service-line client with no segmentation inputs produces output byte-equivalent to today's, with no added required input; an operator-scoped run — even with one line — serializes as the segmented shape so `cohort_source` and the lens record survive into the artifact.
- The operator can choose which lines (keyed to `cluster_id`) receive a competitive run.
- Reports and the promoted competitor artifacts express the per-line structure; the promotion allowlist holds at nine artifacts; the first segmented run against an old blended pack takes the deliberate clean-break baseline branch, and segmented-to-segmented diffs resume next run.

## Done Means

- The two-shape benchmark contract is implemented exactly as pinned: legacy bytes on the unchanged path, the segmented shape whenever segmentation inputs are present.
- The per-line lens retires the comparative-inheritance limitation for multi-line clients with an honest residual statement.
- Discovery can find or accept per-line competitors in brand-dominated lines, with honest run-level exclusion records and one cost lane.
- Per-line position renders in both reports and survives promotion within the nine-artifact allowlist; the migration-boundary diff behavior is implemented and fixtured.
- The operator can scope which lines get a competitive run; clients without segmentation inputs see no new ceremony.
- Verification proves the degenerate single-line case, the segmented multi-line case, and the one-cohort segmented case.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

## Doc/Code Tensions

- `analysis/competitor-benchmark.md` records the single-lens, single-cohort behavior as a "known comparative-analysis limitation" (`## Comparative Inheritance Limitation`, lines 34–36), confirmed verbatim against the live surface, while the blueprint `## Skill Gap Analysis` reports `Gap Type: None` for backlink-analysis. A real subroutine-level comparative limitation is reported as "no gap" at the blueprint level; this issue is the reconciliation. (diverged)
- `analysis/competitor-discovery.md` retains cluster provenance only as the `source_clusters[]` annotation on a deduped flat `manifest.competitors[]`, confirmed verbatim; the annotation exists but is never consumed to keep cohorts separate downstream — the structural collapse the seed reports. (confirmed)
- The brief's earlier Findings cited the setup quota formula `target_pull_cost + (15 × 3 × per_endpoint_cost)`; the live surface is the merged `project-cost` projection (`whole-skill-setup.md` lines 58–64, `scripts/libraries/ahrefs-cost.ts`). Resolved in this synthesis: all cost work targets the projection lane; the old formula is retired vocabulary. (diverged, resolved)
- Both consultants' first-round assumption that the existing first-run baseline branch covers old blended prior packs diverged from the live contract: `diff-vs-prior-run.md` returns `BaselineSentinel` only when the prior pack path does not exist (step 3) and HALTs on incompatible prior `schema_version` (step 5), confirmed this pass. Resolved in this synthesis: the migration adds a deliberate clean-break branch modeled on the sentinel. (diverged, resolved)

## Addendum Log

- 2026-06-08 — Issue created from seed `issues/open/single-cohort-benchmark.md` (single-issue import; seed explicitly rejects a forced series because three of four workstreams touch `competitor-discovery`, so `files_disjoint` does not hold). Grounding anchors re-resolved against live surfaces; both seed-asserted contracts confirmed against `competitor-discovery.md` and `competitor-benchmark.md`, and the blueprint "no gap" tension confirmed.
- 2026-06-08 — Planning grill pass invoked ("Grill me if needed"): four material forks raised to the operator (cohort key + activation model; operator-supplied competitor semantics; discovery-cost posture; diff-vs-prior-run migration boundary).
- 2026-06-08 — Grill round 1 resolved: Fork 1 = cluster-keyed, operator-scoped; Fork 2 = operator-supplied competitors replace SERP for their line; Fork 3 = operator-set discovery-cost ceiling with preflight disclosure; Fork 4 = clean-break diff with baseline sentinel. Folded into Scope, Non-Goals, Acceptance Criteria, and the checklist.
- 2026-06-09 — Cross-issue dependency recorded against the then-open `ahrefs-cost-contract` seed (same cost surface, opposite directions; sequence after it).
- 2026-06-10 — Planning synthesis. Both independent positions plus both rebuttal addendums plus the operator-requested deeper rebuttal round evaluated. Skeleton convergence adopted; cross-conceded points pinned (two-shape contract, segmentation-inputs discriminator, lean run-level cohort homes, per-cohort target/lens/source fields, `cluster_id` CSV column, single `project-cost` lane, diff clean-break correction, sibling sequencing). Final fork resolved on evidence: `cohort_key` constant dropped with Codex's cluster-keyed-naming compensation made binding. `ahrefs-cost-contract` dependency confirmed merged; stale formula retired from Findings. Phase remains P-synth awaiting operator approval to advance to I-draft.
