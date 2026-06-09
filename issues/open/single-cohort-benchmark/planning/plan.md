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
- **Comparison-lens model** in `analysis/competitor-benchmark`: whether the lens is one inherited global vocabulary (`service_tokens`, `location_tokens`, `body_scrape_sentinels`, `cluster_taxonomy`) or scoped per line — retiring the documented "Comparative Inheritance Limitation" for the multi-line case.
- **Locked data shapes** that carry competitor and benchmark results — `DiscoveryArtifact`/`manifest.competitors[]`, `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, `BenchmarkObservation` — and whether they can express per-line segmentation while keeping the single-line case identical.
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

- A per-line cohort model spanning `analysis/competitor-discovery` and `analysis/competitor-benchmark`, with the cohort key chosen and documented, and the single-line case preserved as the degenerate one-cohort case.
- Extended locked types so per-line cohorts and per-line benchmark results are representable (`CompetitorBenchmark` → per-line results; `cluster_shape`/`ClusterCoverage` → segmented; `manifest.competitors[]` → line-scoped or line-keyed), with the single-line shape unchanged.
- A per-line comparison lens in `analysis/competitor-benchmark` that retires the "Comparative Inheritance Limitation" for the multi-line case.
- Discovery-reach changes: configurable SERP depth; a national-brand/retailer/manufacturer exclusion class added to default filters; and a documented operator-supplied competitor input (per line) with honest exclusion records.
- Report rendering of per-line competitive position in `report/render-team-report` and `report/render-client-report`.
- Promotion + diff handling so `competitor-benchmark.csv` and `diff.json` carry the per-line shape within the nine-artifact allowlist, with a defined diff-vs-prior-run behavior across the migration boundary.
- An operator setup-time control for which lines receive a competitive run.
- Verification/regression coverage proving the single-line case is byte-equivalent to today and the multi-line case produces independent per-line cohorts and benchmarks.

## Inputs Reviewed

- `issues/open/single-cohort-benchmark.md` — seed report (source material).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` — single-cohort discovery contract and default filters.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md` — single-lens, single-cohort benchmark contract and its "Comparative Inheritance Limitation".
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — phase order, promotion contract (nine artifacts), Skill Gap Analysis.
- `.claude/docs/reference-index.md` — parent-skill summary confirming `competitor-benchmark.json`, `diff-vs-prior-run` (baseline sentinel on first run), and the nine-artifact promotion pack.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (via reference-index summary) — analysis dispatch order, setup cost threshold formula, promotion smoke passes.
- `issues/config.yaml` — grounding configuration.

## Findings

1. **Discovery is single-cohort by construction.** `competitor-discovery.md` (Locked Types lines 41–76; Procedure step 8 at line 131) dedupes all candidates into one flat `manifest.competitors[]`; cluster provenance survives only as `DiscoveredCompetitor.source_clusters[]` and is never used to keep cohorts separate downstream. Depth is fixed (`limit=3`, line 119; pre-dedupe cap `5 * 3 = 15`, line 129). Default filters (lines 80–93) exclude wikipedia/`*.gov`/`*.edu`/aggregators but **not** national retailers or manufacturers, so brand-dominated lines yield no locals in the shallow window. There is no first-class operator-supplied-competitor path.
2. **Benchmark is single-lens and single-cohort by contract.** `competitor-benchmark.md` Locked Types (lines 48–77) emit one `CompetitorBenchmark` with one `target_slug`, one `competitors` map, and one `cluster_shape`. Its `## Comparative Inheritance Limitation` (lines 34–36) states competitors inherit the target's `service_tokens`, `location_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy` so the benchmark "uses one comparison lens," and accepts cross-vertical over-clustering as "a known comparative-analysis limitation." This is the systemic decision the issue challenges.
3. **The limitation is invisible at the blueprint level.** The blueprint `## Skill Gap Analysis` (line 236) reports `Gap Type: None` for backlink-analysis while the subroutine documents a real comparative limitation. The reconciliation is this issue: a known comparative limitation acknowledged at the subroutine level is reported as "no gap" at the blueprint level.
4. **Promotion and diff carry competitor shape.** The promotion contract (blueprint lines 136–147) promotes exactly nine artifacts including `competitor-benchmark.csv` and `diff.json`; `analysis/diff-vs-prior-run` compares against the prior canonical pack and emits a baseline sentinel on first run (reference-index summary). Any per-line shape change must flow through these without breaking the allowlist or the diff contract.
5. **Cost is already modeled per-cohort.** The setup threshold formula `target_pull_cost + (15 × 3 × per_endpoint_cost)` (reference-index summary) sizes API quota for one 15-candidate discovery pass. Per-line segmentation multiplies discovery work by the number of targeted lines, so depth and line-count interact with quota — an operator-owned budget surface.

## Decision Framing

The systemic core is per-line segmentation; the discovery-reach changes are enablers that make a per-line benchmark non-empty. Four material decisions were raised to the operator as grill forks before the consultant positions are written; all four are now resolved and folded into Scope, Non-Goals, Acceptance Criteria, and the checklist. The remaining design specifics the seed defers to consultants (exact per-line type field layout, per-line CSV column shape) are left to the planning positions.

- **Fork 1 — cohort key and activation model (scope + decision trigger).** *Resolved: cluster-keyed, operator-scoped.* The unit of competition is the existing exact-match `cluster_id` taxonomy; the operator chooses which lines get a competitive run; the single global cohort stays the zero-ceremony default. No new "named line" abstraction is introduced.
- **Fork 2 — operator-supplied competitor semantics (scope + acceptance).** *Resolved: replace SERP for that line.* When an operator declares known competitors for a line, those declarations become the line's cohort and SERP discovery is skipped for that line — matching the seed's "declare them instead of relying on SERP" and cleanly bypassing brand-domination.
- **Fork 3 — discovery-cost posture (risk/rollout).** *Resolved: operator-set ceiling + disclosure.* SERP depth is configurable but bounded by a per-run call/quota ceiling the operator sets, with projected cost disclosed at preflight, extending the existing setup threshold formula `target_pull_cost + (15 × 3 × per_endpoint_cost)`.
- **Fork 4 — diff-vs-prior-run across the migration boundary (risk/rollout).** *Resolved: clean break + baseline sentinel.* The first segmented run emits a baseline notice against old blended packs and segmented-to-segmented diffs resume next run, reusing the existing first-run baseline-sentinel behavior in `analysis/diff-vs-prior-run`. No back-compat mapping from blended packs is built.

The consultant positions (`claude.md`, `codex.md`) are written against this sharpened brief; the grill replaces the issue-creating Claude position for this invocation.

## Detailed Checklist

### Workstream 1 — Per-line cohort model (core)

- [ ] Use the existing exact-match `cluster_id` taxonomy as the cohort key (Fork 1 resolved: cluster-keyed, operator-scoped); do not introduce a separate named-line abstraction.
- [ ] Scope each cohort to the `cluster_id` it was discovered/declared for across discovery and benchmark.
- [ ] Extend the locked types so per-line (per-cluster) cohorts and benchmark results are representable; record the exact field layout in the consultant positions.
- [ ] Preserve today's single-line behavior as the degenerate one-cohort case (provably unchanged output, no added required input).

### Workstream 2 — Per-line comparison lens

- [ ] Replace the single inherited global lens in `analysis/competitor-benchmark` with a lens scoped to the line under comparison.
- [ ] Retire/rewrite the `## Comparative Inheritance Limitation` section for the multi-line case; keep an accurate statement for any residual single-line inheritance.
- [ ] Confirm cross-vertical over-clustering no longer occurs when lines are segmented.

### Workstream 3 — Discovery reach

- [ ] Make SERP depth configurable beyond the fixed top-3, bounded by an operator-set per-run call/quota ceiling with preflight cost disclosure (Fork 3 resolved); extend the existing setup threshold formula rather than adding a parallel cost path.
- [ ] Add a national-brand/retailer/manufacturer exclusion class to the default filters, distinct from the existing aggregator list; keep exclusion records honest (`matched_filter_rule`, `filter_source`).
- [ ] Add a first-class, documented operator-supplied competitor input per line that replaces SERP discovery for any declared line (Fork 2 resolved: replace); remove the need for mid-run manifest edits.

### Workstream 4 — Reporting + promotion + operator scoping

- [ ] Render per-line competitive position in `report/render-team-report` and `report/render-client-report`.
- [ ] Carry the per-line shape through `competitor-benchmark.csv` and `diff.json` within the nine-artifact allowlist; do not promote disavow or raw artifacts.
- [ ] Implement the clean-break migration boundary (Fork 4 resolved): the first segmented run emits a baseline sentinel against old blended packs; segmented-to-segmented diffs resume next run, reusing `analysis/diff-vs-prior-run`'s first-run baseline behavior.
- [ ] Add the operator setup-time control for which lines receive a competitive run.

### Workstream 5 — Verification and regression

- [ ] Prove the single-line case is equivalent to today's output with no added required input.
- [ ] Prove a multi-line case produces independent per-line cohorts and per-line benchmarks, with no cross-line leakage of competitors or vocabulary.
- [ ] Confirm the promotion smoke passes still hold (clean, poison, unjustified, cumulative) and diff-readiness on the promoted pack.
- [ ] Update subroutine `## Verification` checklists and the blueprint `## Skill Gap Analysis` reconciliation.

## Acceptance Criteria

- A multi-service-line audit produces, for each operator-targeted line, a competitor cohort and a benchmark scoped to that line, reported independently.
- Competitors discovered/declared for one line are never silently used as the comparison set for another line.
- Each line's benchmark is computed under that line's comparison lens, not one global inherited lens; cross-vertical over-clustering no longer occurs for the multi-line case.
- An operator can supply known competitors for a line directly, without hand-editing run artifacts mid-flight; declared competitors replace SERP discovery for that line.
- Discovery can surface local competitors in brand-dominated lines via configurable depth (bounded by an operator-set per-run ceiling with preflight cost disclosure) and a national-brand exclusion class, rather than returning only brands/reference sites.
- A single-service-line client produces output equivalent to today's, with no added required input.
- The operator can choose which lines (keyed to `cluster_id`) receive a competitive run.
- Reports and the promoted competitor artifacts express the per-line structure; the promotion allowlist holds, and diff-vs-prior-run takes a clean-break baseline sentinel across the segmented-shape migration boundary.

## Done Means

- The cohort model and benchmark types represent per-line segmentation, with the single-line case provably unchanged.
- The per-line lens retires the comparative-inheritance limitation for multi-line clients.
- Discovery can find or accept per-line competitors in brand-dominated lines, with honest exclusion records.
- Per-line position renders in both reports and survives promotion within the nine-artifact allowlist; diff-vs-prior-run has a defined migration-boundary behavior.
- The operator can scope which lines get a competitive run; single-line clients see no new ceremony.
- Verification proves both the degenerate single-line and the segmented multi-line cases.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

## Doc/Code Tensions

- `analysis/competitor-benchmark.md` records the single-lens, single-cohort behavior as a "known comparative-analysis limitation" (`## Comparative Inheritance Limitation`, lines 34–36), confirmed verbatim against the live surface, while the blueprint `## Skill Gap Analysis` reports `Gap Type: None` for backlink-analysis (line 236), confirmed verbatim. A real subroutine-level comparative limitation is reported as "no gap" at the blueprint level. This issue is the reconciliation: for multi-service-line targets it is a systemic gap, not accepted-by-design. (diverged)
- `analysis/competitor-discovery.md` retains cluster provenance only as the `source_clusters[]` annotation on a deduped flat `manifest.competitors[]` (Locked Types lines 41–76; Procedure step 8, line 131), confirmed verbatim; the annotation exists but is never consumed to keep cohorts separate downstream, which is exactly the structural collapse the seed reports. (confirmed)

## Addendum Log

- 2026-06-08 — Issue created from seed `issues/open/single-cohort-benchmark.md` (single-issue import; seed explicitly rejects a forced series because three of four workstreams touch `competitor-discovery`, so `files_disjoint` does not hold). Grounding anchors re-resolved against live surfaces; both seed-asserted contracts confirmed against `competitor-discovery.md` and `competitor-benchmark.md`, and the blueprint "no gap" tension confirmed.
- 2026-06-08 — Planning grill pass invoked ("Grill me if needed"): four material forks raised to the operator (cohort key + activation model; operator-supplied competitor semantics; discovery-cost posture; diff-vs-prior-run migration boundary).
- 2026-06-08 — Grill round 1 resolved: Fork 1 = cluster-keyed, operator-scoped; Fork 2 = operator-supplied competitors replace SERP for their line; Fork 3 = operator-set discovery-cost ceiling with preflight disclosure; Fork 4 = clean-break diff with baseline sentinel. Folded into Scope, Non-Goals, Acceptance Criteria, and the checklist.
- 2026-06-09: Cross-issue dependency (semantic, not just textual) — the seeded `issues/open/ahrefs-cost-contract.md` rewrites the setup quota formula `target_pull_cost + (15 × 3 × per_endpoint_cost)` into a **projected-cost estimate** and **caps competitors to a default of 3**. This issue's per-line cost model (Fork 3 discovery-cost ceiling + the per-cohort threshold in Findings) and ahrefs-cost-contract's cap/projection are the **same surface** (`phases/whole-skill-setup` formula + `analysis/competitor-discovery` cap), pulling in opposite directions (per-line multiplies spend; cost-contract bounds it). **Sequence after ahrefs-cost-contract** and build the per-line model on its revised formula — do not author the cost surface twice. Git will NOT flag this if the edits touch different lines.
