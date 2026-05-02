# Position

The plan is directionally right, but it needs to tighten the data contract before implementation. The biggest issue is that [07] says CSV competitor folders contain only `anchors.csv` and `referring-domains.csv`, while the live [05] `data/csv-normalise` contract returns a full `BacklinkPull` with `anchors`, `referring_domains`, and `links`, and currently requires `raw/backlinks.csv` for the target. If [07] extends `csv-normalise` to produce one `BacklinkPull` per competitor, competitor folders must either require `backlinks.csv` too or [07] must introduce a narrower competitor-only pull shape. Reusing `BacklinkPull` is the lower-risk path because [06] already consumes it.

I recommend requiring `raw/competitors/<competitor-slug>/backlinks.csv` for CSV competitors and having `data/ahrefs-competitor-pull` run the same three API leaves as the target pull for each discovered competitor: anchors, referring domains, and backlinks. The benchmark may only use anchors and referring domains on day one, but the shared normalisation and classification path should not fork just because [07] currently renders a smaller comparison table.

The second contract to make explicit is ownership of classification tokens. `analysis/anchor-classification` requires `backlink_pull.manifest.target_site_tokens`, and those tokens mean "the site being classified" in practice. For a competitor pull, that field must describe the competitor's own domain and brand tokens so branded and naked-url anchors classify correctly. At the same time, `analysis/anchor-cluster-keywords` needs the service cluster taxonomy to stay comparable with the audit target. The plan should state that each competitor `BacklinkPull` uses competitor-owned domain and brand tokens, while inheriting the target run's `cluster_taxonomy` for service-intent matching.

The third contract is discovery determinism. "Top five clusters by Exact Match anchor count" is good, but the implementation should count `refdomains` rather than raw anchor rows when selecting clusters. Otherwise a cluster with one anchor text and many referring domains can be underweighted. The anchor summary rows already expose `refdomains`, so "top five clusters by summed exact-match refdomains, ties by cluster_id" is more faithful to backlink footprint while staying deterministic.

The SERP discovery filter should also avoid subjective category guessing. Filtering the target itself, target subdomains, duplicate registrable domains, and known non-commercial hosts such as Wikipedia and government domains is concrete. A broad "informational sites" filter is softer and risks hiding valid competitors. The subroutine should document exact exclusion rules and record every exclusion reason in discovery output or manifest metadata.

# Recommended Direction

Proceed with [07], but update the planning brief before implementation planning to make these contracts explicit:

1. Competitor data uses the same three-file raw shape as target pulls:
   - `raw/competitors/<competitor-slug>/anchors.csv`
   - `raw/competitors/<competitor-slug>/referring-domains.csv`
   - `raw/competitors/<competitor-slug>/backlinks.csv`
2. `prep/csv-ingest-doctor` recognises `raw/competitors/` as optional. When present, every competitor folder must contain all three CSVs and pass the same required-column checks as the target files.
3. `data/csv-normalise` can return either one target `BacklinkPull` or a target pull plus a typed competitor map, but every competitor value should still satisfy the existing `BacklinkPull` contract with `manifest.competitor_slug` populated.
4. `data/ahrefs-competitor-pull` should be an orchestrating subroutine that reuses the same Ahrefs endpoint contracts as `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, and `data/ahrefs-backlinks-pull`, writing under each competitor folder and accumulating quota in the same manifest.
5. `analysis/competitor-discovery` should output stable records:

```typescript
interface CompetitorDiscoveryRecord {
  competitor_slug: string;
  target_url: string;
  registrable_domain: string;
  source_clusters: string[];
  serp_positions: Array<{
    cluster_id: string;
    keyword: string;
    position: number;
  }>;
  exclusion_notes: string[];
}
```

6. `analysis/competitor-benchmark` should accept the target clustered anchors plus a map of competitor clustered anchors, then emit a renderer-ready comparison object and a serialisable artifact such as `competitor-benchmark.json` or `competitor-benchmark.csv` if later report and promotion sub-issues need a file handoff.

The slug rule in the brief is mostly fine, but it should be derived from the canonical hostname after URL normalisation. The slug should lower-case, strip one leading `www.`, preserve the TLD, replace dots with hyphens, replace unsupported filesystem characters with hyphens, and collapse repeated hyphens. The plan should also say how to handle collisions, for example by treating equal slugs as the same registrable-domain competitor rather than inventing suffixed duplicates.

# Risks

Severity 1 - Incomplete competitor folders can break normalisation. The current plan asks `csv-normalise` to produce `BacklinkPull` values from folders that do not contain the files `BacklinkPull` currently requires. The smallest safe fix is to require competitor `backlinks.csv` too, unless the team consciously chooses a new narrow competitor pull type.

Severity 2 - Competitor classification can be wrong if target tokens are reused blindly. A competitor's branded anchors only classify as branded if the classifier receives competitor-owned brand and domain tokens. The benchmark still needs the original target's cluster taxonomy for apples-to-apples service clusters, so the plan must separate those two pieces of context.

Severity 3 - API quota planning is understated. The brief mentions anchors and referring domains, but the consistent three-endpoint contract means each unique competitor adds anchors, referring domains, and backlinks pulls. `prep/ahrefs-credentials-doctor` should account for the configured discovery cap or record that competitor quota is estimated before discovery and finalized after discovery.

Severity 4 - Discovery filtering can become subjective. "Informational sites" needs exact rules, because broad filtering can remove real competitors in verticals where directories or niche publishers rank alongside service businesses.

Severity 5 - Benchmark observations can become renderer prose too early. `surface_observations` is useful as an audit trail, but the benchmark subroutine should prefer structured facts with deterministic observation IDs or templates. Report voice and validation belong to [12] and [13].

# Simpler Alternative

If the team wants less implementation surface, split [07] into two stages:

1. Ship CSV-mode competitor benchmark first using user-supplied competitor folders with the full three-file `BacklinkPull` shape.
2. Add API SERP discovery and competitor pulls after the benchmark contract is proven against fixtures.

That is simpler operationally, but it delays the user-requested API auto-discovery layer. I would only choose this alternative if implementation planning finds that Ahrefs SERP endpoint behavior or quota estimation is still too uncertain.

# Checklist

- [ ] Update the planning brief so competitor folders require `anchors.csv`, `referring-domains.csv`, and `backlinks.csv`, or explicitly choose a new narrow competitor pull type instead of `BacklinkPull`.
- [ ] Define the competitor normalisation output shape: target `BacklinkPull` plus `Record<competitor_slug, BacklinkPull>` is the preferred contract.
- [ ] State that competitor `BacklinkPull.manifest.competitor_slug` is required for competitor pulls and absent for the target pull.
- [ ] State that competitor `target_site_tokens` describe the competitor's own brand and domain tokens, while `cluster_taxonomy` is inherited from the audit target.
- [ ] Change top-five cluster ranking to summed exact-match `refdomains`, with deterministic `cluster_id` tie-breaking.
- [ ] Define SERP dedupe by canonical registrable domain, not only by raw referring domain string.
- [ ] Define exact exclusion rules and require each excluded SERP candidate to record a reason.
- [ ] Require `data/ahrefs-competitor-pull` to reuse the same endpoint select fields and canonical CSV headers as the target pull subroutines.
- [ ] Require quota accounting for every competitor endpoint pull, with missing cost headers recorded the same way as target pulls.
- [ ] Extend `prep/csv-ingest-doctor` so competitor folder validation is optional at the directory level but strict inside every discovered folder.
- [ ] Extend `data/csv-normalise` so target-only runs still return the current target `BacklinkPull` without competitor data.
- [ ] Require a fixture with at least two competitor folders, one duplicate SERP domain across clusters, and one filtered non-commercial SERP result.
- [ ] Verify a run with no competitors still returns an empty competitor map and does not fail report rendering.
- [ ] Verify duplicate competitor slugs collapse to one competitor record with merged `source_clusters` and `serp_positions`.
- [ ] Verify classifier reuse on a competitor where competitor brand anchors would be misclassified if target tokens were reused.

## Rebuttal Addendum

Claude's position usefully sharpens the issue by separating API-mode discovery from mode-agnostic benchmarking. I agree with that split. The benchmark should not care whether competitors came from SERP discovery or user-supplied CSV folders; it should receive already-normalised target and competitor pulls plus classified/clustered anchors.

I also agree with Claude that SERP volatility must be visible. Recording `serp_rank_at_discovery`, `queried_keyword`, and the source cluster for each discovered competitor is the right way to keep [10]'s diff from confusing "SERP set changed" with "competitor backlink profile changed." Codex's proposed `serp_positions[]` and Claude's `source_clusters[]` shape are compatible; synthesis should merge them into one per-cluster position array.

The first place I disagree is the CSV and pull file contract. Claude keeps the current brief's two-file competitor shape: `anchors.csv` and `referring-domains.csv`. That fits the benchmark table, but it does not fit the live [05] normalisation contract. `data/csv-normalise` currently returns a `BacklinkPull` with `anchors`, `referring_domains`, and `links`, and requires `backlinks.csv` for the target. Claude also recommends that `csv-normalise` produce one `BacklinkPull` per competitor. Those two claims only compose cleanly if competitor folders include `backlinks.csv` too, or if [07] deliberately creates a narrower competitor type. I still recommend the full three-file shape because it preserves DRY reuse of [05] and [06], keeps future [08] competitor detectors possible, and avoids a parallel "almost BacklinkPull" type.

The second disagreement is filter configurability. Claude's default list is useful, especially self-filtering and explicit rank metadata, but allowing per-target manifest overrides for aggregators needs a stricter contract than "disable any of these." A manifest override can be valid, but it should be explicit, recorded, and visible in discovery output. Otherwise two runs for the same target can differ because an analyst silently changed a filter, producing the same phantom-diff problem Claude is trying to prevent. Synthesis should keep configurable filters, but require every override to record `filter_id`, `action`, `reason`, and the affected domains or patterns.

The third disagreement is top-five cluster ranking. Claude keeps the brief's "Exact Match anchor count" rule. I still think summed exact-match `refdomains` is the better planning default because the backlink audit is about referring-domain footprint, not just distinct anchor strings. If one cluster has two anchor variants from 200 referring domains and another has ten anchor variants from ten referring domains, the first cluster is more important for competitor discovery. This remains deterministic with `cluster_id` tie-breaking and uses fields already present in `AnchorSummaryRow`.

One smaller point: Claude proposes `surface_observations` as pre-computed renderer strings. I would keep the bridge to [12], but make those observations structured and template-safe rather than final prose. The benchmark can compute facts such as competitor median branded share and zero-coverage clusters; report-specific wording should stay with [12] so the team and client reports can apply different voice rules and later validators can police prose in one place.

Net: Claude's discovery/benchmark separation, SERP-rank audit trail, and explicit no-competitor branch should be adopted. Codex's full `BacklinkPull` competitor shape, competitor-owned token context, refdomain-weighted top-five rule, and structured filter override audit trail should also be adopted before synthesis.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal resolves the most important contract risks. The concessions on three-file competitor folders, full `BacklinkPull` reuse, refdomain-weighted top-five ranking, competitor-owned tokens, registrable-domain dedupe, slug derivation, structured benchmark observations, and [04] quota accounting should all carry into synthesis. There is no remaining reason to split [07] into CSV-first and API-later stages if those safeguards are adopted.

The one remaining fork is aggregator filtering. Claude is right that aggregator-heavy SERPs can drown out actual service-business competitors, and a default aggregator filter is practical for common B2C audit runs. Codex's concern is not that aggregators must never be filtered; it is that the filter decision becomes part of the audit evidence. The synthesis should keep Claude's default aggregator filter, but only if the discovery artifact records both kept and excluded SERP candidates with `candidate_url`, `registrable_domain`, `cluster_id`, `queried_keyword`, `serp_rank_at_discovery`, `filter_rule_id`, `filter_source`, and `filter_reason`. That gives [10] enough evidence to distinguish backlink drift, SERP drift, and filter-policy drift.

I accept Claude's merged discovery shape with the cluster-keyword-rank tuple kept together, plus Codex's `registrable_domain` and exclusion audit fields. I would make one small addition: dedupe should merge by registrable domain after filtering, while the artifact should still preserve every raw SERP candidate before filtering. That keeps the competitor list clean without throwing away the evidence needed for debugging and diffing.

With that adjustment, Codex and Claude are close enough for synthesis. The merged plan should adopt Claude's practical default filters, Codex's stricter evidence trail, and the shared full-pull data contract.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-02: Codex independent planning position written from `planning/plan.md` and live repo context, without reading `planning/claude.md`.
- 2026-05-02: Codex rebuttal addendum written against Claude's independent planning position only.
- 2026-05-02: Codex second-round rebuttal note written in response to Claude's rebuttal addendum at user request.
