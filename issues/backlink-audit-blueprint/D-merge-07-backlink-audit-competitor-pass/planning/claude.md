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

Codex's independent position is largely right where I was sloppy and largely wrong where I was deliberate. Rebuttal addresses Codex's independent position only, not any later addenda.

**Concede: full three-file competitor shape.** Codex correctly identified the contract break between my two-file proposal (`anchors.csv`, `referring-domains.csv`) and the live [05] `data/csv-normalise` contract, which returns `BacklinkPull` with `anchors`, `referring_domains`, and `links` populated from `raw/backlinks.csv`. Asking `csv-normalise` to produce a `BacklinkPull` per competitor while feeding it only two files forces either a partial `BacklinkPull` (silent contract violation) or a parallel `CompetitorBacklinkPull` type (parallel-path complexity). I was reasoning from the benchmark's surface needs (it only consumes anchors and referring-domains today), but that backwards-derives the data contract from one consumer. The blueprint also needs [08]'s patent detectors to run over competitors, and at least the link-spam detector reads `links`. Adopt Codex's three-file requirement for both API and CSV modes.

**Concede: refdomains-weighted cluster ranking.** Codex's argument that refdomain footprint matters more than anchor-row count for competitor discovery holds up on first principles — backlink portfolios are scored by referring-domain breadth, not anchor-text variance. A cluster with 200 refdomains pushing one Exact Match anchor is a stronger discovery signal than ten anchor variants from ten refdomains. The `refdomains` field is already on `AnchorSummaryRow`. Switch to "top five clusters by summed exact-match refdomains, ties by `cluster_id` ascending." This stays deterministic and avoids the [10] phantom-diff trap I was originally guarding against.

**Concede: competitor-owned tokens, inherited cluster taxonomy.** This is a correctness gap I missed entirely. `analysis/anchor-classification` reads `backlink_pull.manifest.target_site_tokens` to classify branded vs naked-url anchors. If a competitor's `BacklinkPull` carries the audit target's tokens, every competitor anchor classifies wrong — competitor-branded anchors get misclassified as Other Spam, target-branded mentions in competitor portfolios get spuriously elevated. The brief must state: each competitor `BacklinkPull.manifest.target_site_tokens` describes that competitor's own brand and domain tokens, while `cluster_taxonomy` stays inherited from the audit target so service-intent matching remains comparable. Add a small token-derivation rule: in API mode, derive from the discovered host plus a brand-token guess; in CSV mode, accept an optional per-competitor manifest sidecar for brand tokens, falling back to the host-derived guess.

**Concede: dedupe by registrable domain, slug from canonical hostname.** Codex is right that raw referring-domain strings dedupe poorly across `acme.com`, `www.acme.com`, and `news.acme.com`. Use eTLD+1 (registrable domain) as the dedupe key. My slug rule was incomplete; adopt Codex's more complete derivation: lowercase, strip leading `www.`, replace dots and unsupported filesystem chars with hyphens, collapse repeated hyphens, preserve TLD. Same registrable domain produces the same slug — collisions collapse with merged `source_clusters` rather than getting suffixed.

**Concede: structured observations, not pre-rendered prose.** Codex's point that `surface_observations: string[]` puts renderer voice into the analysis layer is fair. Voice belongs to [12] (team report) and [13] (client report) so the two reports can apply different tones and a future prose validator can police them in one place. Replace `surface_observations` with structured facts plus stable observation IDs:

```typescript
interface BenchmarkObservation {
  observation_id: string;       // e.g. "branded_share_vs_competitor_median"
  facts: Record<string, number | string>;
  applicable_reports: ("team" | "client")[];
}
```

The renderer in [12]/[13] picks the observation by `observation_id`, applies its own template, and produces final prose. Audit trail stays intact because the facts are deterministic.

**Push back: aggregator filters stay configurable by default.** Codex argues that the aggregator portion of the filter list (Yelp, BBB, Yellow Pages, Manta, Thumbtack) is "subjective category guessing" that risks hiding valid competitors. I disagree on the structural point but agree on the audit discipline. The aggregator question is vertical-dependent, not subjective: for a plumbing target Yelp is a co-citation surface; for a review-aggregator target Yelp is a direct competitor. A blanket "no aggregator filter" makes API mode unusable for common B2C verticals where SERPs are aggregator-dominated, because the top three SERP results would routinely be three aggregators and zero competing service businesses. Keep the aggregator filter on by default. What I'll borrow from Codex's instinct is the audit discipline: every filter decision (default-applied or per-target overridden) records an exclusion reason in discovery output, with the original SERP candidate, the matched filter rule, and the filter source (default config vs per-target override). That makes filtering visible without removing it.

**Push back, then merge: discovery output shape.** Codex's `CompetitorDiscoveryRecord` shape and my `DiscoveredCompetitor` shape disagree on one substantive thing: Codex flattens `source_clusters` to `string[]` and moves rank to a separate `serp_positions[]` array; I keep them combined. The combined shape preserves the cluster→keyword→rank tuple as one record, which is what [10]'s diff actually consumes when it asks "did this competitor enter the top three for cluster X." Codex's `exclusion_notes` field is useful and I dropped it. Merge: keep my combined per-cluster shape (`{cluster_id, queried_keyword, serp_rank_at_discovery}`), add `registrable_domain` and `exclusion_notes: string[]` from Codex, drop the `filtered: boolean` flag in favor of "filtered candidates never appear in the discovery output; their exclusion records live in a sibling `exclusions[]` array on the discovery artifact."

**Push back lightly: split-the-issue alternative.** Codex's "ship CSV-mode benchmark first, add API discovery later" alternative trades scope for real risk reduction, but I do not recommend taking it. The seed's intent is "API mode auto-discovers, CSV mode does not." Splitting [07] across two issues fragments the discovery+pull+benchmark trio that [12]'s renderer depends on, and forces a second pass through `consult-issue → implement-issue` for the same logical sub-issue. Quota uncertainty is a real concern, but the right mitigation is making the credentials doctor in [04] read the discovery cap (5 clusters × 3 candidates × 3 endpoints per competitor) and refuse to start without enough quota — not splitting the issue.

**New point Codex raised that I want to amplify.** Codex flagged that `data/ahrefs-credentials-doctor` ([04]) needs the competitor cap baked into its quota minimum. With three endpoints per competitor and up to 15 candidates pre-dedupe, competitor pulls can dominate a run's quota. Add a checklist item: [07] updates [04]'s quota-minimum rule to include `(discovery_cap × per_competitor_endpoint_count × per_endpoint_cost) + target_pull_cost`, and discovery records the realised competitor count back into `manifest.json` so post-run quota accounting is honest.

**Net direction.** Adopt Codex's three-file shape, refdomain-weighted ranking, competitor-owned token rule, registrable-domain dedupe, fuller slug rule, and structured observation IDs. Keep my discovery/benchmark separation, SERP-rank audit trail, explicit no-competitor branch, and configurable aggregator filter — but tighten the filter contract to record every exclusion reason in the discovery artifact. Add the [04] quota-minimum amendment Codex implied.

## Rebuttal of Rebuttal

User requested a second round. This section targets Codex's `## Rebuttal Addendum` only — the response Codex wrote against my independent position. Most of Codex's rebuttal restated arguments from Codex's independent position that I already conceded in my first rebuttal, so the live disagreement surface has shrunk significantly. The point of this round is to lock in the convergences and resolve the few residual gaps before synthesis.

**Lock in: full convergence on three-file shape, refdomain ranking, competitor tokens, structured observations, and discovery/benchmark separation.** Codex's rebuttal re-argues the three-file `BacklinkPull` shape, refdomain-weighted top-five, and structured observations. Independently I conceded all three before reading Codex's rebuttal. Codex's rebuttal also explicitly agreed with my discovery/benchmark separation and SERP-rank audit trail, and proposed merging my `source_clusters[]` shape with Codex's `serp_positions[]` shape — which is what I proposed too. These four contracts are settled and synthesis should treat them as locked, not as live forks.

**Concede a piece of Codex's structured override discipline, but split it from per-candidate exclusion records.** Codex's rebuttal sharpens its independent position by adding a specific shape for filter overrides: every override should record `filter_id`, `action`, `reason`, and the affected `domains or patterns`. That's a real upgrade over my "every filter decision records an exclusion reason" formulation, because Codex's shape captures the configuration delta itself, not just the per-candidate exclusion outcome. But the two record types serve different audit needs and should not collapse into one:

- **Filter override record** (Codex's shape, captured once at run start): `{filter_id, action: "disable" | "enable" | "extend", reason, affected_patterns: string[], override_source: "manifest"}`. Recorded in `manifest.json.filter_overrides[]`. Answers: "what did the analyst change about the filter for this run?"
- **SERP exclusion record** (my shape, captured per excluded candidate during discovery): `{candidate_host, registrable_domain, matched_filter_rule, filter_source: "default" | "override"}`. Recorded in the discovery artifact's `exclusions[]`. Answers: "which SERP candidates got dropped and why?"

Both shapes belong in the brief; neither replaces the other. Codex's rebuttal implies they collapse, but they answer different questions for [10]'s diff and for run audit.

**Hold the aggregator-filter pushback. Codex's rebuttal narrowed the disagreement, but did not resolve it.** Codex's rebuttal accepts that filters stay configurable, which removes the structural disagreement. The remaining disagreement is whether `filter_aggregators` ships with a populated default list (my position) or as an empty default that per-target manifests must populate (Codex's implicit position, since Codex's independent argued aggregator filtering is "subjective category guessing"). I still hold the populated-default position. The vertical-dependence argument (`yelp.com` is a co-citation surface for plumbers, a direct competitor for review aggregators) cuts toward a sensible default that the per-target manifest can override, not an empty default that every run has to opulate. The structured override record Codex proposed actually makes the populated default safer, because every run that disables an aggregator filter is now visibly recorded. Synthesis should adopt the populated default plus the override-record discipline.

**New disagreement Codex's rebuttal introduced: where does the observation-template registry live?** Codex's rebuttal says: "The benchmark can compute facts such as competitor median branded share and zero-coverage clusters; report-specific wording should stay with [12] so the team and client reports can apply different voice rules and later validators can police prose in one place." That implies the template registry — the mapping from `observation_id` to prose template — lives in [12]. I agree, but with one wrinkle: [13] (client report) needs the same registry with different templates. If each renderer carries its own registry, the two will drift. Recommend: a single shared registry under the `report-render` family ([12]) keyed by `(observation_id, report_audience)` so [12] and [13] can pull templates without duplication. This is a [12]/[13] boundary detail, not a [07] decision, but flag it now so the synthesis brief notes the dependency.

**Re-affirm the [04] quota-minimum amendment as a hard checklist item.** Codex's rebuttal did not engage with my quota-minimum amplification, which is fine — Codex's independent position already raised the underlying concern. But synthesis should make this a sign-off blocker: [07] does not land without [04]'s quota-minimum rule updated to include `(discovery_cap × per_competitor_endpoint_count × per_endpoint_cost) + target_pull_cost`. Otherwise the credentials doctor passes a run that runs out of quota mid-competitor-pull, leaving partial competitor folders in `raw/competitors/` and a benchmark that silently degrades.

**Residual opens for synthesis to settle.** After this round, three things remain genuinely open:

1. Filter audit shape: my two-record split (filter_overrides[] + exclusions[]) vs Codex's single override record. Recommend the split.
2. Aggregator default: populated default vs empty default. Recommend populated.
3. Observation template registry location: [12] only, or shared across [12]/[13]. Recommend shared, but defer the implementation detail to those issues.

Everything else is settled. Synthesis can rewrite `plan.md` with locked contracts on the three-file shape, refdomain ranking, competitor tokens, registrable-domain dedupe, fuller slug rule, structured observations, discovery/benchmark separation, SERP-rank audit trail, explicit no-competitor branch, and the [04] quota-minimum amendment, and resolve only the three residual opens above.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-05-02: Claude rebuttal addendum written against Codex's independent planning position only.
- 2026-05-02: Claude rebuttal-of-rebuttal written against Codex's rebuttal addendum at user request, locking convergences and isolating three residual opens for synthesis.
