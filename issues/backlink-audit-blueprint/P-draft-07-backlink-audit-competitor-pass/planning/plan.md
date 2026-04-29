# Planning Plan — 07 backlink-audit-competitor-pass

## User Intent Snapshot

**Requested change.** Add the competitor-discovery and competitor-pull layer so the blueprint can produce a competitor benchmark in both API mode (auto-discovery from SERPs) and CSV mode (user-supplied competitor folders). Wire the benchmark subroutine that produces the comparative table both reports consume.

**Outcome sought.** API mode auto-discovers the top three SERP competitors per top-five keyword cluster, deduplicates, and pulls anchor + referring-domain data for each. CSV mode reads competitor identities from whichever competitor folders the user dropped under `raw/competitors/<competitor-slug>/`. The benchmark subroutine produces a structured comparison the renderer consumes.

**Why this matters now.** Competitor benchmarking is a central section in both client and team reports per the Buffalo run. Without [07] landing, [12]'s renderer has nothing to render in the Competitor Benchmark section. Without competitor data feeding [10]'s diff, run-over-run comparison cannot include competitor drift.

**Constraints and exclusions.**
- API mode auto-discovery uses Ahrefs (or equivalent SERP endpoint). Top three per top five clusters; dedupe by referring_domain.
- CSV mode does NOT auto-discover. Competitors are whichever folders the user dropped.
- CSV-mode dispatch in [04]'s `csv-ingest-doctor` and [05]'s `csv-normalise` extends to recognise competitor folders. This sub-issue augments those subroutines, not replaces them.
- Competitor classification reuses [06]'s subroutines; do not re-implement.
- All competitor-pull writes go to `raw/competitors/<competitor-slug>/` under the run's timestamp folder.

**Decision trigger.** Both consultants agree the discovery contract, the deduplication rules, the competitor-slug naming convention, the benchmark output shape, and the CSV-mode dispatch extension. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/competitor-discovery` — API mode. Reads top five clusters from target's classification, queries Ahrefs/SERP for top three competitors per cluster, deduplicates, produces competitor list.
- `subroutines/data/ahrefs-competitor-pull` — API mode. Iterates discovered competitors, pulls anchors + referring-domains for each, writes to `raw/competitors/<competitor-slug>/`.
- CSV-mode dispatch: extend [04]'s `csv-ingest-doctor` to recognise (but not require) competitor folders, and extend [05]'s `csv-normalise` to produce a `BacklinkPull` per competitor.
- `subroutines/analysis/competitor-benchmark` — produces the benchmark table both reports consume.

Out of scope:

- Competitor classification (just calls [06]'s subroutines per competitor).
- Competitor patent detectors ([08] runs on competitors as well as the target).
- Competitor diffing across runs ([10]).

## Non-goals

- Do not run discovery in CSV mode. The user's folder list is the discovery result.
- Do not require competitors at preflight. A run without competitors still produces a valid (smaller) report.
- Do not pull more than three competitors per cluster. Dedupe across clusters can reduce the unique set, but per-cluster limit is fixed at three.

## Deliverables

**Discovery contract** (`competitor-discovery/SUBROUTINE.md`):

- Input: classified anchors from [06], plus cluster assignments. Reads top five clusters by Exact Match anchor count.
- Per cluster: query Ahrefs SERP endpoint (or equivalent) for the cluster's primary keyword. Take top three organic results.
- Filter out: the target itself; informational sites (Wikipedia, government, .edu where they aren't competing); subdomain duplicates of the target.
- Deduplicate across clusters: a referring_domain that ranks for two of the target's clusters appears once.
- Output: list of `{competitor_slug, target_url, source_clusters: [cluster_id, ...]}` records.

**Competitor slug shape**:

`<host-without-www>` lowercased, with TLD preserved, dots replaced by hyphens. `acme-pestcontrol.com` → `acme-pestcontrol-com`. Stable, filesystem-safe.

**Pull contract** (`ahrefs-competitor-pull/SUBROUTINE.md`):

- Input: competitor list from discovery (or the manifest's competitor list in CSV mode).
- For each competitor: pull anchors and referring-domains via the same endpoints as [05]'s target pulls.
- Output: writes to `raw/competitors/<competitor-slug>/anchors.csv` and `raw/competitors/<competitor-slug>/referring-domains.csv`.
- Update `manifest.json` with cumulative quota cost.

**CSV-mode dispatch** (extends [04] and [05]):

- `csv-ingest-doctor`: if `raw/competitors/` directory exists under the run folder, validate each subfolder has `anchors.csv` and `referring-domains.csv`. Header validation same as target.
- `csv-normalise`: produce one `BacklinkPull` per competitor folder. Each carries `manifest.competitor_slug`.

**Benchmark contract** (`competitor-benchmark/SUBROUTINE.md`):

- Input: target's classified anchors + each competitor's classified anchors (run [06] per competitor).
- Output: comparison table:

```typescript
interface CompetitorBenchmark {
  target: BucketDistribution;
  competitors: {
    [competitor_slug: string]: BucketDistribution;
  };
  cluster_shape: {
    [cluster_id: string]: {
      target_count: number;
      competitor_counts: { [slug: string]: number };
    };
  };
  surface_observations: string[];   // pre-rendered observation strings, audit trail
}

interface BucketDistribution {
  branded: number;
  naked_url: number;
  exact_match: number;
  generic: number;
  other_spam: number;
  total: number;
}
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- Buffalo competitor benchmark section (if any) for shape reference.
- Ahrefs SERP endpoint contract.

## Findings (initial)

- The seed binds discovery to "top three SERP competitors for the top five clusters." 5 × 3 = 15 max, deduplicated to typically 8-12 unique competitors. Pull cost is 8-12× per-target pull cost; the credentials doctor's quota minimum should account for this.
- The Buffalo report did not formally include a competitor benchmark; this is new shape work, grounded only in the seed's specification.
- Competitor slugs need to be filesystem-safe and stable across runs to support [10]'s diff. Hyphenated host is the simplest stable form.

## Decision framing

Three real decisions:

1. **What is "top five clusters"?** Recommend: top five clusters by Exact Match anchor count (descending). Ties broken by alphabetical cluster_id. Deterministic.

2. **Filter rules for SERP discovery.** Should educational, governmental, and Wikipedia results be filtered out as non-competitors? Recommend yes — they don't represent "businesses competing for the same backlinks." Filter list documented in subroutine config.

3. **What if discovery returns fewer than 15 candidates?** Some verticals' SERPs have heavy non-commercial overlap. Recommend: take whatever the filter leaves, document the count in `manifest.json`, do not error. The benchmark just has fewer competitors, and the report acknowledges that.

## Detailed checklist

**Workstream A — Discovery subroutine.**
- [ ] `subroutines/analysis/competitor-discovery/SUBROUTINE.md` — top-five-clusters rule, top-three-per-cluster rule, dedupe rule, filter rules, output shape.
- [ ] Filter list (educational, governmental, Wikipedia) documented and configurable.

**Workstream B — Pull subroutine.**
- [ ] `subroutines/data/ahrefs-competitor-pull/SUBROUTINE.md` — iterates competitor list, writes to `raw/competitors/<competitor-slug>/`, accumulates quota cost.

**Workstream C — CSV-mode dispatch extension.**
- [ ] Extend `csv-ingest-doctor` to recognise (but not require) `raw/competitors/<competitor-slug>/anchors.csv` and `raw/competitors/<competitor-slug>/referring-domains.csv`. Header validation.
- [ ] Extend `csv-normalise` to produce one `BacklinkPull` per competitor folder.

**Workstream D — Benchmark subroutine.**
- [ ] `subroutines/analysis/competitor-benchmark/SUBROUTINE.md` — runs [06] per competitor, produces comparison table.
- [ ] Output shape includes bucket distribution per competitor and cluster-shape comparison.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register all three new subroutines.
- [ ] Update [04] and [05] subroutine contracts to document the CSV-mode extension. (No new subroutines, just contract updates.)

**Workstream F — Verification.**
- [ ] API mode: discovery against fixture target produces a deterministic competitor list (using a mocked SERP response). Dedupe works.
- [ ] CSV mode: drop two competitor folders into `raw/competitors/` of the canonical fixture. `csv-ingest-doctor` validates them. `csv-normalise` produces two BacklinkPulls plus the target's. Benchmark runs.
- [ ] Run without competitors: benchmark produces empty competitor map, report renders without competitor section.
- [ ] Quota cost accumulates honestly across competitor pulls.

## Acceptance criteria

This sub-issue lands when:

1. Three new subroutines exist under `subroutines/analysis/` and `subroutines/data/`.
2. CSV-mode dispatch in `csv-ingest-doctor` and `csv-normalise` recognises competitor folders.
3. Top-five-clusters rule is deterministic and documented.
4. Top-three-per-cluster rule is deterministic with documented filter list.
5. Competitor slug is filesystem-safe and stable.
6. Benchmark output shape supports both reports' Competitor Benchmark sections.
7. A run without competitors does not error; it produces a benchmark with empty competitor map.

## Done means

[12]'s renderer can read the benchmark output and produce the Competitor Benchmark section for both reports. [10]'s diff can include competitor-set drift across runs. The competitor pass works end-to-end against the canonical fixture in both API and CSV modes.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
