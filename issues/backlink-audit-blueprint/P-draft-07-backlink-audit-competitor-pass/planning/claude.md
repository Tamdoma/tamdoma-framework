# Position

The competitor pass is two distinct problems wearing one name: discovery (in API mode) and benchmarking (in both modes). Pulling them apart is the most important structural choice in this sub-issue. Discovery is a SERP-and-filter problem; benchmarking is a comparative-analysis problem. They live in different subroutines because their inputs and failure modes are unrelated.

I take three positions:

1. **Discovery is API-mode-only and benchmark is mode-agnostic.** In CSV mode, the user's folder list IS the discovery result. The benchmark subroutine doesn't care how it got the competitor list; it just needs the list and the data. That makes the benchmark reusable across modes without a dispatch in its body.

2. **Top-five clusters is determined by Exact Match anchor count, with ties broken alphabetically.** Determinism matters for [10]'s diff — if the run's "top five" depends on tie-breaking that isn't stable, then the diff vs prior run shows phantom changes. Alphabetical tie-break is the simplest stable rule.

3. **Filter list for SERP results is configurable but defaults to a sensible set.** Educational (`.edu`), governmental (`.gov`), Wikipedia, and category aggregators (Yelp, BBB, Yellow Pages depending on vertical) are not "competitors" in the backlink-portfolio sense — they're co-citation surfaces. Default filter excludes them; per-target manifest can override if a vertical legitimately competes against an aggregator.

The trap on this sub-issue is that competitor discovery can produce wildly different lists across runs because SERPs shift daily. If the same target's run tomorrow discovers a different set of competitors, [10]'s diff is comparing apples to oranges. The seed flags this implicitly — by reading "the most recent prior canonical pack" — but the discovery subroutine has to make the SERP volatility visible. Recommend the discovery output records both the competitor and the SERP-rank-at-discovery, so [10] can identify "this competitor entered/exited the top three" rather than just diffing static sets.

# Recommended Direction

**Discovery output shape:**

```typescript
interface DiscoveredCompetitor {
  competitor_slug: string;       // host with dots → hyphens
  host: string;                  // original host
  source_clusters: {
    cluster_id: string;
    serp_rank_at_discovery: number;  // 1, 2, 3
    queried_keyword: string;
  }[];
  filtered: boolean;             // false on output; true entries dropped from final list
  filter_reason?: string;        // for audit
}
```

**Filter list defaults** (in subroutine config):

```yaml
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
filter_self_and_subdomains: true
```

Per-target manifest can disable any of these for verticals where the aggregator is a real competitor.

**Discovery dispatch logic:**

```
Read classified anchors from [06]. Group by cluster_id where bucket == "exact-match".
Sort clusters by anchor count, descending. Tie-break alphabetically by cluster_id.
Take top 5.

For each top-5 cluster:
  Pick the cluster's primary keyword (the highest-frequency anchor token in the cluster).
  Query SERP endpoint for that keyword.
  Take top 3 organic results, applying the filter list.
  If fewer than 3 pass the filter, take what passes; document in manifest.

Deduplicate the union by host. Record source_clusters for each unique competitor.
Output the final list to manifest.json.competitors and to memory.
```

**Pull dispatch logic** (`ahrefs-competitor-pull`):

```
Read competitors list from manifest (set by discovery in API mode, by csv-normalise in CSV mode).
For each competitor:
  Pull anchors → write raw/competitors/<slug>/anchors.csv
  Pull referring-domains → write raw/competitors/<slug>/referring-domains.csv
  Accumulate quota cost into manifest.json.cumulative_quota_cost
```

**CSV-mode extension to `csv-ingest-doctor`:**

```
After validating raw/anchors.csv and raw/referring-domains.csv:
  If raw/competitors/ directory exists:
    For each subfolder:
      Validate anchors.csv and referring-domains.csv presence + headers.
      If invalid, block with structured reason.
  If raw/competitors/ does NOT exist, that's fine (no competitor analysis this run).
```

**CSV-mode extension to `csv-normalise`:**

```
Produce target's BacklinkPull as before.
If raw/competitors/ exists, for each subfolder:
  Produce a BacklinkPull with manifest.competitor_slug = subfolder name.
Return the target BacklinkPull plus the array of competitor BacklinkPulls.
```

**Benchmark contract:**

```
Input: target's classified anchors (from [06]) + each competitor's classified anchors (run [06] per competitor).
Output: CompetitorBenchmark structure with:
  - target's bucket distribution
  - per-competitor bucket distributions
  - per-cluster anchor count for target and each competitor
  - surface_observations: pre-computed strings the renderer can pick from, e.g.:
      "Branded share is X%; competitor median is Y%."
      "Cluster <id> has zero coverage for target, mean <N> for competitors."
  - manifest.competitor_count for the report's "based on N competitors" qualifier
```

The `surface_observations` array is the bridge to [12]'s renderer. The renderer doesn't compute observations from raw numbers; the benchmark subroutine does, and the renderer just selects which to surface in which report.

# Risks

- **SERP volatility producing phantom diffs.** Same target, different day, different "top three." [10]'s diff between runs will show competitor churn that isn't really a backlink-profile change. Mitigation: discovery records `serp_rank_at_discovery`; [10]'s diff distinguishes "competitor entered top 3" from "competitor's bucket distribution changed."

- **Filter list too broad/too narrow.** Filtering Yelp out is right for most B2C verticals; for some service-broker categories, Yelp's profile IS the competitor. Mitigation: per-target manifest override, default visible in subroutine config.

- **Quota cost balloon.** 15 candidate pulls × per-pull quota cost can be significant. If quota is 100 units and target pull is 10, competitor pulls eat 90+. Mitigation: discovery records expected pull count; the credentials doctor in [04] reads the expected count and includes competitor pulls in its quota minimum.

- **Cluster keyword choice.** The "primary keyword" of a cluster is fuzzy. Recommend: highest-frequency anchor token within the cluster, with cluster_id falling back to itself if frequency is uniform. Document the rule.

- **Slug collisions.** Two competitors with same host but different TLDs collide if slug only uses the second-level domain. Mitigation: full-host slug (`acme-pestcontrol-com`, not `acme-pestcontrol`).

- **CSV mode without competitors.** A user runs CSV mode with no competitor folders. The pipeline continues without competitors. The benchmark renders an empty competitor map. The report renders a "no competitor data this run" notice. Mitigation: explicitly handle empty list as the no-competitor branch in the benchmark; do not error.

- **Discovery picks the target itself.** The target ranks for its own keywords. Filter explicitly drops the target's own host. Mitigation: filter rule `filter_self_and_subdomains: true` applied to discovery output.

# Simpler Alternative

User-supplied competitors only, drop auto-discovery. Rejected because the seed mandates auto-discovery in API mode. Without auto-discovery, the API mode reduces to "API for the target, manual everything else," which loses the value of the API path.

A second simpler alternative: combine discovery and pull into one subroutine. Rejected because failure modes are unrelated — discovery can succeed while pull fails on quota, and the audit trail benefits from separation.

# Checklist

**Discovery subroutine**
- [ ] `subroutines/analysis/competitor-discovery/SUBROUTINE.md` — top-five rule, top-three rule, dedupe rule, filter list defaults.
- [ ] Output shape includes `serp_rank_at_discovery`.
- [ ] Filter list configurable per-target.
- [ ] Self-filter (target and target subdomains).

**Pull subroutine**
- [ ] `subroutines/data/ahrefs-competitor-pull/SUBROUTINE.md` — iterates competitors, writes to `raw/competitors/<slug>/`, accumulates quota cost.
- [ ] Slug shape: full host, dots → hyphens.

**CSV-mode dispatch extension**
- [ ] Extend `csv-ingest-doctor` (from [04]) to validate competitor folders if present.
- [ ] Extend `csv-normalise` (from [05]) to produce one BacklinkPull per competitor folder.
- [ ] Document the extension in both subroutines' contracts.

**Benchmark subroutine**
- [ ] `subroutines/analysis/competitor-benchmark/SUBROUTINE.md` — runs [06] per competitor, produces `CompetitorBenchmark`.
- [ ] `surface_observations` array pre-computed for renderer consumption.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register the three new subroutines.
- [ ] Update [04] and [05] subroutine contracts to reflect the CSV-mode extension.

**Verification**
- [ ] API-mode discovery against fixture (with mocked SERP response) produces deterministic list.
- [ ] CSV mode with two competitor folders dropped into canonical fixture: validation passes, normalisation produces three BacklinkPulls.
- [ ] Run without competitors: benchmark produces empty competitor map, no errors.
- [ ] Quota cost accumulates correctly across competitor pulls.
- [ ] Self-filter drops the target itself.
- [ ] `serp_rank_at_discovery` recorded for every discovered competitor.

**Sign-off prerequisites**
- [ ] Both consultants agree the discovery contract, dedupe rules, filter list shape, slug shape, and benchmark output.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
