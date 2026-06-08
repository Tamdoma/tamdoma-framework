# Seeded Issue

> Portable pre-planning seed for `consult-issue`. Diagnosis + recommended direction only; not a lifecycle transition.

## User Intent Snapshot

The operator runs the `backlink-portfolio-audit` blueprint for clients whose business spans several distinct service lines (e.g. an HVAC contractor that also does oil delivery). For these clients the operator wants the **competitive** half of the audit to treat each service line as its own market: discover the real competitors *for that line*, benchmark the target against *that line's* competitors, and report each line's competitive position independently. Today the blueprint can only produce one global competitor cohort and one blended benchmark, so service lines with different rivals are silently collapsed into a single comparison that is dominated by whichever line happens to surface local competitors in SERP.

## Observed Symptom

On a multi-service-line audit (HVAC + heating + water heaters + oil delivery + indoor air quality), competitor discovery returned usable local competitors for **one** cluster only (oil-delivery). Every kept competitor was sourced from the same cluster, and the benchmark therefore compared the target's *entire* profile — across five service clusters — against three oil-delivery companies. Four of the five clusters showed zeroes across all competitors, not because the target has no competitors there, but because:

- the other clusters' SERPs were dominated by national brands and reference sites in the shallow result window, so no local rival was ever discovered for them; and
- even if they had been discovered, the benchmark has no mechanism to keep one line's competitors from being read through every other line's vocabulary, or to report each line separately.

The competitive read for the client's other service lines was effectively empty, and the single blended benchmark over-counts shared service terms (a limitation the benchmark subroutine documents but does not resolve).

## Expected Behavior

When a client's business warrants it, the operator should be able to run the competitive analysis **per service line**:

- competitor discovery selects competitors *for each targeted line* and does not let one line's results stand in for the others;
- each line's competitors are benchmarked against the target under that line's own comparison lens, not a single inherited global lens;
- the report expresses competitive position *per line* (target vs that line's cohort), instead of one blended cross-cluster table where most cells are structurally zero;
- the operator can scope which lines get a competitive run (all of them, or a chosen subset), because not every client warrants a full per-line sweep.

A single-line client should still get exactly today's behavior with no added ceremony.

## Violated Intent

The blueprint's stated purpose is to benchmark a target's backlink portfolio against its competitors. The implicit contract behind "competitors" is *the competitors that are actually comparable to what the target is being measured on*. For a multi-line business, that comparability is **per line** — an oil-delivery company is not a meaningful comparison for the target's air-conditioning link profile. The current design quietly substitutes "the competitors we happened to find for the one cluster that surfaced locals" for "the target's competitors," which violates the comparability the benchmark is supposed to guarantee.

## Why This Is Systemic

This is not a one-off bad run or a vocabulary-tuning miss on a single client. It is baked into two shared subroutine contracts and the data shapes they exchange:

1. **Discovery is single-cohort by construction.** `analysis/competitor-discovery` ranks the target's exact-match clusters, queries one SERP per top cluster, then **dedupes all candidates into one flat `manifest.competitors[]` list**. Cluster provenance is retained only as a `source_clusters[]` annotation on each competitor; it is never used to keep cohorts separate downstream. Discovery depth is fixed (`limit=3`, pre-dedupe cap `5 * 3 = 15`), and the default filter list excludes wikipedia/`*.gov`/`*.edu`/aggregators but **not national retailers or manufacturers**, so brand-dominated lines yield no locals within the window and there is no first-class path to hand in operator-known competitors instead.

2. **Benchmark is single-lens and single-cohort by contract.** `analysis/competitor-benchmark` emits one `CompetitorBenchmark` with one `target_slug`, one `competitors` map, and one `cluster_shape`. Its own "Comparative Inheritance Limitation" section states that all competitors inherit the target's `service_tokens`, `location_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy` so the benchmark "uses one comparison lens," and explicitly accepts cross-vertical over-clustering as "a known comparative-analysis limitation." That is the systemic decision this issue challenges: the contract assumes one cohort under one lens, which is correct for single-line clients and structurally wrong for multi-line clients.

Because the limitation lives in the shared contract and its locked types — not in any single client's data — every multi-line audit reproduces it.

## Broken Systemic Contract

**Contract:** *Competitor discovery and competitor benchmarking operate on a single global competitor cohort, evaluated under a single inherited vocabulary lens, producing one blended cross-cluster benchmark.*

This contract holds for single-service-line targets. It breaks comparability for multi-service-line targets, where the correct unit of competition is the service line, not the whole site. There is no contract-level concept of a "per-line competitor cohort" or "per-line benchmark," so the pipeline cannot represent — let alone produce — the output a multi-line client needs.

## Scope Of The Problem

In scope (systemic):

- The cohort model shared by `analysis/competitor-discovery` and `analysis/competitor-benchmark`: whether competitors are one global set or a set-per-targeted-line.
- The comparison-lens model in `analysis/competitor-benchmark`: whether the lens is one inherited global vocabulary or scoped per line.
- The locked data shapes that carry competitor and benchmark results (`DiscoveryArtifact`/`manifest.competitors[]`, `CompetitorBenchmark`, `ClusterCoverage`) and whether they can express per-line segmentation.
- Discovery's ability to actually *find* per-line competitors where it currently cannot: SERP depth, a national-brand/retailer exclusion class, and a first-class operator-supplied competitor input.
- How per-line results surface in the team and client reports, and how the promotion contract (`competitor-benchmark.csv` and friends) carries them.
- Operator control over *which* lines get a competitive run.

Explicitly out of scope (incidental/local — do not carry into the systemic fix):

- The specific robertbpayne.com run, its five excluded national-brand candidates, and the one-off manual manifest curation used to drop them during that run. That curation was a local workaround for this gap; it is evidence, not scope.
- Re-running or re-promoting any existing audit.
- The target-side analysis (toxicity, disavow, patent detectors, anchor classification) — this issue is strictly the *competitive* half.
- Tuning any single client's `target-vocabulary.yaml`.

## Recommended Direction

Treat per-line segmentation as the **systemic core** and the discovery-reach fixes as the **enablers** that make a per-line benchmark non-empty. Suggested as one issue with four sequenced workstreams (not independently parallel — three of the four touch `competitor-discovery`, so `files_disjoint` does not hold; keep them in one issue rather than a forced series):

1. **Per-line cohort model (core).** Introduce a service-line dimension into discovery and benchmark so a competitor cohort is scoped to the line it was discovered/declared for, and the benchmark produces one comparison per targeted line instead of one blended cross-cluster table. Decide the cohort key (likely the existing `cluster_id` taxonomy) and extend the locked types (`CompetitorBenchmark` → per-line results; `cluster_shape`/`ClusterCoverage` → segmented) so per-line output is representable. Preserve today's single-line behavior as the degenerate one-cohort case.

2. **Per-line comparison lens.** Replace the "one inherited global lens" inheritance in `analysis/competitor-benchmark` with a lens scoped to the line under comparison, so an oil-delivery cohort is no longer read through HVAC vocabulary. This directly retires the documented "Comparative Inheritance Limitation" for the multi-line case.

3. **Discovery reach.** So per-line cohorts are actually findable: make SERP depth configurable beyond the fixed top-3; add a national-brand/retailer/manufacturer exclusion class to the default filters (distinct from the existing aggregator list) so brand-dominated lines fall through to locals; and add a first-class, documented **operator-supplied competitor input** (per line) so an operator who already knows a client's rivals can declare them instead of relying on SERP. This last item removes the need for the manual mid-run manifest edits used today.

4. **Reporting + promotion + operator scoping.** Render per-line competitive position in both reports; ensure the promotion contract's competitor artifacts (`competitor-benchmark.csv`, etc.) carry the per-line shape without breaking the nine-artifact allowlist or the diff-vs-prior-run contract; and give the operator a setup-time control for which lines get a competitive run.

Consult planning should decide the exact cohort key, the shape of the per-line benchmark type, and how diff-vs-prior-run compares segmented benchmarks across runs.

## Acceptance Criteria

- A multi-service-line audit can produce, for each operator-targeted line, a competitor cohort and a benchmark scoped to that line, reported independently.
- Competitors discovered/declared for one line are never silently used as the comparison set for another line.
- Each line's benchmark is computed under that line's comparison lens, not one global inherited lens; cross-vertical over-clustering no longer occurs for the multi-line case.
- An operator can supply known competitors for a line directly, without hand-editing run artifacts mid-flight.
- Discovery can surface local competitors in brand-dominated lines (via configurable depth and a national-brand exclusion class) rather than returning only brands/reference sites.
- A single-service-line client produces output equivalent to today's, with no added required input.
- The operator can choose which lines receive a competitive run.
- Reports and the promoted competitor artifacts express the per-line structure; the promotion allowlist and diff-vs-prior-run contracts still hold.

## Constraints And Exclusions

- Do not regress single-line audits: the one-cohort case must remain the zero-ceremony default.
- Do not expand scope into the target-side analysis (toxicity, disavow, patent detectors); this issue is the competitive half only.
- Do not treat the robertbpayne.com run's manual curation as the fix; the operator-supplied-competitor input must be a designed, documented contract, not a re-blessing of mid-run manifest editing.
- Preserve the promotion contract's nine-artifact allowlist and the disavow non-promotion rules; per-line benchmarking must fit within them, not bypass them.
- Keep discovery's audit records honest: per-line exclusions (including any new national-brand class) must still be recorded with `matched_filter_rule` and `filter_source`, distinct from analyst `filter_overrides[]`.

## Sanitized Evidence Summary

During a multi-service-line backlink audit, the competitive pipeline discovered local competitors for only one of the target's service clusters and then benchmarked the target's entire multi-cluster profile against that single cluster's competitors under one inherited vocabulary lens. The collapse is structural: discovery dedupes all candidates into one flat global cohort (retaining cluster origin only as an annotation), and the benchmark contract emits a single blended result and explicitly documents one-lens cross-vertical over-clustering as an accepted limitation. The result is that service lines with different real competitors cannot receive an independent competitive read, which is the exact capability a multi-line client warrants.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`

## Doc/Code Tensions

- `analysis/competitor-benchmark` records the single-lens, single-cohort behavior as a "known comparative-analysis limitation" (its `## Comparative Inheritance Limitation` section), while the blueprint's `## Skill Gap Analysis` table reports `Gap Type: None` for the pull and analysis phases. A known comparative limitation acknowledged at the subroutine level is reported as "no gap" at the blueprint level. This issue is the reconciliation: the limitation is a real systemic gap for multi-service-line targets and should be tracked as such rather than left as accepted-by-design.
