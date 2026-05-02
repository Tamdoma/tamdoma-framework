# Planning Plan — 07 backlink-audit-competitor-pass

## User Intent Snapshot

**Requested change.** Add the competitor-discovery, competitor-pull, and competitor-benchmark layer so the blueprint can produce a competitor benchmark in both API mode (auto-discovery from SERPs) and CSV mode (user-supplied competitor folders). Wire the benchmark subroutine that produces the comparative output both reports consume.

**Outcome sought.** API mode auto-discovers the top three SERP competitors per top-five keyword cluster, deduplicates by registrable domain, and pulls anchors, referring-domains, and backlinks for each. CSV mode reads competitor identities from whichever full three-file competitor folders the user dropped under `raw/competitors/<competitor-slug>/`. The benchmark subroutine produces a structured `CompetitorBenchmark` that [12] (team report) and [13] (client report) render with their own templates, and that [10]'s diff can use to track competitor drift across runs.

**Why this matters now.** Competitor benchmarking is a central section in both reports per the Buffalo run. Without [07] landing, [12] has nothing to render in the Competitor Benchmark section, [10]'s diff cannot include competitor drift, and [08]'s patent detectors have no competitor input to run against later.

**Constraints and exclusions.**
- API mode auto-discovery uses Ahrefs (or equivalent SERP endpoint). Top three per top five clusters; dedupe by registrable domain (eTLD+1).
- CSV mode does NOT auto-discover. Competitors are whichever folders the user dropped.
- CSV-mode dispatch in [04]'s `prep/csv-ingest-doctor` and [05]'s `data/csv-normalise` extends to recognise competitor folders. This sub-issue augments those subroutines, not replaces them.
- Competitor classification and clustering reuse [06]'s `analysis/anchor-classification` and `analysis/anchor-cluster-keywords`; do not re-implement.
- All competitor-pull writes go to `raw/competitors/<competitor-slug>/` under the run's timestamp folder, mirroring the target's three-file shape.
- Competitor pulls reuse the same Ahrefs endpoint contracts as the target (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`).
- Competitor `BacklinkPull.manifest.target_site_tokens` describes the competitor's own brand and domain tokens; `cluster_taxonomy` is inherited from the audit target so service-intent matching stays comparable.

**Decision trigger.** Both consultants converged after one rebuttal round and a user-requested rebuttal-of-rebuttal round. Synthesis below resolves the residual opens. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/competitor-discovery` — API mode only. Reads top-five clusters by summed exact-match refdomains from the target's classified anchors, queries Ahrefs/SERP for each cluster's primary keyword, applies the filter list, deduplicates by registrable domain, produces a discovery artifact with per-candidate exclusion records.
- `subroutines/data/ahrefs-competitor-pull` — orchestrating subroutine that iterates discovered competitors and reuses the three target-side endpoint subroutines (anchors, referring-domains, backlinks) per competitor. Writes to `raw/competitors/<competitor-slug>/` and accumulates quota cost into `manifest.json`.
- CSV-mode dispatch: extend `prep/csv-ingest-doctor` to optionally validate `raw/competitors/<slug>/{anchors.csv, referring-domains.csv, backlinks.csv}` when the directory is present. Extend `data/csv-normalise` to produce one `BacklinkPull` per competitor folder alongside the target's `BacklinkPull`.
- `subroutines/analysis/competitor-benchmark` — runs [06] per competitor with competitor-owned tokens, then merges target and competitor clustered anchors into a `CompetitorBenchmark` artifact for [12]/[13].
- Update `prep/ahrefs-credentials-doctor` ([04]) so its quota minimum accounts for the competitor discovery cap.

Out of scope:

- Competitor classification/clustering logic (just calls [06]'s subroutines per competitor).
- Competitor patent detectors ([08] runs over competitors as a downstream issue).
- Competitor diffing across runs ([10]).
- Final report-prose generation ([12], [13]). Benchmark emits structured observation IDs and facts; renderers own template + voice.

## Non-goals

- Do not run discovery in CSV mode. The user's folder list is the discovery result.
- Do not require competitors at preflight. A run without competitors still produces a valid (smaller) report.
- Do not pull more than three competitors per cluster pre-dedupe. Dedupe across clusters can reduce the unique set; per-cluster ceiling is fixed at three.
- Do not let the benchmark subroutine emit final renderer prose. It emits structured observation records.
- Do not collapse the override-record audit and the per-candidate exclusion audit into one shape. They answer different audit questions.

## Deliverables

### Discovery contract (`subroutines/analysis/competitor-discovery/SUBROUTINE.md`)

**Cluster ranking.** Read classified anchors from [06]. Group exact-match-bucket rows by `cluster_id`. For each cluster, sum the `refdomains` field across rows. Sort clusters by summed exact-match refdomains, descending; ties broken by `cluster_id` ascending. Take top five.

**Per-cluster keyword choice.** The cluster's primary keyword is the highest-frequency anchor token within the cluster's exact-match rows. Ties broken alphabetically. Documented in subroutine config.

**SERP candidate filtering.** For each top-5 cluster, query the SERP endpoint and take top three organic results. Apply the filter list (see below) to drop ineligible candidates. Filtered candidates are dropped from the final list and recorded with reasons in the discovery artifact's sibling `exclusions[]` array. If fewer than three candidates pass per cluster, take what passes; record the realised count in `manifest.json`.

**Dedupe.** Deduplicate the union of surviving candidates by registrable domain (eTLD+1). Same registrable domain across multiple clusters collapses into one competitor record with merged `source_clusters[]`.

**Output shape:**

```typescript
interface DiscoveredCompetitor {
  competitor_slug: string;
  host: string;
  registrable_domain: string;
  source_clusters: {
    cluster_id: string;
    queried_keyword: string;
    serp_rank_at_discovery: number;  // 1, 2, or 3
  }[];
}

interface DiscoveryArtifact {
  competitors: DiscoveredCompetitor[];
  exclusions: SerpExclusionRecord[];
  realised_count: number;
  discovery_cap: number;
}

interface SerpExclusionRecord {
  candidate_host: string;
  registrable_domain: string;
  source_cluster_id: string;
  serp_rank_at_discovery: number;
  matched_filter_rule: string;        // e.g. "filter_aggregators:yelp.com"
  filter_source: "default" | "override";
}
```

### Filter list (in subroutine config + manifest overrides)

Default config (populated, not empty):

```yaml
filter_self_and_subdomains: true       # always applied; not overridable
filter_domains:
  - wikipedia.org
  - en.wikipedia.org
  - "*.gov"
  - "*.edu"
filter_aggregators:
  - yelp.com
  - bbb.org
  - yellowpages.com
  - manta.com
  - thumbtack.com
```

Per-target manifest overrides are explicit, recorded, and audited. Override record shape:

```typescript
interface FilterOverrideRecord {
  filter_id: string;                    // e.g. "filter_aggregators"
  action: "disable" | "extend" | "remove_entry";
  reason: string;                       // analyst-supplied
  affected_patterns: string[];          // domains or wildcard patterns
  override_source: "manifest";
}
```

Recorded once at run start in `manifest.json.filter_overrides[]`. The per-candidate `SerpExclusionRecord` continues to fire during discovery and references which rule (default or override) matched. The two record types are kept distinct because they answer different audit questions: "what did the analyst change about the filter for this run?" vs "which SERP candidates got dropped and why?"

### Pull contract (`subroutines/data/ahrefs-competitor-pull/SUBROUTINE.md`)

**Input.** Competitor list — populated by `competitor-discovery` in API mode, populated by `csv-normalise` in CSV mode.

**Per-competitor work.** For each competitor, call the same three Ahrefs endpoint subroutines as the target pull, with the competitor's host as input:

- `data/ahrefs-anchors-pull` → `raw/competitors/<slug>/anchors.csv`
- `data/ahrefs-referring-domains-pull` → `raw/competitors/<slug>/referring-domains.csv`
- `data/ahrefs-backlinks-pull` → `raw/competitors/<slug>/backlinks.csv`

Endpoint select fields and canonical CSV headers stay identical to the target pull contracts; this is an orchestration layer, not a new endpoint family.

**Quota.** Accumulate cost into `manifest.json.cumulative_quota_cost`, with the same missing-cost-header recording behaviour as target pulls. Each endpoint pull records its own line item; competitor pulls are not bundled.

**Failure.** Endpoint failure for one competitor records the failure under that competitor's slug and proceeds with remaining competitors. Discovery records `realised_count` after the pull pass so the benchmark knows how many usable competitors landed.

### CSV-mode dispatch extensions

**`prep/csv-ingest-doctor`** (extends [04]):

- After validating `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv` for the target, check whether `raw/competitors/` exists.
- Directory absence is fine — that's a no-competitor run.
- When present, every subfolder must contain all three CSVs (`anchors.csv`, `referring-domains.csv`, `backlinks.csv`) with the same required-column header validation as the target.
- Failure inside any competitor folder is structured (folder slug + missing files / failed columns), and blocks the run.

**`data/csv-normalise`** (extends [05]):

- Always returns the target's `BacklinkPull` from the run's `raw/anchors.csv` + `raw/referring-domains.csv` + `raw/backlinks.csv`.
- When `raw/competitors/` is present, also returns `Record<competitor_slug, BacklinkPull>` keyed by folder slug. Each competitor `BacklinkPull` is contract-identical to the target — same `anchors`, `referring_domains`, and `links` shape.
- Each competitor `BacklinkPull.manifest.competitor_slug` is set to the folder slug.
- `BacklinkPull.manifest.target_site_tokens` for a competitor describes the competitor's own brand and domain tokens (see token-derivation rules below). `cluster_taxonomy` is inherited from the audit target.

### Token-derivation rules

- **API mode.** Brand tokens for a discovered competitor derive from `[registrable_domain second-level label] + [first salient noun phrase from the SERP result's title tag]`. Subroutine config can disable the title-derived token if it produces noise; falls back to the registrable-domain label alone.
- **CSV mode.** A competitor folder may include an optional `manifest.json` sidecar with `brand_tokens: string[]`. When present, those tokens replace the host-derived guess. When absent, fall back to the registrable-domain second-level label.
- Either mode never reuses the audit target's brand tokens for a competitor.

### Slug rule

Competitor slug derivation:

1. Take the canonical hostname after URL normalisation.
2. Lowercase it.
3. Strip exactly one leading `www.`.
4. Replace dots and any filesystem-unsupported characters with `-`.
5. Collapse repeated `-` into a single `-`.
6. Preserve the TLD.

Examples: `Acme-PestControl.com` → `acme-pestcontrol-com`; `www.example.co.uk` → `example-co-uk`; `news.acme.com` → `news-acme-com` (but registrable-domain dedupe collapses it back to `acme-com` if `acme.com` itself is also in the candidate set).

Equal slugs across discovery hits collapse to one competitor record with merged `source_clusters[]`. Slugs are never suffixed for collision.

### Benchmark contract (`subroutines/analysis/competitor-benchmark/SUBROUTINE.md`)

**Input.** Target's classified anchors (from [06]) plus, for each competitor, that competitor's classified anchors (run [06] per competitor with that competitor's tokens and the inherited cluster taxonomy).

**Output:**

```typescript
interface CompetitorBenchmark {
  target_slug: string;
  target: BucketDistribution;
  competitors: Record<string, BucketDistribution>;       // keyed by competitor_slug
  cluster_shape: Record<string, ClusterCoverage>;        // keyed by cluster_id
  observations: BenchmarkObservation[];
  competitor_count: number;                              // realised count after pulls
}

interface BucketDistribution {
  branded: number;
  naked_url: number;
  exact_match: number;
  generic: number;
  other_spam: number;
  total: number;
}

interface ClusterCoverage {
  target_count: number;
  competitor_counts: Record<string, number>;             // keyed by competitor_slug
}

interface BenchmarkObservation {
  observation_id: string;          // e.g. "branded_share_vs_competitor_median"
  facts: Record<string, number | string>;
  applicable_reports: ("team" | "client")[];
}
```

**Persistence.** The benchmark also writes a serialisable artifact (`competitor-benchmark.json`) under the run's `analysis/` folder so [10]'s diff and [12]/[13]'s renderers can read it without re-running the subroutine.

**No-competitor branch.** When the competitor list is empty (CSV mode without competitor folders, or API mode where every SERP candidate was filtered), the benchmark returns the target distribution, an empty `competitors` map, an empty `cluster_shape`, an empty `observations[]`, and `competitor_count: 0`. The renderer in [12]/[13] reads `competitor_count` and either renders a "no competitor data this run" notice or skips the section.

### [04] credentials-doctor amendment

`prep/ahrefs-credentials-doctor`'s quota-minimum rule extends to:

`required_quota = target_pull_cost + (discovery_cap × per_competitor_endpoint_count × per_endpoint_cost)`

Where `discovery_cap = 5 clusters × 3 candidates = 15` pre-dedupe and `per_competitor_endpoint_count = 3`. The doctor refuses to start the run if available quota is below this threshold. After discovery, the realised competitor count is written back to `manifest.json` so post-run quota accounting reconciles to actual cost.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- Buffalo competitor benchmark section reference.
- Live `data/csv-normalise`, `analysis/anchor-classification`, and `analysis/anchor-cluster-keywords` subroutine contracts.
- Ahrefs SERP endpoint contract.
- Both consultant independent positions plus both rebuttal addendums plus Claude's user-requested rebuttal-of-rebuttal.

## Findings

- The seed binds API-mode discovery to "top three SERP competitors for the top five clusters." Pre-dedupe ceiling 5 × 3 = 15; post-dedupe typical 8–12. Three Ahrefs endpoints per competitor means competitor pulls dominate quota; [04]'s minimum has to account for this.
- The Buffalo report did not formally include a competitor benchmark section; this is new contract work, grounded in the seed's specification.
- Competitor classification using the audit target's brand tokens silently miscategorises competitor anchors. The classifier already accepts `target_site_tokens` per pull, so the fix is to populate competitor-owned tokens at normalisation time, not to fork the classifier.
- Cluster ranking by anchor-row count under-weights clusters with deep refdomain breadth. Switching to summed exact-match `refdomains` is more faithful to backlink-portfolio reality and uses an existing `AnchorSummaryRow` field, so it costs nothing to implement.
- SERP volatility is the dominant phantom-diff risk for [10]. Recording `serp_rank_at_discovery` per source cluster makes the volatility visible without re-architecting the diff.
- Competitor folders that mirror the target's three-file shape preserve DRY reuse of [05]'s `csv-normalise` and [06]'s classifier, and keep [08]'s patent detectors viable on competitors later.

## Judge synthesis

Both consultants converged on the structural shape after one rebuttal round and one rebuttal-of-rebuttal round. Settled decisions:

- **Discovery and benchmark are separate subroutines.** Discovery is API-mode-only. Benchmark is mode-agnostic and consumes a normalised competitor list regardless of source.
- **Competitor folders use the full three-file shape.** Two-file shape was rejected because it forces either a partial `BacklinkPull` (silent contract violation against [05]) or a parallel `CompetitorBacklinkPull` type (parallel-path complexity that breaks DRY for [06] and forecloses [08]).
- **Cluster ranking uses summed exact-match refdomains, ties by `cluster_id` ascending.** Refdomain footprint reflects backlink-portfolio reality more faithfully than anchor-row count and stays deterministic.
- **Competitor `target_site_tokens` are competitor-owned. `cluster_taxonomy` is inherited from the audit target.** Reusing target tokens silently miscategorises competitor anchors; this is a correctness fix.
- **Dedupe by registrable domain. Slug derived from canonical hostname.** Raw host-string dedupe misses `www.` and subdomain variants; the canonical-hostname rule plus collapse-equal-slugs handles collisions cleanly.
- **Observations are structured records, not pre-rendered prose.** `BenchmarkObservation` carries `observation_id`, `facts`, and `applicable_reports`. Renderer voice and templates stay in [12]/[13].
- **Filter audit uses two record types, not one.** `manifest.json.filter_overrides[]` records configuration deltas at run start. The discovery artifact's `exclusions[]` records per-candidate filter outcomes during discovery. Each answers a different audit question.
- **Filter default is populated, not empty.** B2C service verticals — Tamdoma's common consumer pattern — have aggregator-dominated SERPs. An empty default makes API mode structurally broken for those runs. The structured override record makes per-target deviation safe and visible.
- **[04] quota-minimum extends to include the competitor discovery cap.** Without this, runs pass preflight and starve mid-competitor-pull.
- **Pull subroutine is an orchestration layer.** It reuses the three existing endpoint subroutines per competitor; no new endpoint contracts.
- **No-competitor branch is explicit.** Empty competitor list yields a valid, smaller benchmark; report renderers gate the section on `competitor_count`.

Open dependencies (not [07] decisions, but flagged):

- **Observation template registry location.** [12] (team) and [13] (client) need different templates for the same `observation_id`. Recommend a shared registry under [12]'s family keyed by `(observation_id, report_audience)` so [12] and [13] do not drift. This is a [12]/[13] implementation choice, not a [07] blocker.

## Decision

Proceed with [07] under the locked contracts above. No residual user choice required — both consultants converged after the rebuttal-of-rebuttal round. Implementation planning can begin once the user approves this synthesised brief.

## Detailed checklist

**Workstream A — Discovery subroutine.**

- [ ] Create `subroutines/analysis/competitor-discovery/SUBROUTINE.md`.
- [ ] Document cluster ranking: summed exact-match `refdomains` per cluster, ties by `cluster_id` ascending, top five.
- [ ] Document per-cluster keyword: highest-frequency anchor token in the exact-match bucket of that cluster, ties alphabetically.
- [ ] Document SERP top-three rule with filter application.
- [ ] Document dedupe by registrable domain (eTLD+1).
- [ ] Specify the `DiscoveredCompetitor` and `DiscoveryArtifact` shapes including `serp_rank_at_discovery`, `registrable_domain`, and the sibling `exclusions[]` array.
- [ ] Specify `SerpExclusionRecord` shape with `matched_filter_rule` and `filter_source`.
- [ ] Document the populated default filter list (self-and-subdomains, Wikipedia, .gov, .edu, B2C aggregators).
- [ ] Document the manifest override format (`FilterOverrideRecord`) and its `filter_overrides[]` location in `manifest.json`.
- [ ] Document the realised-count and discovery-cap fields in the discovery artifact.
- [ ] Specify behaviour when a cluster yields fewer than three surviving candidates: take what passes, record realised count, do not error.

**Workstream B — Pull subroutine.**

- [ ] Create `subroutines/data/ahrefs-competitor-pull/SUBROUTINE.md`.
- [ ] Document orchestration over the three target-side endpoint subroutines (`ahrefs-anchors-pull`, `ahrefs-referring-domains-pull`, `ahrefs-backlinks-pull`).
- [ ] Specify per-competitor write paths: `raw/competitors/<slug>/{anchors.csv, referring-domains.csv, backlinks.csv}`.
- [ ] Specify quota accumulation per endpoint into `manifest.json.cumulative_quota_cost`, identical line-item shape to target pulls.
- [ ] Specify per-competitor failure isolation: one competitor's endpoint failure does not block other competitors.
- [ ] Specify slug derivation rule (lowercase, strip leading `www.`, replace dots and unsupported chars with `-`, collapse repeats, preserve TLD).
- [ ] Specify slug-collision behaviour: equal slugs collapse with merged `source_clusters[]`.

**Workstream C — CSV-mode dispatch extension.**

- [ ] Update `prep/csv-ingest-doctor` contract to recognise `raw/competitors/` as optional at the directory level and strict inside every present folder (require all three CSVs with target-equivalent header validation).
- [ ] Update `data/csv-normalise` contract to return target `BacklinkPull` plus optional `Record<competitor_slug, BacklinkPull>` map.
- [ ] Specify that target-only runs (no `raw/competitors/`) keep the existing target-only return shape.
- [ ] Specify that each competitor `BacklinkPull.manifest.competitor_slug` is set to the folder slug.
- [ ] Specify the token-derivation rule per mode: API mode derives from registrable-domain label + SERP title; CSV mode reads optional sidecar `manifest.json` with `brand_tokens`, falls back to registrable-domain label.
- [ ] Specify that competitor `BacklinkPull.manifest.cluster_taxonomy` is inherited from the audit target's `BacklinkPull.manifest.cluster_taxonomy`.

**Workstream D — Benchmark subroutine.**

- [ ] Create `subroutines/analysis/competitor-benchmark/SUBROUTINE.md`.
- [ ] Document running [06] (`anchor-classification` + `anchor-cluster-keywords`) per competitor with that competitor's tokens and the inherited taxonomy.
- [ ] Specify `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, and `BenchmarkObservation` shapes.
- [ ] Specify `observation_id` is a stable string and the benchmark only emits structured facts; final prose lives in [12]/[13].
- [ ] Persist the benchmark to `analysis/competitor-benchmark.json`.
- [ ] Specify the no-competitor branch (empty `competitors`, empty `cluster_shape`, empty `observations`, `competitor_count: 0`).

**Workstream E — Credentials-doctor amendment.**

- [ ] Update `prep/ahrefs-credentials-doctor` contract so its quota minimum includes the competitor discovery cap: `target_pull_cost + (discovery_cap × per_competitor_endpoint_count × per_endpoint_cost)`.
- [ ] Specify that the realised competitor count is written back to `manifest.json` after discovery for post-run reconciliation.

**Workstream F — Registration.**

- [ ] Run `meta-update-skill-subroutines` to register `competitor-discovery`, `ahrefs-competitor-pull`, and `competitor-benchmark`.
- [ ] Update `prep/csv-ingest-doctor` and `data/csv-normalise` subroutine contracts in their existing locations to document the CSV-mode extension.
- [ ] Update `prep/ahrefs-credentials-doctor` subroutine contract to document the quota-minimum amendment.

**Workstream G — Verification.**

- [ ] API-mode discovery against fixture target with mocked SERP response: produces a deterministic competitor list given fixed input; refdomain ranking selects expected top-five clusters; dedupe by registrable domain works.
- [ ] Self-filter drops the audit target and target subdomains every run.
- [ ] `serp_rank_at_discovery`, `queried_keyword`, and `cluster_id` recorded for every discovered competitor.
- [ ] `SerpExclusionRecord` written for every dropped SERP candidate with the correct `matched_filter_rule` and `filter_source`.
- [ ] CSV mode with two competitor folders dropped into the canonical fixture: `csv-ingest-doctor` validates them, `csv-normalise` produces three `BacklinkPull` values (target + two competitors), benchmark runs.
- [ ] Run without competitors: `csv-ingest-doctor` accepts the absent directory, `csv-normalise` returns target-only, benchmark returns the no-competitor branch, [12]/[13] handles `competitor_count: 0` cleanly.
- [ ] Quota cost accumulates honestly across competitor pulls; missing-cost-header logging behaves identically to target pulls.
- [ ] Classifier reuse on a competitor: a competitor whose anchors would be misclassified under target tokens is correctly classified under competitor-owned tokens.
- [ ] Duplicate slug fixture: two SERP hits under the same registrable domain collapse to one competitor record with merged `source_clusters`.
- [ ] [04] quota-minimum rule rejects a fixture run with quota below `target + 15 × 3 × per_endpoint_cost`.
- [ ] Manifest override fixture: a per-target override of `filter_aggregators` records a `FilterOverrideRecord` and the affected SERP candidates that previously filtered now pass; both states audit-trailed.

## Acceptance criteria

This sub-issue lands when:

1. Three new subroutines exist: `subroutines/analysis/competitor-discovery`, `subroutines/data/ahrefs-competitor-pull`, `subroutines/analysis/competitor-benchmark`.
2. `prep/csv-ingest-doctor` and `data/csv-normalise` recognise the optional three-file competitor folder shape; target-only runs return the existing shape.
3. Top-five-clusters rule (summed exact-match refdomains, ties by `cluster_id` ascending) is documented and deterministic.
4. Top-three-per-cluster rule with documented populated default filter and structured override discipline is in place.
5. Competitor slug is filesystem-safe, derived from the canonical hostname, and collisions collapse with merged `source_clusters[]`.
6. Competitor `BacklinkPull.manifest.target_site_tokens` reflects competitor-owned tokens; `cluster_taxonomy` inherits from the audit target.
7. Benchmark output supports both reports' Competitor Benchmark sections via structured `BenchmarkObservation` records and a persisted `competitor-benchmark.json` artifact.
8. A run without competitors produces a valid empty benchmark and reports render the section accordingly (or skip it).
9. `prep/ahrefs-credentials-doctor` quota minimum accounts for `target_pull_cost + (discovery_cap × per_competitor_endpoint_count × per_endpoint_cost)`.
10. Discovery artifact records `serp_rank_at_discovery` per source cluster and `SerpExclusionRecord` per filtered candidate.

## Done means

[12]'s renderer can read `competitor-benchmark.json` and produce the Competitor Benchmark section for both reports using its own template registry. [13]'s renderer applies the client-voice template against the same observation IDs. [10]'s diff can include competitor-set drift across runs distinguishing "competitor entered/exited top 3" from "competitor's bucket distribution changed." [08]'s patent detectors have a complete competitor `BacklinkPull` to operate against later. The competitor pass works end-to-end against the canonical fixture in both API and CSV modes.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-05-02: Codex independent planning position written.
- 2026-05-02: Claude independent planning position written.
- 2026-05-02: Codex rebuttal addendum written against Claude's independent position.
- 2026-05-02: Claude rebuttal addendum written against Codex's independent position.
- 2026-05-02: Claude rebuttal-of-rebuttal written at user request against Codex's rebuttal addendum.
- 2026-05-02: Planning synthesis: rewrote `plan.md` to merge both consultant positions and both rebuttal addendums into one coherent decision brief. No residual user choice required; awaiting approval before I-draft.
