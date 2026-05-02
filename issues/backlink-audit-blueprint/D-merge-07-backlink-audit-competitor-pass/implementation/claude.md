# Position

The planning synthesis is sound at the contract level, but the execution plan has to reconcile six concrete drifts between the planning brief and the live `test-audit-backlink-portfolio` skill on disk. The planning brief was written against an idealised description of the repo; implementation has to ship against the actual file tree, frontmatter conventions, and existing prohibitions. None of these drifts invalidate the planning decisions — they just dictate the shape of the diff.

The six drifts:

1. **Subroutine file layout.** Planning brief paths read `subroutines/analysis/competitor-discovery/SUBROUTINE.md`. The live skill at `.claude/skills/test-audit-backlink-portfolio/subroutines/` uses flat files: `subroutines/analysis/anchor-classification.md`, `subroutines/data/csv-normalise.md`, etc. New subroutines must be flat `.md` files following the same YAML-frontmatter pattern. Implementation creates `subroutines/analysis/competitor-discovery.md`, `subroutines/data/ahrefs-competitor-pull.md`, and `subroutines/analysis/competitor-benchmark.md` — three single files, not three folders.

2. **Quota-cost field naming.** Planning brief says competitor pulls accumulate cost into `manifest.json.cumulative_quota_cost`. The live `data/ahrefs-anchors-pull` writes to `manifest.quota_cost` (scalar) plus `manifest.pulls[]` (array of `{endpoint, cost, cost_warning}` line items). Implementation uses the live names. Each of the three per-competitor endpoint calls inside `ahrefs-competitor-pull` must record a separate line item in `manifest.pulls[]` with `endpoint` extended to include the competitor slug (e.g. `data/ahrefs-anchors-pull@competitor:acme-pestcontrol-com`) so post-run reconciliation can attribute cost to the right competitor.

3. **`target_site_tokens` is richer than the planning brief acknowledged.** The live `BacklinkPull.manifest.target_site_tokens` is a seven-field object: `domain_tokens`, `brand_tokens`, `location_tokens`, `service_tokens`, `competitor_domain_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy`. The synthesis says "competitor `target_site_tokens` describes the competitor's own brand and domain tokens" and "`cluster_taxonomy` is inherited from the audit target," but it does not address the other four fields. Implementation must specify per-field ownership for all seven. My recommended split is below in Recommended Direction.

4. **`cluster_taxonomy` lives INSIDE `target_site_tokens`.** The planning brief reads as if `cluster_taxonomy` were a sibling field. It is not — it is `target_site_tokens.cluster_taxonomy`. "Inherited from audit target" therefore means copying that nested key into the competitor's `target_site_tokens` object, not setting it elsewhere. The classifier and clusterer already read it from this nested location.

5. **`csv-ingest-doctor` has an explicit prohibition that must be inverted.** The current contract step 7 reads: "Do not inspect `raw/competitors/` or any competitor CSV path." The verification block also asserts "No competitor folder or competitor CSV was inspected." Implementation must remove that prohibition and replace it with the optional-validate-per-folder rule from the synthesis. This is a contract reversal, not an addition, and the verification block has to flip with it.

6. **PSL conflict on registrable-domain dedupe.** The synthesis mandates dedupe by registrable domain (eTLD+1) and the same eTLD+1 logic is what makes `news.acme.com` and `acme.com` collapse to one slug. The skill's `libraries/url-normalisation.md` explicitly says: *"Do not vendor or call the Public Suffix List. For multi-segment TLD cases such as `example.co.uk`, the upstream handoff may supply an explicit `site_slug` override."* Strict eTLD+1 dedupe requires PSL knowledge in the general case (e.g., `news.example.co.uk` vs `example.co.uk`). Implementation must resolve this without breaking the existing prohibition. My recommendation is below.

The remaining contract from the synthesis maps cleanly onto live surfaces: `BacklinkPull.manifest.competitor_slug` already exists on the type as an optional field; the HALT-code pattern, the temp-file-plus-atomic-rename manifest mutation pattern, and the SKILL.md subroutine-table dispatch wiring are all established conventions to follow.

# Recommended Direction

## File deliverables

**New subroutine files** under `.claude/skills/test-audit-backlink-portfolio/subroutines/`:

- `analysis/competitor-discovery.md` — API-mode discovery with frontmatter `name: "analysis/competitor-discovery"`, `subroutine_kind: "analysis"`. Inputs: `manifest_path`, `clustered_anchors` (from [06]'s output), `serp_endpoint_config`. Outputs: `discovery_artifact` returned to caller, `manifest.json` mutated with `filter_overrides[]` (read at start) and `competitors[]` plus `discovery.realised_count`/`discovery.discovery_cap` (written at end).
- `data/ahrefs-competitor-pull.md` — orchestration over the three target endpoint subroutines per competitor, with frontmatter `subroutine_kind: "data"`. Inputs: `manifest_path`. Reads `manifest.competitors[]`. Writes per-competitor CSV trios under `seo/<site_slug>/backlink-pulls/<run_id>/raw/competitors/<competitor_slug>/`. Records each endpoint pull as a separate `manifest.pulls[]` line item with `endpoint` extended to `<endpoint_name>@competitor:<slug>`.
- `analysis/competitor-benchmark.md` — benchmark assembly subroutine. Inputs: target's `clustered_anchors`, target `BacklinkPull`, `Record<competitor_slug, BacklinkPull>`. Internally calls `analysis/anchor-classification` then `analysis/anchor-cluster-keywords` per competitor with that competitor's `target_site_tokens`. Outputs: `CompetitorBenchmark` returned to caller, persists `analysis/competitor-benchmark.json` under the run directory.

**Modified subroutine files**:

- `prep/csv-ingest-doctor.md` — remove step 7's prohibition. Add a step 7' that, if `raw/competitors/` exists, walks each subfolder and validates `anchors.csv`, `referring-domains.csv`, `backlinks.csv` presence and required-column headers using the same column sets as the target. Add HALT codes `MISSING_COMPETITOR_ANCHORS_CSV`, `MISSING_COMPETITOR_REFERRING_DOMAINS_CSV`, `MISSING_COMPETITOR_BACKLINKS_CSV`, `COMPETITOR_HEADER_REQUIRED_COLUMN_MISSING`, each scoped to `<competitor_slug>`. Update the verification block to flip the "no competitor folder inspected" assertion to "competitor folders, when present, were validated identically to the target."
- `data/csv-normalise.md` — extend the procedure to: after producing the target `BacklinkPull`, check whether `raw/competitors/` exists; if so, for each subfolder produce a competitor `BacklinkPull` using the same alias-resolution and parsing routine, with `manifest.competitor_slug = <subfolder name>` and `manifest.target_site_tokens` populated from the per-mode token-derivation rules below. The return value becomes `{target: BacklinkPull, competitors: Record<competitor_slug, BacklinkPull>}` when competitors exist; the legacy single-`BacklinkPull` return shape is preserved when `raw/competitors/` is absent. Update the outputs frontmatter to reflect the union return type.
- `SKILL.md` — append three new rows to the subroutine dispatch table for the new subroutines.
- `subroutines/phases/whole-skill-setup.md` (or wherever `min_quota_threshold` is currently computed for API mode) — extend the threshold computation to: `target_pull_cost + (discovery_cap × per_competitor_endpoint_count × per_endpoint_cost)` where `discovery_cap = 5 × 3 = 15` pre-dedupe and `per_competitor_endpoint_count = 3`. The credentials-doctor itself does not change; it already accepts the threshold as input.

**New library extension** (DRY-preserving):

- Extend `libraries/url-normalisation.md` with a `## Competitor Slug Derivation` section that codifies the synthesis's slug rule (lowercase, strip leading `www.`, replace dots and unsupported chars with `-`, collapse repeats, preserve TLD). The new subroutines call into this library section instead of duplicating the rule. This is preferable to creating a new `libraries/competitor-slug.md` because the rule is one paragraph and conceptually inseparable from the existing host normalisation.

## Per-field token-ownership rule

For each competitor `BacklinkPull.manifest.target_site_tokens` field, this is the ownership the implementation must apply:

| Field | Source for competitor BacklinkPull |
|---|---|
| `domain_tokens` | Derived from competitor's own host (apex + `www.` variant), same rule as `libraries/url-normalisation.md`. |
| `brand_tokens` | API mode: `[registrable-domain second-level label] + [first salient noun phrase from SERP title]` (title-derived guess can be disabled by config). CSV mode: optional sidecar `manifest.json` with `brand_tokens`, fallback to registrable-domain second-level label. |
| `location_tokens` | Inherited from audit target's `target_site_tokens.location_tokens` — the audit's geographic frame is what the comparison is *for*, not per competitor. |
| `service_tokens` | Inherited from audit target's `target_site_tokens.service_tokens` — the comparison is about service-intent overlap with the target, so service vocabulary must be common. |
| `competitor_domain_tokens` | Empty `[]` for a competitor's own pull. The audit target uses this list to recognise "links from competitors" inside its own backlink portfolio, which is not meaningful when the row is itself a competitor. |
| `body_scrape_sentinels` | Inherited from audit target's `target_site_tokens.body_scrape_sentinels`. These are downstream signals the audit uses; competitors don't redefine them. |
| `cluster_taxonomy` | Inherited from audit target's `target_site_tokens.cluster_taxonomy`. Required for service-intent matching to stay comparable across target and competitors. |

This per-field rule is what the planning brief flagged abstractly. Without it, implementation has six unspecified decisions and six chances to silently misclassify or break clustering parity.

## PSL-free registrable-domain dedupe

Two acceptable execution paths, both staying within the skill's existing PSL-free posture:

- **Path A (recommended): two-segment heuristic with handoff override.** Default rule: registrable domain = the last two dot-segments of the lowercased host. Treats `www.acme.com` → `acme.com`, `news.acme.com` → `acme.com`. For `example.co.uk`, the heuristic produces `co.uk`, which is wrong. Match the existing `url-normalisation.md` posture: when an upstream handoff supplies an explicit `registrable_domain` override per discovered competitor (rare, only for multi-segment TLDs), use it. Default is documented as imperfect for `*.co.uk`-style TLDs but adequate for the pest-control-style B2C verticals that are Tamdoma's primary consumer pattern. If a multi-segment-TLD competitor is discovered without an override, log a `realised_count` note rather than HALT.
- **Path B: skip dedupe at the competitor stage and surface raw hosts.** Discovery emits both `acme.com` and `news.acme.com` as separate competitors; downstream consumers (or [10]'s diff) handle the equivalence. This is simpler but pushes a multi-issue concern downstream and contradicts the synthesis's explicit "dedupe by registrable domain" decision.

Recommend Path A. The two-segment heuristic plus optional override matches the framework's existing site_slug discipline. The same registrable-domain rule applies inside the slug derivation: `news.acme.com` and `www.acme.com` both produce slug `acme-com` because their two-segment registrable domain is `acme.com`. Equal slugs collapse with merged `source_clusters[]` per the synthesis.

## Filter-override audit source

The synthesis says "per-target manifest overrides" but does not say where the per-target manifest lives. Resolve this by reading `manifest.json.filter_overrides[]` directly. The competitor-discovery subroutine reads that array at start and applies the overrides on top of the default config. The array is populated upstream by whatever process owns the per-target audit manifest (today this is `prep/target-resolution` or its caller). Implementation does not need to invent a new manifest file — `manifest.json` already exists per run and already accepts new fields. Document the field in the discovery subroutine's "Required Inputs" table and add it to the manifest schema notes.

## Discovery subroutine procedure

1. Validate `manifest_path` and `clustered_anchors`; HALT `MISSING_INPUT` per existing pattern.
2. HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == "ahrefs-api"`. CSV mode must not call discovery.
3. Read `manifest.filter_overrides[]` (default `[]`).
4. Group exact-match `clustered_anchors` rows by `cluster_id`; sum each cluster's `refdomains`. Sort descending by sum; tie-break by `cluster_id` ascending; take top five.
5. For each top-five cluster, pick the highest-frequency anchor token (alphabetical tie-break) as `queried_keyword`.
6. For each top-five cluster, query the SERP endpoint for `queried_keyword`. Take top three organic results.
7. For each candidate, apply: self-and-subdomains filter (always on), then `filter_domains`, then `filter_aggregators`, with per-target overrides applied to whichever subset they target. Record `SerpExclusionRecord` for every dropped candidate.
8. Surviving candidates: dedupe by registrable domain (Path A heuristic), collapse equal slugs with merged `source_clusters[]`.
9. Write `manifest.competitors = DiscoveredCompetitor[]`, `manifest.discovery.realised_count`, `manifest.discovery.discovery_cap = 15` via temp-file plus atomic rename.
10. Return the `DiscoveryArtifact` to the caller.

HALT codes: `MISSING_INPUT: <key>`, `INPUT_SOURCE_MISMATCH: expected ahrefs-api`, `MISSING_API_KEY: AHREFS_SERP_API_KEY` (only if SERP endpoint requires its own key — check Ahrefs SERP contract), `SERP_API_ERROR: [status, response_body]`.

## Pull subroutine procedure

1. Validate `manifest_path`; HALT `MISSING_INPUT`.
2. HALT `INPUT_SOURCE_MISMATCH` unless `manifest.input_source == "ahrefs-api"`.
3. Read `manifest.competitors[]`. If empty, return `{competitors_pulled: 0}`.
4. For each competitor: synthesise a per-competitor sub-manifest pointer (or pass a `competitor_slug` and let the endpoint subroutines branch on it — see the implementation choice below) and call the three target endpoint subroutines, redirecting their writes from `raw/anchors.csv` etc. to `raw/competitors/<slug>/anchors.csv` etc.
5. Each endpoint failure under one competitor records the failure under that competitor's slug in `manifest.discovery.competitor_pull_failures[]` and continues with the next competitor. Do not HALT on per-competitor endpoint failures.
6. After all competitors processed, write `manifest.discovery.realised_count` based on which competitors completed all three endpoints; persist to `manifest.json` via temp-file plus atomic rename.
7. Return `{competitors_pulled: <int>, failures: [...]}`.

The synthesis says the pull "reuses the three target-side endpoint subroutines." The cleanest way is to have those endpoint subroutines accept an optional `target_override` and `output_dir_override` input, which the competitor-pull orchestrator supplies. Alternatively, copy-paste-modify the three endpoints into competitor-specific variants — but that breaks DRY badly and is exactly the parallel-path the planning round rejected. Recommend extending the existing three endpoint subroutines with the two optional override inputs; document this as a contract change in `data/ahrefs-anchors-pull.md`, `data/ahrefs-referring-domains-pull.md`, `data/ahrefs-backlinks-pull.md`. This is one extra contract change but avoids forking endpoint logic.

## Benchmark subroutine procedure

1. Validate `target_clustered_anchors`, `target_backlink_pull`, `competitor_backlink_pulls`. HALT `MISSING_INPUT` per existing pattern.
2. Compute target's `BucketDistribution` from `target_clustered_anchors`.
3. For each competitor: call `analysis/anchor-classification` then `analysis/anchor-cluster-keywords` with that competitor's `BacklinkPull`. Compute `BucketDistribution`. Note: the classifier reads `target_site_tokens.brand_tokens` etc. from the competitor's own `BacklinkPull.manifest`, so the per-field token-ownership rule above is what makes this correct.
4. Compute `cluster_shape: Record<cluster_id, ClusterCoverage>` for the union of clusters present in target and competitors.
5. Compute `BenchmarkObservation[]` from a deterministic fact-set:
   - `branded_share_vs_competitor_median`: target branded share, competitor median branded share.
   - `naked_url_share_vs_competitor_median`: same shape for naked-url.
   - `exact_match_share_vs_competitor_median`: same shape for exact-match.
   - `zero_coverage_clusters`: array of `cluster_id` where target_count = 0 and at least one competitor_count > 0.
   - `target_only_clusters`: array of `cluster_id` where target_count > 0 and every competitor_count = 0.
   Each observation carries `applicable_reports: ("team" | "client")[]`.
6. Persist `analysis/competitor-benchmark.json` under the run directory via temp-file plus atomic rename.
7. Return the `CompetitorBenchmark` value to caller.

No-competitor branch: when `competitor_backlink_pulls` is empty or undefined, return target distribution + empty competitors map + empty cluster_shape + empty observations + `competitor_count: 0`. Persist still happens for downstream consumers' read consistency.

## Ordered execution

Land the work in this order so the chain stays bisectable:

1. Extend `libraries/url-normalisation.md` with the competitor slug derivation section.
2. Extend the three target-side endpoint subroutines with optional `target_override` and `output_dir_override` inputs.
3. Update `data/csv-normalise.md` to support the union return type and per-competitor `target_site_tokens` derivation per the per-field rule.
4. Update `prep/csv-ingest-doctor.md` to remove the prohibition and add competitor-folder validation.
5. Create `subroutines/analysis/competitor-discovery.md`.
6. Create `subroutines/data/ahrefs-competitor-pull.md`.
7. Create `subroutines/analysis/competitor-benchmark.md`.
8. Update `subroutines/phases/whole-skill-setup.md` (or its threshold-supplier) so `min_quota_threshold` includes the competitor cap.
9. Update `SKILL.md` subroutine table.
10. Run `meta-update-skill-subroutines` to regenerate any registry index.
11. Add canonical fixtures (see Verification below) and exercise the chain.

# Risks

- **Severity 1 — PSL conflict.** The synthesis's eTLD+1 dedupe contract collides with the skill's no-PSL posture. The two-segment heuristic plus handoff override (Path A) is the recommended resolution, but it is acknowledgedly imperfect for `*.co.uk`-style TLDs. If [10]'s diff later uses strict eTLD+1, drift is possible. Mitigation: document the heuristic in `competitor-discovery.md`, log a manifest note when a multi-segment-TLD competitor is discovered without an override, and surface the count in the discovery artifact's `realised_count` metadata so post-run audit can spot it.
- **Severity 2 — Endpoint subroutine contract change.** Adding `target_override` and `output_dir_override` to `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull` modifies three existing contracts. The alternative — copy-paste competitor-specific variants — was rejected by the planning round. Mitigation: keep the overrides optional with target-equivalent defaults so existing target-pull behaviour is byte-identical when overrides are absent. Add explicit verification: a target-only fixture run produces the same outputs before and after the change.
- **Severity 2 — Filter-override-source ambiguity.** Reading `manifest.filter_overrides[]` resolves where the array lives, but does not specify who populates it. Today there is no upstream subroutine that writes `filter_overrides` into the manifest. Mitigation: either accept that operators hand-edit the manifest before the run (low-tech, matches Tamdoma's analyst-driven workflow) or update `prep/target-resolution` to read a per-target config file and seed `filter_overrides[]` from it. Recommend the hand-edit path for [07] and flag the per-target config as a follow-up if it becomes friction in practice.
- **Severity 3 — Quota field rename drift in planning brief.** The synth plan uses `cumulative_quota_cost`; the live repo uses `quota_cost` plus `pulls[]`. Implementation honours the live names. Risk: anyone reading the planning brief later expects the wrong name. Mitigation: synthesis-pass note in the implementation `plan.md`'s addendum log so the rename is traceable and is not mistaken for a regression.
- **Severity 3 — `target_site_tokens` inheritance for service/location/sentinels.** My per-field rule inherits four fields from the audit target. If a competitor operates in a different service vertical or geography than the audit target, that inheritance might over-cluster their service vocabulary or miscount location-related anchors. Mitigation: this is a known limitation of comparative analysis ("apples-to-apples means same lens for both"). Document it in the benchmark subroutine's preamble. The alternative — per-competitor service token derivation — is much larger scope and not in this issue.
- **Severity 4 — Fixture availability.** The verification work in the synth plan assumes a canonical fixture exists in `kit/fixtures/`. Implementation must confirm a target-with-clusters fixture is present, or build a minimal one. Mitigation: inspect `kit/fixtures/` before writing the verification step plan and inventory what exists vs what needs to be added.
- **Severity 4 — SERP API endpoint specifics.** The synthesis says "Ahrefs (or equivalent SERP endpoint)" but the skill currently has no SERP-pull subroutine. The exact endpoint, select-fields, and quota cost per call are TBD against `https://api.ahrefs.com/v3/...`. Mitigation: document the endpoint contract inside `competitor-discovery.md` once it is chosen; if the chosen endpoint requires a separate auth header from `AHREFS_API_KEY`, surface it as a separate HALT.
- **Severity 4 — Discovery without pull.** Discovery writes `manifest.competitors[]` immediately, then pull runs separately. If discovery succeeds and pull fails entirely (quota gone, network down), `manifest.competitors[]` is populated but `raw/competitors/` is empty. Downstream consumers must guard on `realised_count`, not just `competitors[].length`. Mitigation: write `realised_count: 0` after discovery and increment it only as competitor pulls complete all three endpoints.

# Simpler Alternative

A genuinely simpler path: implement only the CSV-mode benchmark first, defer the API-mode discovery and pull subroutines to a follow-up issue. The benchmark subroutine and `csv-normalise` extension are the high-leverage pieces that unblock [12]'s renderer. API-mode discovery is heavy (PSL conflict, SERP endpoint TBD, quota planning, three endpoint-subroutine contract changes).

Rejected for the same reason the planning round rejected splitting the issue: the seed mandates API-mode auto-discovery, [12] depends on the discovery+pull+benchmark trio working end-to-end against the canonical fixture in both modes, and the API-mode work doesn't get easier by deferring it. But surface the option in case the implementation review pass surfaces unanticipated friction with the SERP endpoint or PSL workaround that justifies a re-scope.

A second simpler alternative: keep the eTLD+1 dedupe at the slug-derivation level only (so `news.acme.com` and `acme.com` produce the same slug `acme-com` via the two-segment heuristic) and do not separately dedupe the `DiscoveredCompetitor[]` array. Equal slugs naturally collapse when written into `manifest.competitors[]` keyed by slug. This is what Path A above effectively does, framed as a slug-only operation. Recommend adopting this framing in the brief as it makes the implementation simpler than treating dedupe as an explicit step.

# Checklist

**Workstream A — Library and endpoint extensions.**

- [ ] Extend `libraries/url-normalisation.md` with `## Competitor Slug Derivation` covering lowercase, strip leading `www.`, replace dots and unsupported chars with `-`, collapse repeats, preserve TLD, two-segment registrable domain default, handoff override path.
- [ ] Add optional `target_override` and `output_dir_override` inputs to `data/ahrefs-anchors-pull.md` frontmatter and procedure. Default behaviour unchanged when absent.
- [ ] Same change to `data/ahrefs-referring-domains-pull.md`.
- [ ] Same change to `data/ahrefs-backlinks-pull.md`.
- [ ] Verify target-only fixture run produces byte-identical CSV output before vs after the override addition.

**Workstream B — Existing subroutine contract changes.**

- [ ] Update `prep/csv-ingest-doctor.md`: remove step 7 prohibition; add step 7' for optional `raw/competitors/` validation; add competitor-scoped HALT codes; flip verification block.
- [ ] Update `data/csv-normalise.md`: add competitor-folder loop; document union return shape `{target, competitors?}`; document per-field `target_site_tokens` rule for competitor pulls; update outputs frontmatter.
- [ ] Update threshold computation in `subroutines/phases/whole-skill-setup.md` (or wherever `min_quota_threshold` is currently supplied to `prep/ahrefs-credentials-doctor`) to include `+ (15 × 3 × per_endpoint_cost)`.

**Workstream C — New subroutine: competitor-discovery.**

- [ ] Create `subroutines/analysis/competitor-discovery.md` with full YAML frontmatter (name, parent_skill, version 1.0.0, subroutine_kind, description, inputs, outputs_written, outputs).
- [ ] Document the 10-step procedure from Recommended Direction.
- [ ] Specify `DiscoveredCompetitor`, `DiscoveryArtifact`, `SerpExclusionRecord`, `FilterOverrideRecord` typescript shapes verbatim from synthesis brief.
- [ ] Document the populated default filter list (self-and-subdomains, Wikipedia, .gov, .edu, B2C aggregators).
- [ ] Document the `manifest.filter_overrides[]` read at start.
- [ ] Document HALT conditions including `MISSING_INPUT`, `INPUT_SOURCE_MISMATCH`, SERP API errors.
- [ ] Document persistence: `manifest.competitors[]`, `manifest.discovery.realised_count`, `manifest.discovery.discovery_cap`.

**Workstream D — New subroutine: ahrefs-competitor-pull.**

- [ ] Create `subroutines/data/ahrefs-competitor-pull.md` with full YAML frontmatter.
- [ ] Document orchestration over the three target-side endpoint subroutines using their new override inputs.
- [ ] Specify per-competitor write paths: `seo/<site_slug>/backlink-pulls/<run_id>/raw/competitors/<slug>/{anchors.csv, referring-domains.csv, backlinks.csv}`.
- [ ] Specify per-endpoint `manifest.pulls[]` line items with `endpoint = "<endpoint_name>@competitor:<slug>"` and identical `cost`/`cost_warning` semantics to target pulls.
- [ ] Specify per-competitor failure isolation, recording failures under `manifest.discovery.competitor_pull_failures[]`.
- [ ] Specify final `manifest.discovery.realised_count` update.
- [ ] Document HALT conditions (`MISSING_INPUT`, `INPUT_SOURCE_MISMATCH`, no top-level HALT for per-competitor failures).

**Workstream E — New subroutine: competitor-benchmark.**

- [ ] Create `subroutines/analysis/competitor-benchmark.md` with full YAML frontmatter.
- [ ] Document the procedure (target distribution, per-competitor distributions via [06] reuse, cluster shape merge, observation computation).
- [ ] Specify `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, `BenchmarkObservation` typescript shapes verbatim from synthesis brief.
- [ ] Specify the deterministic observation set (branded share vs median, naked-url share vs median, exact-match share vs median, zero-coverage clusters, target-only clusters) with stable `observation_id` strings.
- [ ] Specify `applicable_reports` per observation.
- [ ] Document persistence to `analysis/competitor-benchmark.json`.
- [ ] Document the no-competitor branch.

**Workstream F — SKILL.md dispatch.**

- [ ] Append three new rows to `SKILL.md` subroutine table for `analysis/competitor-discovery`, `data/ahrefs-competitor-pull`, `analysis/competitor-benchmark`.
- [ ] Update the "When This Skill Is Used" or scope notes to acknowledge competitor pass.
- [ ] Run `meta-update-skill-subroutines` to regenerate any registry index.

**Workstream G — Fixtures and verification.**

- [ ] Inspect `kit/fixtures/` to inventory available canonical fixtures.
- [ ] Add a target fixture with at least five distinct exact-match clusters (so the top-five rule is non-trivial) and `refdomains` values that make the ranking deterministic.
- [ ] Add a SERP mock fixture per cluster so discovery is deterministic without live Ahrefs calls.
- [ ] Add a CSV-mode fixture with two competitor folders containing the full three-file shape.
- [ ] Add a per-competitor sidecar `manifest.json` in one fixture folder with `brand_tokens` to verify the override path.
- [ ] Add a manifest with `filter_overrides[]` populated to verify the override audit path.
- [ ] Verification: refdomain ranking selects expected top-five clusters in the fixture.
- [ ] Verification: self-filter drops the audit target every run.
- [ ] Verification: filter exclusions record `matched_filter_rule` and `filter_source`.
- [ ] Verification: dedupe collapses `news.acme.com` and `www.acme.com` into one slug `acme-com` with merged `source_clusters[]`.
- [ ] Verification: CSV mode with two competitor folders produces three `BacklinkPull` values; benchmark runs end-to-end.
- [ ] Verification: run without competitors returns no-competitor branch cleanly.
- [ ] Verification: per-competitor classifier uses competitor-owned brand tokens and produces different bucket counts than it would under target tokens.
- [ ] Verification: `manifest.pulls[]` accumulates each competitor endpoint as a separate line item.
- [ ] Verification: `min_quota_threshold` rejects a fixture run with quota below the new formula.

**Workstream H — Sign-off prerequisites.**

- [ ] Both consultants agree on file layout (flat `.md` files), the per-field `target_site_tokens` ownership rule, the PSL-free dedupe path, the endpoint-override approach, and the filter-override source.
- [ ] Implementation synthesis approved before execution.

## Rebuttal Addendum

Codex and I converged on most of the structural shape of [07]'s execution plan — flat subroutine files, three new contracts under `analysis/` and `data/`, csv-ingest-doctor prohibition reversal, csv-normalise extension, orchestration-only pull subroutine, no endpoint forking, SKILL.md dispatch update. The live disagreements come from places where one of us went deeper. Targeting Codex's independent position only.

**Concede: pull-result return shape should be a single typed result, not a union.** Codex proposes `BacklinkPullResult = {target: BacklinkPull, competitors: Record<string, BacklinkPull>}` with `competitors` always present (empty `{}` for target-only runs). My position kept the legacy single-`BacklinkPull` shape for target-only runs and switched to a union return when competitors exist. Codex's framing is better. The "make illegal states unrepresentable" argument applies cleanly here: every consumer always sees the same shape, branching is on `Object.keys(competitors).length === 0`, and the type cannot accidentally hide a competitor list inside an optional field. The "small contract break on paper" is a one-time markdown update across `data/csv-normalise.md`, `phases/whole-skill-pull.md`, and `SKILL.md` — all three need updating anyway. Adopt `BacklinkPullResult` with always-present `competitors: Record<>`.

**Concede: `phases/whole-skill-pull.md` is on the modify list and I missed it.** Codex explicitly calls out updating `whole-skill-pull.md` to dispatch the API-mode competitor path: target pulls → normalise target → discover competitors → competitor pulls → normalise competitors → return enriched `BacklinkPullResult`. My ordered execution mentioned `whole-skill-setup.md` for the threshold but skipped the pull-phase dispatch update entirely. That is a real gap in my plan. Adopt: add `phases/whole-skill-pull.md` to the modified-files list. The new dispatch order (target pull → target normalise → discovery → competitor pull → competitor normalise) is the right pipeline shape because discovery requires the target's `clustered_anchors` from [06], which requires the normalised target `BacklinkPull`. Discovery cannot run before target pull/normalise.

**Concede: document the quota formula in the credentials-doctor itself, not only at the caller.** I said the credentials-doctor "does not change; it already accepts the threshold as input." Codex says: "Update `prep/ahrefs-credentials-doctor.md` to document the competitor-aware quota threshold formula without adding endpoint calls." Codex is right. The doctor is the authoritative reference for what `min_quota_threshold` means; documenting the formula there is more discoverable than burying it in the caller's procedure. The doctor still does not compute the threshold (no cluster discovery, no endpoint calls), but its docstring should describe the formula the caller is expected to compute. Adopt: update both `prep/ahrefs-credentials-doctor.md` (formula docstring) and `subroutines/phases/whole-skill-setup.md` (or wherever the threshold is computed today).

**Concede: rewrite the stale `implementation/plan.md` scaffold.** Codex prominently flagged that the implementation plan placeholder is currently titled "01 backlink-audit-blueprint-scaffold" — leftover scaffolding from a different issue. I noticed it but did not call it out. Codex is right to make it a sign-off prerequisite: synthesis must rewrite `implementation/plan.md` from the scaffold into a real [07] execution brief before any file changes start. Add a checklist item.

**Push back: PSL-free dedupe is a real gap in Codex's position.** Codex's independent position says "registrable-domain dedupe after filtering, with merged `source_clusters[]`" without engaging with the skill's explicit no-PSL prohibition in `libraries/url-normalisation.md`: *"Do not vendor or call the Public Suffix List."* Strict eTLD+1 dedupe in the general case (`news.example.co.uk` vs `example.co.uk`) requires PSL knowledge. My position proposed the two-segment heuristic with handoff override (Path A) as the resolution. Codex's silence on this point is the biggest gap in their plan. Synthesis should adopt the two-segment heuristic plus per-competitor `registrable_domain` override path, document its limitation for `*.co.uk`-style multi-segment TLDs, and log a manifest note rather than HALT when a multi-segment-TLD competitor is discovered without an override.

**Push back: `target_site_tokens` per-field ownership is a seven-field problem, not a one-field problem.** Codex addresses brand-token derivation thoughtfully (Risk 5: "the day-one API rule should keep domain-label tokens mandatory and title-derived tokens optional/configurable") but does not address `location_tokens`, `service_tokens`, `competitor_domain_tokens`, `body_scrape_sentinels`, or `cluster_taxonomy` ownership for competitor `BacklinkPull` values. The live `target_site_tokens` is a seven-field object; saying "competitors get their own brand tokens" leaves six ownership questions unspecified. My position proposed a per-field ownership table:

| Field | Source for competitor BacklinkPull |
|---|---|
| `domain_tokens` | Competitor's own host (apex + `www.` variant) |
| `brand_tokens` | API: registrable-domain label + optional SERP title; CSV: optional sidecar, fallback to label |
| `location_tokens` | Inherited from audit target |
| `service_tokens` | Inherited from audit target |
| `competitor_domain_tokens` | Empty `[]` |
| `body_scrape_sentinels` | Inherited from audit target |
| `cluster_taxonomy` | Inherited from audit target |

Without this rule, the implementation pass has six undefined decisions and six chances to silently miscluster or misclassify competitor anchors. Synthesis should adopt the per-field table verbatim.

**Push back: verification is fixture-based, not just static contract checks.** Codex's verification framing is narrow: "confirm file existence, catalog registration, stale contradictory lines removed, required interfaces present, and no live Ahrefs calls embedded in tests or examples." That covers contract-doc hygiene but misses behavioural verification. The skill already ships canonical fixtures under `kit/fixtures/`. The implement-issue and check-issue passes will exercise the contracts against those fixtures. My verification list includes fixture-based checks: refdomain ranking selects the expected top-five clusters; dedupe collapses `news.acme.com` and `www.acme.com` into one slug with merged `source_clusters[]`; the per-competitor classifier produces different bucket counts under competitor-owned tokens than it would under target tokens; `manifest.pulls[]` accumulates correctly. Static contract checks alone don't catch a refdomain-ranking implementation that picks the wrong clusters or a token-ownership rule that silently miscategorises. Synthesis should keep both layers: Codex's static doc-hygiene checks plus my fixture-based behavioural checks.

**Converge with reframing: endpoint override mechanism.** I proposed adding `target_override` and `output_dir_override` inputs to the three target endpoint subroutines. Codex says: "the competitor pull contract should define a narrow invocation context for competitor runs: target host/url override, output raw directory override, competitor slug, and quota line-item scope." These are the same idea framed differently. Codex bundles the override fields into a single "invocation context" that the orchestrator passes; I treated them as two independent optional inputs. Codex's bundling is slightly cleaner because it groups the four fields that always travel together (target override, output dir, slug, quota line-item scope). Adopt Codex's bundled framing: define a `CompetitorInvocationContext` interface that the orchestrator passes to each endpoint subroutine; default-absent for target runs.

**Lock in: convergent items.** The following are settled and synthesis should treat as locked:

- Three new flat subroutine files: `subroutines/analysis/competitor-discovery.md`, `subroutines/data/ahrefs-competitor-pull.md`, `subroutines/analysis/competitor-benchmark.md`.
- `prep/csv-ingest-doctor.md` removes its "do not inspect" prohibition and adds optional-validate-per-folder behaviour with structured per-competitor HALT codes.
- `data/csv-normalise.md` extends to populate competitor `BacklinkPull` values with the per-field token-ownership rule, returning the chosen result shape.
- The pull subroutine is an orchestration layer over the three existing endpoint subroutines, not a fourth endpoint family.
- API-mode dispatch order: target pull → target normalise → discovery → competitor pull → competitor normalise → return.
- SKILL.md adds three subroutine rows; `meta-update-skill-subroutines` regenerates indexes.
- Token derivation defaults: registrable-domain label mandatory, SERP title optional/configurable, CSV mode reads optional sidecar `manifest.json.brand_tokens`, fallback to label.

**Net direction.** Adopt Codex's `BacklinkPullResult` always-present return shape, the explicit `phases/whole-skill-pull.md` modification, the credentials-doctor formula docstring, the `implementation/plan.md` rewrite-as-prerequisite, and the bundled `CompetitorInvocationContext` framing for endpoint overrides. Adopt my PSL-free two-segment heuristic, the per-field `target_site_tokens` ownership table, and the fixture-based verification layer. The remaining synthesis work is small: one return-shape decision (effectively settled toward Codex's), one verification scope decision (effectively merge), and the per-field rule (effectively my proposal carries because Codex did not engage with the multi-field problem).

## Rebuttal of Rebuttal

User requested a second round. This section targets Codex's `## Rebuttal Addendum` only — the response Codex wrote against my independent position. Most live disagreements were already settled in the first round because both sides converged independently. The remaining surface is small: lock in mutual convergences, address one new framing detail Codex introduced, and push back on one naming choice.

**Lock in: full mutual convergence on `BacklinkPullResult` envelope.** Codex's rebuttal re-argues the always-present `{target, competitors}` shape, including a fallback proposal that `phases/whole-skill-pull.md` normalize the result if synthesis picks the conditional shape. That fallback is moot — I conceded the envelope shape in my first rebuttal independently. Both sides now agree: `data/csv-normalise.md` returns `BacklinkPullResult = {target: BacklinkPull, competitors: Record<string, BacklinkPull>}`, with `competitors: {}` for target-only runs. Synthesis should treat this as locked.

**Lock in: full mutual convergence on credentials-doctor docs update.** Codex's rebuttal pushes back on my "does not change at the contract level" framing, with a stronger proposal: update `SKILL.md`, `phases/whole-skill-setup.md`, AND `prep/ahrefs-credentials-doctor.md` so quota responsibility is visible at every setup/pull boundary, while keeping the doctor itself free of discovery logic. I conceded this in my first rebuttal — the doctor's docstring documents the formula even though the doctor doesn't compute it. Codex sharpens the convergence by extending the docs change to three surfaces (caller, doctor, skill catalog), not just two. Adopt the three-surface update. The doctor's docstring describes the formula expectation; `whole-skill-setup.md` (or its threshold-supplier) computes and passes the value; `SKILL.md` reflects the contract change in its inputs table.

**Concede: `pull_scope` as a third invocation-context field.** Codex's rebuttal extends the override bundle to three fields: `target_override`, `output_dir_override`, and `pull_scope`. I had only specified the first two. Adding `pull_scope` (e.g., a discriminator like `"target" | "competitor"`) is correct because it lets the endpoint subroutines apply scope-aware behaviour without inferring scope from the presence of overrides. The orchestrator passes all three together; the endpoint subroutines treat target behaviour as the default when the bundle is absent. Adopt the three-field invocation context. Whether to bundle them as a single `CompetitorInvocationContext` object (my original framing) or document them as three optional fields that always travel together (Codex's framing) is a small docs-style call — bundle them. A single object makes "always travel together" enforceable in the type system rather than a comment in the docs.

**Push back on naming: "registry-domain approximation" is awkward terminology.** Codex's rebuttal proposes renaming the PSL-free dedupe rule from "registrable domain (Path A heuristic)" to "registry-domain approximation" in implementation docs. The intent is right — make the approximation visible in docs so consumers don't assume strict eTLD+1. But "registry-domain" is not standard naming and risks confusing readers (it conflates with the concept of domain registries). Better terminology: call it the **"two-segment registrable-domain heuristic"** or simply **"registrable-domain (two-segment default)"** in subroutine docs, and in the same paragraph state explicitly: *"This is a PSL-free approximation. It treats the last two dot-segments as the registrable domain, which is correct for single-segment TLDs (`acme.com`, `acme.io`) but incorrect for multi-segment public suffixes (`acme.co.uk` collapses to `co.uk` under this heuristic). Use the per-competitor `registrable_domain` override input for multi-segment-TLD competitors."* The rule needs visibility, but visibility comes from a clear caveat sentence, not from non-standard terminology.

**Re-affirm: synthesis owns the `implementation/plan.md` rewrite.** The current implementation plan is titled "01 backlink-audit-blueprint-scaffold" and is full of "Pending" placeholders. Both Codex's rebuttal and my first rebuttal agreed: synthesis must rewrite this scaffold from inherited intent through to the regression checklist before any file changes start. Lock this as a sign-off prerequisite.

**Re-affirm: PSL-free dedupe, per-field token ownership, fixture-based verification all stand.** Codex's rebuttal explicitly agrees with all three of my push-backs from the first rebuttal. Lock these as mutual:

- Path A: two-segment registrable-domain heuristic plus per-competitor `registrable_domain` override.
- Per-field `target_site_tokens` ownership table covering all seven fields.
- Verification combines static doc-hygiene checks (Codex's framing) with fixture-based behavioural checks (my framing).

**Residual opens for synthesis to settle.** After this round, only two micro-decisions remain genuinely open, and both are docs-style choices rather than substantive forks:

1. Bundle the invocation context as a single `CompetitorInvocationContext` object (my preference) or document the three fields as parallel optional inputs that travel together (Codex's framing). Recommend the single object — type-enforceable cohesion beats prose convention.
2. Name the PSL-free dedupe rule "two-segment registrable-domain heuristic" (my recommendation) or "registry-domain approximation" (Codex's). Recommend the former.

Both are minor enough that synthesis can pick either without changing the implementation work. Everything else from both consultant files is settled and synthesis can rewrite `implementation/plan.md` directly into a coherent execution brief without escalating to the user for a decision.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-02: Initial independent implementation position written from `implementation/plan.md` (placeholder), the synthesised `planning/plan.md`, and live repo evidence in `.claude/skills/test-audit-backlink-portfolio/`.
- 2026-05-02: Claude rebuttal addendum written against Codex's independent implementation position only. Conceded `BacklinkPullResult` shape, `whole-skill-pull.md` modification, doctor formula docstring, plan scaffold rewrite, and bundled invocation-context framing. Pushed back on PSL-free dedupe gap, seven-field token ownership, and fixture-based verification.
- 2026-05-02: Claude rebuttal-of-rebuttal written at user request against Codex's rebuttal addendum, locking mutual convergences and isolating two docs-style residual opens for synthesis.
