# Implementation Plan — 07 backlink-audit-competitor-pass

## Inherited Intent Snapshot

**Requested change.** Land the competitor pass against the live `test-audit-backlink-portfolio` skill: three new flat-file subroutines (`analysis/competitor-discovery`, `data/ahrefs-competitor-pull`, `analysis/competitor-benchmark`), CSV-mode dispatch extensions to `prep/csv-ingest-doctor` and `data/csv-normalise`, an envelope-shaped pull return type, an API-mode pull-phase dispatch update, and a three-surface credentials-doctor docs update so quota responsibility is visible at every setup/pull boundary.

**Execution outcome sought.** API-mode auto-discovery surfaces the top three SERP competitors per top-five exact-match cluster, dedupes them via a PSL-free two-segment registrable-domain heuristic with optional per-competitor override, and pulls the three-file `BacklinkPull` shape per competitor. CSV-mode validates and normalises optional `raw/competitors/<slug>/` folders into per-competitor `BacklinkPull` values. The benchmark subroutine emits a structured `CompetitorBenchmark` artifact persistable to `analysis/competitor-benchmark.json` for [10]/[12]/[13] consumption.

**Why this implementation matters now.** [12]'s renderer has nothing to render in its Competitor Benchmark section, [10]'s diff cannot include competitor drift, and [08]'s patent detectors have no competitor data to operate against until [07] lands. The contract surface touches three existing subroutines (`prep/csv-ingest-doctor`, `data/csv-normalise`, the three Ahrefs endpoint pulls) and adds three new ones, so the diff has to be sequenced for bisectability and verified end-to-end against the canonical fixture before sign-off.

**Constraints and exclusions.**
- All new subroutines are flat `.md` files under `subroutines/<kind>/<name>.md` with YAML frontmatter; no `SUBROUTINE.md` folders. (Drift-1 from planning brief.)
- Quota accounting uses the live names `manifest.quota_cost` (scalar) plus `manifest.pulls[]` (line-item array); the planning brief's `cumulative_quota_cost` does not exist on disk and must not be introduced. (Drift-2.)
- `BacklinkPull.manifest.target_site_tokens` is a seven-field object: `domain_tokens`, `brand_tokens`, `location_tokens`, `service_tokens`, `competitor_domain_tokens`, `body_scrape_sentinels`, `cluster_taxonomy`. Per-competitor ownership is specified field-by-field in the per-field rule below. (Drift-3.)
- `cluster_taxonomy` is a nested key inside `target_site_tokens`, not a sibling of it. "Inherited from audit target" means copying the nested key. (Drift-4.)
- `prep/csv-ingest-doctor`'s explicit prohibition ("Do not inspect `raw/competitors/`") and its matching verification assertion must be inverted; this is a reversal, not an addition. (Drift-5.)
- `libraries/url-normalisation.md` forbids vendoring or calling the Public Suffix List. The dedupe rule uses a PSL-free two-segment registrable-domain heuristic with a per-competitor `registrable_domain` override path for multi-segment public suffixes. (Drift-6.)
- Discovery is API-mode-only. CSV mode never calls discovery; the user's folder list is the discovery result.
- Benchmark is mode-agnostic and consumes a normalised competitor `Record<>` regardless of source.
- Pull subroutine is a thin orchestration layer over the three existing endpoint subroutines via the bundled `CompetitorInvocationContext`. No fourth endpoint family.
- Pre-dedupe discovery cap is fixed at 5 × 3 = 15. Per-cluster ceiling is 3. No higher.
- Competitor classification reuses [06] (`anchor-classification`, `anchor-cluster-keywords`); no parallel classifier.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: the three endpoint subroutines accept an optional bundled override context rather than being forked into competitor-specific variants; `data/csv-normalise.md` returns one always-present envelope shape rather than a conditional union; the slug rule lives in `libraries/url-normalisation.md` rather than in a new library; competitor classification reuses [06] rather than introducing a parallel classifier.

**Execution trigger.** User approves this implementation brief. Issue advances `I-synth → I-ready`. Implementation work proceeds against the ordered execution structure below.

## Implementation scope

**New flat subroutine files** under `.claude/skills/test-audit-backlink-portfolio/subroutines/`:

- `analysis/competitor-discovery.md`
- `data/ahrefs-competitor-pull.md`
- `analysis/competitor-benchmark.md`

**Modified existing subroutine files** under `.claude/skills/test-audit-backlink-portfolio/subroutines/`:

- `prep/csv-ingest-doctor.md` — invert step 7 prohibition; add optional `raw/competitors/` validation; add per-competitor HALT codes; flip verification block.
- `data/csv-normalise.md` — extend to populate per-competitor `BacklinkPull` values; return the always-present `BacklinkPullResult` envelope; populate competitor `target_site_tokens` per the per-field rule below.
- `data/ahrefs-anchors-pull.md` — accept optional bundled `CompetitorInvocationContext` input; default target context preserves target URL and output path while using the subroutine-ID endpoint line item.
- `data/ahrefs-referring-domains-pull.md` — same change.
- `data/ahrefs-backlinks-pull.md` — same change.
- `phases/whole-skill-setup.md` — extend `min_quota_threshold` computation to include the competitor cap; pass the new threshold value to `prep/ahrefs-credentials-doctor`.
- `phases/whole-skill-pull.md` — update API-mode dispatch order: target pull → target normalise → target classify → target cluster ([06]) → discovery → competitor pull → competitor normalise → return enriched `BacklinkPullResult`.
- `prep/ahrefs-credentials-doctor.md` — docstring documents the competitor-aware threshold formula. No procedural change; doctor still does not discover clusters or call data endpoints.

**Library extension** (DRY-preserving, not a new file):

- `libraries/url-normalisation.md` — add a `## Competitor Slug Derivation` section codifying the slug rule (lowercase, strip leading `www.`, replace dots and unsupported chars with `-`, collapse repeats, preserve TLD) plus the **two-segment registrable-domain heuristic** with override path. Keeps the rule conceptually inseparable from existing host normalisation rather than spinning out a new `libraries/competitor-slug.md`.

**Catalog/registry updates**:

- `SKILL.md` — append three subroutine rows for the new contracts; reflect the `BacklinkPullResult` return type in the inputs/outputs table; reflect the credentials-doctor threshold-formula contract change.
- Verify registry state after the three new subroutine docs land. This skill has no separate generated registry index; `SKILL.md` is the canonical subroutine table.

## Non-goals

- Not implementing competitor patent detectors ([08]).
- Not implementing competitor diffing across runs ([10]).
- Not implementing final report-prose generation ([12], [13]). Benchmark emits structured `BenchmarkObservation` records only.
- Not running discovery in CSV mode.
- Not requiring competitors at preflight; a no-competitor run is valid.
- Not pulling more than 3 competitors per cluster pre-dedupe (per-cluster ceiling stays at 3).
- Not introducing a parallel `CompetitorBacklinkPull` type. Competitor pulls share the `BacklinkPull` contract identically with the target.
- Not introducing `cumulative_quota_cost`; the live names `manifest.quota_cost` + `manifest.pulls[]` are what implementation writes.
- Not vendoring or calling the Public Suffix List under any execution path.

## Deliverables

### Locked TypeScript shapes (all subroutine docs reference these verbatim)

```typescript
interface BacklinkPullResult {
  target: BacklinkPull;
  competitors: Record<string, BacklinkPull>;     // empty {} for target-only runs
}

interface CompetitorInvocationContext {
  target_override: string;                       // host or canonical URL the endpoint should pull for
  output_dir_override: string;                   // raw output directory the endpoint should write into
  pull_scope: "target" | "competitor";           // discriminator; endpoint behaviour conditional on this
}

interface DiscoveredCompetitor {
  competitor_slug: string;
  host: string;
  registrable_domain: string;
  source_clusters: {
    cluster_id: string;
    queried_keyword: string;
    serp_rank_at_discovery: number;              // 1, 2, or 3
  }[];
}

interface DiscoveryArtifact {
  competitors: DiscoveredCompetitor[];
  exclusions: SerpExclusionRecord[];
  realised_count: number;
  discovery_cap: number;                         // 15
}

interface SerpExclusionRecord {
  candidate_host: string;
  registrable_domain: string;
  source_cluster_id: string;
  serp_rank_at_discovery: number;
  matched_filter_rule: string;                   // e.g. "filter_aggregators:yelp.com"
  filter_source: "default" | "override";
}

interface FilterOverrideRecord {
  filter_id: string;                             // e.g. "filter_aggregators"
  action: "disable" | "extend" | "remove_entry";
  reason: string;
  affected_patterns: string[];
  override_source: "manifest";
}

interface CompetitorBenchmark {
  target_slug: string;
  target: BucketDistribution;
  competitors: Record<string, BucketDistribution>;
  cluster_shape: Record<string, ClusterCoverage>;
  observations: BenchmarkObservation[];
  competitor_count: number;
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
  competitor_counts: Record<string, number>;
}

interface BenchmarkObservation {
  observation_id: string;                        // stable, e.g. "branded_share_vs_competitor_median"
  facts: Record<string, number | string>;
  applicable_reports: ("team" | "client")[];
}
```

### Per-field `target_site_tokens` ownership rule

| Field | Source for competitor `BacklinkPull` |
|---|---|
| `domain_tokens` | Derived from competitor's own host (apex + `www.` variant) using the same rule as `libraries/url-normalisation.md`. |
| `brand_tokens` | API mode: `[registrable-domain second-level label] + [first salient noun phrase from SERP title]` (title-derived guess can be disabled by config). CSV mode: optional sidecar `manifest.json` with `brand_tokens`, fallback to registrable-domain second-level label. |
| `location_tokens` | Inherited from audit target's `target_site_tokens.location_tokens`. The audit's geographic frame is the comparison lens. |
| `service_tokens` | Inherited from audit target's `target_site_tokens.service_tokens`. Service-intent overlap with the target requires a common vocabulary. |
| `competitor_domain_tokens` | Empty `[]`. The audit target uses this list to recognise "links from competitors" inside its own backlink portfolio; not meaningful for the competitor's own pull. |
| `body_scrape_sentinels` | Inherited from audit target's `target_site_tokens.body_scrape_sentinels`. Downstream signals are common across the comparison. |
| `cluster_taxonomy` | Inherited from audit target's `target_site_tokens.cluster_taxonomy`. Required for service-intent matching to stay comparable. |

The rule is the answer to all six unspecified ownership questions left implicit by the planning brief. Implementation must apply it field-by-field; never reuse the audit target's `brand_tokens` for a competitor.

### PSL-free dedupe contract (two-segment registrable-domain heuristic)

The dedupe rule applies inside slug derivation (so `news.acme.com`, `www.acme.com`, and `acme.com` all produce slug `acme-com`) and again on the post-filter discovery candidate set (equal slugs collapse with merged `source_clusters[]`).

Default rule: registrable domain = the lowercased host's last two dot-segments. Examples: `www.acme.com` → `acme.com`; `news.acme.com` → `acme.com`. Override path: when an upstream handoff supplies an explicit `registrable_domain` per discovered competitor (rare; only multi-segment public suffixes such as `*.co.uk`), use it.

Subroutine docs must call this the **"two-segment registrable-domain heuristic"** and include this caveat sentence verbatim:

> *This is a PSL-free approximation. It treats the last two dot-segments as the registrable domain, which is correct for single-segment TLDs (`acme.com`, `acme.io`) but incorrect for multi-segment public suffixes (`acme.co.uk` collapses to `co.uk` under this heuristic). Use the per-competitor `registrable_domain` override input for multi-segment-TLD competitors.*

When a multi-segment-TLD competitor is discovered without an override, log a manifest note rather than HALT; surface the count in the discovery artifact's `realised_count` metadata so post-run audit can spot it.

### Filter contract (two-record audit shape, populated default)

The default config in `analysis/competitor-discovery.md`:

```yaml
filter_self_and_subdomains: true        # always applied; not overridable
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

`manifest.json.filter_overrides[]` carries `FilterOverrideRecord` entries (read once at run start; populated upstream by analyst hand-edit). `DiscoveryArtifact.exclusions[]` carries `SerpExclusionRecord` entries (populated per dropped candidate during discovery). The two record types stay distinct because they answer different audit questions: "what did the analyst change about the filter for this run?" versus "which SERP candidates got dropped and why?"

The aggregator filter ships **populated** by default. B2C service verticals — Tamdoma's primary consumer pattern — have aggregator-dominated SERPs; an empty default would make API mode structurally broken on day one. The override discipline makes per-target deviation safe and visible.

Filter-override population is an upstream concern. For [07], the manifest is hand-edited by the analyst before the run (low-tech, matches the analyst-driven workflow). A future per-target config seeded into `manifest.filter_overrides[]` by `prep/target-resolution` is a documented follow-up, not a [07] blocker.

### Quota threshold formula (three-surface docs visibility)

```
required_quota = target_pull_cost
               + (discovery_cap × per_competitor_endpoint_count × per_endpoint_cost)
where discovery_cap = 5 × 3 = 15 pre-dedupe
      per_competitor_endpoint_count = 3
```

The formula is documented at three surfaces:

1. **`prep/ahrefs-credentials-doctor.md` docstring** — explains what `min_quota_threshold` means for API mode. Doctor procedure does not change; it still consumes a caller-supplied threshold, runs no discovery, and calls no data endpoints.
2. **`phases/whole-skill-setup.md`** (or whichever subroutine supplies the threshold today) — computes the value and passes it to the doctor. This is where the formula is *applied*.
3. **`SKILL.md` inputs/outputs table** — reflects the threshold contract change in the catalog so the boundary is visible from outside the skill.

After discovery, the realised competitor count is written back to `manifest.json` so post-run quota accounting reconciles.

### `BacklinkPullResult` envelope

`data/csv-normalise.md` always returns `BacklinkPullResult = {target: BacklinkPull, competitors: Record<string, BacklinkPull>}`. Target-only runs return `competitors: {}`. Every consumer of `csv-normalise` always sees the same shape; branching is on `Object.keys(competitors).length === 0`. This change ripples into `phases/whole-skill-pull.md`, `SKILL.md`, and any downstream consumer documentation; all three are on the modify list anyway.

### API-mode pull-phase dispatch order

`phases/whole-skill-pull.md` updated to:

```
target pulls (3 endpoints) → normalise target →
target classify + target cluster ([06]) →
discovery (analysis/competitor-discovery) →
competitor pulls (data/ahrefs-competitor-pull, orchestration over 3 endpoints × N competitors) →
normalise competitors (data/csv-normalise extension) →
return BacklinkPullResult
```

Discovery requires the target's `clustered_anchors` from [06], which requires the normalised target `BacklinkPull`. Therefore discovery cannot run before target pull/normalise. CSV-mode dispatch stays simpler: target normalise → competitor normalise → return.

### `CompetitorInvocationContext` bundled framing

The three endpoint subroutines (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`) accept an optional `CompetitorInvocationContext` input bundle. Default-absent: target context reads `manifest.target_url`, writes the existing target raw CSV path, and records the target line item with the subroutine-ID endpoint name. Default-present: the endpoint pulls for `context.target_override`, writes to `context.output_dir_override`, and appends `@competitor:<slug>` to the same subroutine-ID endpoint base for manifest line-item naming and audit-trail attribution.

The bundle is a single object, not three parallel optional inputs, so type-enforced cohesion replaces "always travels together" prose convention. A future caller cannot pass only `output_dir_override` and silently produce mismatched target metadata.

### `manifest.pulls[]` line-item naming

Competitor endpoint pulls record their cost into `manifest.pulls[]` with `endpoint` extended to `<endpoint_name>@competitor:<slug>`. Examples:

```
data/ahrefs-anchors-pull@competitor:acme-pestcontrol-com
data/ahrefs-referring-domains-pull@competitor:acme-pestcontrol-com
data/ahrefs-backlinks-pull@competitor:acme-pestcontrol-com
```

`manifest.quota_cost` (scalar) accumulates the same way it does for target pulls. Post-run reconciliation can attribute cost to specific competitors via the suffix.

### CSV-mode dispatch (per Drift-5 reversal)

`prep/csv-ingest-doctor.md` step 7 currently reads "Do not inspect `raw/competitors/` or any competitor CSV path." Replace with: *if `raw/competitors/` exists, walk each subfolder and validate `anchors.csv`, `referring-domains.csv`, `backlinks.csv` presence and required-column headers using the same column sets as the target.* HALT codes per competitor slug:

- `MISSING_COMPETITOR_ANCHORS_CSV: <slug>`
- `MISSING_COMPETITOR_REFERRING_DOMAINS_CSV: <slug>`
- `MISSING_COMPETITOR_BACKLINKS_CSV: <slug>`
- `COMPETITOR_HEADER_REQUIRED_COLUMN_MISSING: <slug>:<column>`

Verification block flips: "competitor folders, when present, were validated identically to the target."

`data/csv-normalise.md` extends to: after producing the target `BacklinkPull`, check whether `raw/competitors/` exists; if so, for each subfolder produce a competitor `BacklinkPull` using the same alias-resolution and parsing routine, with `manifest.competitor_slug = <subfolder name>` and `manifest.target_site_tokens` populated per the per-field rule. Always returns `BacklinkPullResult` regardless of whether competitors are present.

### Discovery subroutine procedure (`analysis/competitor-discovery.md`)

1. Validate `manifest_path` and `clustered_anchors` inputs. HALT `MISSING_INPUT: <key>`.
2. HALT `INPUT_SOURCE_MISMATCH: expected ahrefs-api` unless `manifest.input_source == "ahrefs-api"`. CSV mode must not call discovery.
3. Read `manifest.filter_overrides[]` (default `[]`).
4. Group exact-match `clustered_anchors` rows by `cluster_id`; sum each cluster's `refdomains`. Sort descending; tie-break by `cluster_id` ascending; take top five.
5. For each top-five cluster, pick the highest-frequency anchor token (alphabetical tie-break) as `queried_keyword`.
6. For each top-five cluster, query the SERP endpoint for `queried_keyword`. Take top three organic results.
7. For each candidate apply: self-and-subdomains filter (always on), then `filter_domains`, then `filter_aggregators`. Apply per-target `FilterOverrideRecord` deltas to the relevant subset. Record a `SerpExclusionRecord` for every dropped candidate with `matched_filter_rule` and `filter_source`.
8. Surviving candidates: dedupe by registrable domain via the two-segment heuristic; equal slugs collapse with merged `source_clusters[]`.
9. Write `manifest.competitors = DiscoveredCompetitor[]`, `manifest.discovery.realised_count`, `manifest.discovery.discovery_cap = 15` via temp-file plus atomic rename.
10. Return `DiscoveryArtifact` to caller.

HALT codes: `MISSING_INPUT: <key>`, `INPUT_SOURCE_MISMATCH: expected ahrefs-api`, `MISSING_API_KEY: AHREFS_SERP_API_KEY` (only if SERP endpoint requires its own key), `SERP_API_ERROR: [status, response_body]`. SERP endpoint contract specifics (URL, select-fields, per-call cost) are documented inside this subroutine when chosen against `https://api.ahrefs.com/v3/...`.

### Pull subroutine procedure (`data/ahrefs-competitor-pull.md`)

1. Validate `manifest_path`. HALT `MISSING_INPUT`.
2. HALT `INPUT_SOURCE_MISMATCH: expected ahrefs-api`.
3. Read `manifest.competitors[]`. If empty, return `{competitors_pulled: 0, failures: []}`.
4. For each competitor, build a `CompetitorInvocationContext` with `target_override = competitor.host`, `output_dir_override = seo/<site_slug>/backlink-pulls/<run_id>/raw/competitors/<competitor_slug>/`, `pull_scope = "competitor"`. Call the three endpoint subroutines with the bundle.
5. Per-endpoint failure for one competitor: record under `manifest.discovery.competitor_pull_failures[]` keyed by competitor slug; continue with the next competitor. Do not HALT on per-competitor endpoint failures.
6. After all competitors processed, update `manifest.discovery.realised_count` based on competitors completing all three endpoints; persist via temp-file plus atomic rename.
7. Return `{competitors_pulled: <int>, failures: [...]}`.

### Benchmark subroutine procedure (`analysis/competitor-benchmark.md`)

1. Validate `target_clustered_anchors`, `target_backlink_pull`, `competitor_backlink_pulls`. HALT `MISSING_INPUT`.
2. Compute target's `BucketDistribution` from `target_clustered_anchors`.
3. For each competitor: call `analysis/anchor-classification` then `analysis/anchor-cluster-keywords` with that competitor's `BacklinkPull`. Compute `BucketDistribution`.
4. Compute `cluster_shape: Record<cluster_id, ClusterCoverage>` for the union of clusters present in target and competitors.
5. Compute deterministic `BenchmarkObservation[]`:
   - `branded_share_vs_competitor_median`: target branded share, competitor median branded share.
   - `naked_url_share_vs_competitor_median`: same shape.
   - `exact_match_share_vs_competitor_median`: same shape.
   - `zero_coverage_clusters`: `cluster_id`s where `target_count = 0` and at least one `competitor_count > 0`.
   - `target_only_clusters`: `cluster_id`s where `target_count > 0` and every `competitor_count = 0`.
   Each carries `applicable_reports: ("team" | "client")[]`.
6. Persist `analysis/competitor-benchmark.json` via temp-file plus atomic rename.
7. Return the `CompetitorBenchmark` value.

**No-competitor branch.** When `competitor_backlink_pulls` is empty or undefined: return target distribution + empty competitors map + empty cluster_shape + empty observations + `competitor_count: 0`. Persistence still happens for downstream read consistency.

### Subroutine docs note: comparative inheritance limitation

The benchmark subroutine's preamble documents the apples-to-apples limitation of inheriting `service_tokens`, `location_tokens`, and `body_scrape_sentinels` from the audit target: when a discovered competitor operates in a meaningfully different vertical or geography, that inheritance can over-cluster service vocabulary or miscount location-related anchors. This is a known limitation of comparative analysis and not a [07] regression.

## Risks

- **Severity 1 — PSL-free dedupe imperfection on multi-segment public suffixes.** The two-segment heuristic produces `co.uk` for `acme.co.uk`. Override path exists. Mitigation: log a manifest note rather than HALT when a multi-segment-TLD competitor lands without an override; surface count in `realised_count` metadata; document caveat verbatim in subroutine docs. Accept that strict eTLD+1 dedupe in [10]'s diff is a downstream concern that may need its own resolution.
- **Severity 2 — Endpoint subroutine contract change.** Adding `CompetitorInvocationContext` to the three endpoint subroutines modifies live contracts. Mitigation: bundle is optional; default-absent path preserves the current target and output path while deliberately recording the target line item with the subroutine-ID endpoint name for target/competitor reconciliation. Verification: the offline fixture guard checks the static default-context and competitor-context contracts because the endpoint surface is markdown-only in this issue.
- **Severity 2 — Filter-override population responsibility is unowned.** Today no upstream subroutine writes `filter_overrides` into the manifest. Mitigation: accept analyst hand-edit for [07] (matches Tamdoma's analyst-driven workflow); flag a per-target config seeded by `prep/target-resolution` as a follow-up if friction surfaces in practice.
- **Severity 2 — Comparative inheritance over-clustering.** Inheriting four `target_site_tokens` fields from the audit target can over-cluster service vocabulary for vertically-different competitors. Mitigation: documented limitation in benchmark subroutine preamble; per-competitor service-token derivation deferred as out of scope for [07].
- **Severity 3 — Quota field naming drift between planning brief and live repo.** Planning brief says `cumulative_quota_cost`; live repo uses `quota_cost` + `pulls[]`. Implementation honours live names. Mitigation: addendum log notes the rename so future readers do not mistake it for a regression.
- **Severity 3 — Discovery without pull leaves `manifest.competitors[]` populated and `raw/competitors/` empty.** Mitigation: write `manifest.discovery.realised_count: 0` after discovery; increment only as competitor pulls complete all three endpoints. Downstream consumers must guard on `realised_count`, not `competitors[].length`.
- **Severity 4 — Fixture availability.** Verification depends on `kit/fixtures/` having a target-with-clusters fixture, a SERP mock per cluster, and CSV-mode competitor folders. Mitigation: inspect `kit/fixtures/` before fixture work; build minimal fixtures only where missing; do not over-fixture.
- **Severity 4 — SERP API endpoint specifics TBD.** Skill currently has no SERP-pull subroutine. Mitigation: document endpoint URL, select-fields, and per-call cost inside `competitor-discovery.md` once chosen; if a separate auth header is required, surface it as a separate `MISSING_API_KEY` HALT.

## Ordered execution structure

Land the work in this order so the chain stays bisectable:

1. **Library extension.** Extend `libraries/url-normalisation.md` with `## Competitor Slug Derivation` (slug rule + two-segment registrable-domain heuristic + override path + caveat sentence). No subroutine wires depend on this yet, so it lands cleanly.
2. **Endpoint contract changes.** Add optional `CompetitorInvocationContext` input bundle to `data/ahrefs-anchors-pull.md`, `data/ahrefs-referring-domains-pull.md`, `data/ahrefs-backlinks-pull.md`. Document scope-conditional behaviour. Verify the static default-context contract preserves the target path when the bundle is absent.
3. **`data/csv-normalise.md` extension.** Add competitor-folder loop; populate per-competitor `target_site_tokens` per the per-field rule; return `BacklinkPullResult` always-present envelope; update outputs frontmatter.
4. **`prep/csv-ingest-doctor.md` reversal.** Remove step 7 prohibition; add step 7' optional `raw/competitors/` validation; add per-competitor HALT codes; flip verification block.
5. **Create `subroutines/analysis/competitor-discovery.md`.** Full YAML frontmatter, 10-step procedure, locked TypeScript shapes, populated default filter list, two-record audit shape, HALT codes, manifest persistence detail.
6. **Create `subroutines/data/ahrefs-competitor-pull.md`.** Full frontmatter, orchestration procedure over the three endpoint subroutines using `CompetitorInvocationContext`, per-competitor write paths, per-endpoint `manifest.pulls[]` line-item naming, failure-isolation rules, `manifest.discovery.realised_count` update, HALT codes.
7. **Create `subroutines/analysis/competitor-benchmark.md`.** Full frontmatter, procedure (target distribution → per-competitor distributions via [06] reuse → cluster shape merge → deterministic observations), locked TypeScript shapes, persistence to `analysis/competitor-benchmark.json`, no-competitor branch, comparative-inheritance limitation preamble.
8. **Phase dispatch updates.** Update `phases/whole-skill-setup.md` so `min_quota_threshold` includes the competitor cap formula. Update `phases/whole-skill-pull.md` API-mode dispatch order: target pull → target normalise → target classify → target cluster ([06]) → discovery → competitor pull → competitor normalise → return enriched `BacklinkPullResult`.
9. **Credentials-doctor docstring.** Update `prep/ahrefs-credentials-doctor.md` to document the competitor-aware threshold formula. Procedure unchanged.
10. **Catalog updates.** Append three subroutine rows to `SKILL.md`; update inputs/outputs table for the `BacklinkPullResult` return type and the credentials-doctor threshold contract; update "When This Skill Is Used" to acknowledge competitor pass.
11. **Registry verification.** Confirm no separate generated registry index exists for this skill and that `SKILL.md` remains the canonical subroutine table.
12. **Fixtures and verification.** Build the canonical fixtures listed in the regression checklist; exercise the chain end-to-end in both API and CSV modes.

## Review Addendum

- Last review date: 2026-05-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Prior checked agents: Codex (initial) + Claude (confirmation) + Codex (repair pass) + Codex (self re-check) + Claude (re-check pass) + Codex (wording repair) + Codex (self clean re-check) + Claude (clean re-check)
- Issue state: D-merge-07-backlink-audit-competitor-pass
- Summary: Clean re-check. All five prior Fix Checklist items are repaired in the implementation contract; plan body is internally consistent with the subroutine-docs surface. Issue advanced `C-fix → D-merge`.

### Fix Checklist

- [x] No required fixes remain.
  - [x] Re-verified prior Severity 1 [06] dispatch fix at `phases/whole-skill-pull.md:41-42` and verification line `:60`.
  - [x] Re-verified prior Severity 1 benchmark `target_clustered_anchors` fix at `analysis/competitor-benchmark.md:13-15`, procedure step 4 (`:84`), and HALT (`:119`).
  - [x] Re-verified prior Severity 3 `manifest.pulls[]` naming fix across the three endpoint subroutines (target = subroutine ID; competitor = subroutine ID `@competitor:<slug>`).
  - [x] Re-verified prior Severity 4 `data/csv-normalise.md` frontmatter type fix (`outputs.backlink_pull_result.type: "BacklinkPullResult"`).
  - [x] Re-verified Codex's wording reconciliation: lines 40, 238, 317, 374, 377, and 457 now describe the default-absent path accurately (target URL/output path preserved; endpoint line item deliberately uses subroutine ID).

## Regression checklist

**Workstream A — Library and endpoint extensions.**

- [x] `libraries/url-normalisation.md` has `## Competitor Slug Derivation` covering slug rule + two-segment registrable-domain heuristic + override path + caveat sentence verbatim.
- [x] `data/ahrefs-anchors-pull.md` accepts optional `CompetitorInvocationContext`; target context preserves target URL/output path and records the subroutine-ID endpoint line item.
- [x] Same change to `data/ahrefs-referring-domains-pull.md`.
- [x] Same change to `data/ahrefs-backlinks-pull.md`.
- [x] Target-only endpoint default-context contract preserves the target and output path while using the subroutine-ID endpoint line item when `CompetitorInvocationContext` is absent (static/offline regression guard).

**Workstream B — Existing subroutine contract changes.**

- [x] `prep/csv-ingest-doctor.md` step 7 prohibition removed; step 7' optional-validate-per-folder added; per-competitor HALT codes added; verification block flipped.
- [x] `data/csv-normalise.md` adds competitor-folder loop; documents `BacklinkPullResult` always-present envelope; documents per-field `target_site_tokens` rule for competitor pulls; outputs frontmatter reflects new return type.
- [x] `phases/whole-skill-setup.md` (or threshold-supplier) computes `target_pull_cost + (15 × 3 × per_endpoint_cost)` and passes it to `prep/ahrefs-credentials-doctor`.
- [x] `phases/whole-skill-pull.md` API-mode dispatch updated: target pull → target normalise → target classify → target cluster ([06]) → discovery → competitor pull → competitor normalise → return `BacklinkPullResult`.
- [x] `prep/ahrefs-credentials-doctor.md` docstring documents the competitor-aware threshold formula; procedure unchanged.

**Workstream C — New subroutine: competitor-discovery.**

- [x] `subroutines/analysis/competitor-discovery.md` exists with full YAML frontmatter (name, parent_skill, version 1.0.0, subroutine_kind, description, inputs, outputs_written, outputs).
- [x] 10-step procedure documented per the deliverables section.
- [x] `DiscoveredCompetitor`, `DiscoveryArtifact`, `SerpExclusionRecord`, `FilterOverrideRecord` shapes verbatim.
- [x] Populated default filter list documented.
- [x] `manifest.filter_overrides[]` read-at-start documented.
- [x] HALT codes documented (`MISSING_INPUT`, `INPUT_SOURCE_MISMATCH`, SERP API errors, optional `MISSING_API_KEY`).
- [x] Persistence: `manifest.competitors[]`, `manifest.discovery.realised_count`, `manifest.discovery.discovery_cap`.
- [x] Two-segment registrable-domain heuristic documented with caveat sentence verbatim.

**Workstream D — New subroutine: ahrefs-competitor-pull.**

- [x] `subroutines/data/ahrefs-competitor-pull.md` exists with full YAML frontmatter.
- [x] Orchestration over the three endpoint subroutines using `CompetitorInvocationContext` documented.
- [x] Per-competitor write paths: `seo/<site_slug>/backlink-pulls/<run_id>/raw/competitors/<slug>/{anchors.csv, referring-domains.csv, backlinks.csv}`.
- [x] Per-endpoint `manifest.pulls[]` line items with `endpoint = "<endpoint_name>@competitor:<slug>"` and identical `cost`/`cost_warning` semantics to target pulls.
- [x] Per-competitor failure isolation, recording under `manifest.discovery.competitor_pull_failures[]`.
- [x] Final `manifest.discovery.realised_count` update.
- [x] HALT conditions documented; no top-level HALT for per-competitor failures.

**Workstream E — New subroutine: competitor-benchmark.**

- [x] `subroutines/analysis/competitor-benchmark.md` exists with full YAML frontmatter.
- [x] Procedure documented (target distribution, per-competitor distributions via [06] reuse, cluster shape merge, deterministic observation set).
- [x] `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, `BenchmarkObservation` shapes verbatim.
- [x] Deterministic observation set (5 stable `observation_id` strings) documented with `applicable_reports` per observation.
- [x] Persistence to `analysis/competitor-benchmark.json` via temp-file plus atomic rename.
- [x] No-competitor branch documented.
- [x] Comparative-inheritance limitation preamble documented.

**Workstream F — Catalog and registry.**

- [x] Three new rows in `SKILL.md` subroutine table for `analysis/competitor-discovery`, `data/ahrefs-competitor-pull`, `analysis/competitor-benchmark`.
- [x] `SKILL.md` inputs/outputs table reflects `BacklinkPullResult` return type.
- [x] `SKILL.md` reflects the credentials-doctor threshold-formula contract change.
- [x] `SKILL.md` "When This Skill Is Used" acknowledges competitor pass.
- [x] Registry update verified: no separate registry index exists for this skill; `SKILL.md` table is canonical and `skills:scan` reports `test-audit-backlink-portfolio: COMPLIANT`.

**Workstream G — Fixtures and verification.**

- [x] `kit/fixtures/` inventory captured before fixture work.
- [x] Discovery fixture exists with five exact-match clusters and `refdomains` values that make ranking deterministic.
- [x] SERP mock fixture per cluster so discovery is deterministic without live Ahrefs calls.
- [x] CSV-mode fixture with two competitor folders containing the full three-file shape.
- [x] One competitor folder includes a sidecar `manifest.json` with `brand_tokens` to verify the override path.
- [x] Manifest fixture with `filter_overrides[]` populated to verify the override audit path.
- [x] **Behavioural verification: refdomain ranking selects expected top-five clusters** in the deterministic fixture.
- [x] **Behavioural verification: self-filter** drops the audit target every run.
- [x] **Behavioural verification: filter exclusions** record `matched_filter_rule` and `filter_source` per dropped SERP candidate.
- [x] **Behavioural verification: dedupe** collapses `news.acme.com` and `www.acme.com` into one slug `acme-com` with merged `source_clusters[]`.
- [x] **Behavioural verification: CSV mode with two competitor folders** produces three `BacklinkPull` values inside one `BacklinkPullResult`; benchmark runs end-to-end.
- [x] **Behavioural verification: no-competitor run** returns `BacklinkPullResult` with `competitors: {}`; benchmark returns the no-competitor branch cleanly.
- [x] **Behavioural verification: per-competitor classifier** uses competitor-owned `brand_tokens` and produces different bucket counts than it would under the audit target's tokens.
- [x] **Behavioural verification: `manifest.pulls[]`** accumulates each competitor endpoint as a separate `<endpoint_name>@competitor:<slug>` line item.
- [x] **Behavioural verification: `min_quota_threshold`** rejects a fixture run with quota below `target_pull_cost + (15 × 3 × per_endpoint_cost)`.
- [x] **Behavioural verification: filter override** records a `FilterOverrideRecord` and the affected SERP candidates that previously filtered now pass; both record types audit-trailed.
- [x] **Static doc-hygiene verification: no live Ahrefs calls** embedded in tests or examples.
- [x] **Static doc-hygiene verification: stale contradictory lines removed** — `csv-ingest-doctor` no longer says "do not inspect competitors"; `SKILL.md` no longer claims pull returns one bare `BacklinkPull`.
- [x] **Static doc-hygiene verification: no `cumulative_quota_cost`** appears anywhere in implementation diff.
- [x] **Static doc-hygiene verification: `BacklinkPull.manifest.target_site_tokens`** references in new docs treat it as a seven-field nested object including `cluster_taxonomy`.

**Workstream H — Sign-off prerequisites.**

- [x] User approves this implementation brief (issue advances `I-synth → I-ready`).
- [x] All three new subroutine docs land before any catalog/registry update so `meta-update-skill-subroutines` sees them.
- [x] Endpoint contract change (Workstream A) lands before `data/ahrefs-competitor-pull.md` (Workstream D) so the orchestrator's contract reference is real.

## Rollout notes

- **Bisectability.** The 12-step ordered execution is designed so any single step can be reverted without breaking the rest. Library extension lands first (no consumers); endpoint contract change keeps target URL and target raw output paths stable while intentionally standardising endpoint line-item names; csv-normalise and csv-ingest-doctor changes are independent of the new subroutines; new subroutines land before catalog updates so registry regeneration is the last write.
- **Fixture-first.** Workstream G fixtures should be built incrementally as their corresponding subroutines land, not all at the end. The discovery fixture lands with step 5; the CSV-mode fixture lands with step 4; the benchmark fixture lands with step 7.
- **No live Ahrefs calls in verification.** All API-mode behavioural verification uses the SERP mock fixture and pre-generated CSV fixtures. Live Ahrefs calls are forbidden in tests and examples per existing skill convention.
- **Documentation first, code second.** This skill is contract-driven. Every implementation step is a markdown contract change; there is no application code to write. The verification surface is a combination of static doc-hygiene checks and fixture-based behavioural runs of the contract chain.
- **Follow-up flagged.** Per-target filter-override config seeding from `prep/target-resolution` is documented as a follow-up if analyst hand-edit becomes friction in practice. Not a [07] blocker.

## Done means

- Three new flat subroutine files exist with full frontmatter, locked TypeScript shapes, and complete procedures.
- Six existing subroutine/phase files modified per spec without regressing target-only behaviour.
- `BacklinkPullResult` envelope is the documented return shape across `data/csv-normalise.md`, `phases/whole-skill-pull.md`, and `SKILL.md`.
- Two-segment registrable-domain heuristic is documented in `libraries/url-normalisation.md` with caveat sentence verbatim and is the single source of truth for both slug derivation and discovery-stage dedupe.
- Per-field `target_site_tokens` ownership rule is applied at csv-normalise time and is documented in the discovery and benchmark subroutines.
- Registry update is accounted for: no separate registry index exists for this skill; `SKILL.md` table is canonical and `skills:scan` reports `test-audit-backlink-portfolio: COMPLIANT`.
- All Workstream G behavioural and static-hygiene verifications pass on the canonical fixture in both API and CSV modes.
- Issue advances `I-synth → I-ready` once user approves; execution begins against the ordered structure.

## Addendum log

- 2026-05-02: Claude clean check-issue re-check (user prompt: "Run check-issue again now. codex says it's done. review"). Independently re-verified all five prior Fix Checklist items against the live skill surface: (1) [06] dispatch in `phases/whole-skill-pull.md` steps 4–5; (2) `target_clustered_anchors` required-input restored on `analysis/competitor-benchmark.md`; (3) subroutine-ID-based `manifest.pulls[]` naming with `@competitor:<slug>` only for competitor scope across the three endpoint subroutines; (4) `data/csv-normalise.md` frontmatter output type aligned to `BacklinkPullResult`; (5) plan-prose staleness reconciled at lines 40, 238, 317, 374, 377, and 457 (default-absent path now described as "preserves target URL/output path" while explicitly using the subroutine-ID line item, matching the implemented docs). Plan body and subroutine surface are internally consistent. State confirmed at `D-merge-07-backlink-audit-competitor-pass` in both worktree and main checkout (rename was already applied by Codex's earlier clean pass; no drift to reconcile).
- 2026-05-02: Codex clean check-issue pass using GPT-5 Codex (current session). Re-checked the repaired implementation contract and changed skill docs against the active plan, reran offline verification, and found no remaining findings. Issue advanced from `C-fix-07-backlink-audit-competitor-pass` to `D-merge-07-backlink-audit-competitor-pass` in both the active worktree and main checkout after prefix drift reconciliation.
- 2026-05-02: Codex repaired the Codex/Claude re-check finding by reconciling implementation-plan endpoint wording with the chosen subroutine-ID `manifest.pulls[]` convention. The plan now states that default target context preserves target URL and target raw output paths while intentionally using `data/ahrefs-<endpoint>-pull` line items; competitor context appends `@competitor:<slug>`. Workstream A items were re-marked complete after offline verification.
- 2026-05-02: Claude check-issue re-check pass (user prompt: "Run check-issue again now. Codex implemented the fixes"). Independently verified the four prior Fix Checklist items against the actual subroutine docs: (1) `phases/whole-skill-pull.md` steps 4–5 dispatch [06] before discovery; (2) `analysis/competitor-benchmark.md` requires `target_clustered_anchors` with verification covering the target bucket-distribution path; (3) all three endpoint subroutines record subroutine-ID-based `manifest.pulls[]` line items with `@competitor:<slug>` only in competitor scope; (4) `data/csv-normalise.md` frontmatter output type is `BacklinkPullResult`. Codex's self-flagged item 5 (stale "byte-identical default-absent" wording at plan lines 40, 238, 317, 364–367, 447) was confirmed still present and still gating; state stays `C-fix-07-...` in both checkouts.
- 2026-05-02: Codex check-issue re-check using GPT-5 Codex (current session) found one remaining docs-contract mismatch: the endpoint subroutine docs and verifier now correctly use subroutine-ID `manifest.pulls[]` names for target and competitor pulls, but this implementation plan still says the default endpoint context is byte-identical and preserves the old target endpoint line item. Prior blocker repairs remain verified; state stays `C-fix-07-...`.
- 2026-05-02: Codex repaired all active C-fix checklist items from the Codex and Claude reviews: added the target [06] classify/cluster handoff before discovery, restored `target_clustered_anchors` as a benchmark input, standardised target and competitor `manifest.pulls[]` endpoint names on subroutine IDs, aligned `data/csv-normalise.md` frontmatter with `BacklinkPullResult`, and expanded offline verification for those contracts.
- 2026-05-02: Claude check-issue confirmation pass: independently inspected all 13 modified files and 3 new subroutines against the synthesised plan. Confirmed Codex's two merge-blocking findings (pull-phase [06] dispatch gap; benchmark dropped `target_clustered_anchors`). Added two minor docs-hygiene items to the Fix Checklist: `manifest.pulls[]` endpoint-naming consistency between target and competitor line items, and `data/csv-normalise.md` frontmatter output type alignment. State remains `C-fix-07-...` in both checkouts; no rename needed.
- 2026-05-02: Codex check-issue review using GPT-5 Codex (current session) found two merge-blocking contract gaps: pull-phase discovery lacks a concrete [06] `clustered_anchors` producer/input, and `analysis/competitor-benchmark.md` omits the planned `target_clustered_anchors` input. Issue moved to `C-fix` in both worktree and primary checkout.
- 2026-05-02: Codex QA review addendum written by Codex using GPT-5 Codex (current session). Review verified the implemented markdown contract surfaces and offline fixture checks, marked only evidenced regression checklist items complete, and left fixture/verification overclaims open for follow-up.
- 2026-05-02: Codex resolved QA review findings: added five-cluster SERP mock coverage, moved `filter_overrides[]` into the manifest fixture, documented Ahrefs SERP endpoint URL/fields/cost in `analysis/competitor-discovery.md`, expanded offline verifier coverage for endpoint default context, quota rejection, filter override pass-through, dedupe, and benchmark/no-competitor simulation, then marked the evidenced checklist items complete.
- 2026-05-02: Implementation completed and issue advanced from `I-ready` to `C-ready` in both the active worktree and primary checkout after duplicate-state guard verification.
- 2026-04-29: Implementation plan placeholder created during issue scaffolding (titled "01 backlink-audit-blueprint-scaffold"). To be filled after planning synthesis.
- 2026-05-02: Codex independent implementation position written from the placeholder, the synthesised `planning/plan.md`, and live repo contracts.
- 2026-05-02: Claude independent implementation position written from the same sources, identifying six concrete drifts between the planning brief and the live `test-audit-backlink-portfolio` skill.
- 2026-05-02: Codex rebuttal addendum written against Claude's independent position; Claude rebuttal addendum written against Codex's independent position. Both consultants converged on the structural shape; live disagreements narrowed to docs-style residuals.
- 2026-05-02: Claude rebuttal-of-rebuttal written at user request against Codex's rebuttal addendum, locking mutual convergences and isolating two docs-style residual opens.
- 2026-05-02: Implementation synthesis: rewrote `plan.md` from the stale "01 backlink-audit-blueprint-scaffold" placeholder into a coherent [07] execution brief that merges both consultant positions, both rebuttal addendums, and Claude's rebuttal-of-rebuttal. Locked decisions:
  - Three new flat `.md` subroutines under `subroutines/<kind>/<name>.md` (Drift-1).
  - Live quota names `manifest.quota_cost` + `manifest.pulls[]`; per-competitor line item suffix `@competitor:<slug>` (Drift-2).
  - Seven-field `target_site_tokens` per-field ownership rule including nested `cluster_taxonomy` (Drift-3, Drift-4).
  - `prep/csv-ingest-doctor.md` step 7 prohibition reversal with verification flip and per-competitor HALT codes (Drift-5).
  - Two-segment registrable-domain heuristic with override path and caveat sentence; standardised name, not "registry-domain approximation" (Drift-6).
  - `BacklinkPullResult = {target, competitors: Record<>}` always-present envelope.
  - `CompetitorInvocationContext` bundled three-field input (`target_override`, `output_dir_override`, `pull_scope`) for the three endpoint subroutines.
  - Three-surface credentials-doctor docs update (`prep/ahrefs-credentials-doctor.md`, `phases/whole-skill-setup.md`, `SKILL.md`).
  - API-mode pull-phase dispatch order: target pull → target normalise → target classify → target cluster ([06]) → discovery → competitor pull → competitor normalise → return.
  - Two-record filter audit shape (`FilterOverrideRecord` at run start + `SerpExclusionRecord` per dropped candidate); populated default filter list.
  - Verification combines static doc-hygiene checks with fixture-based behavioural checks.
  No residual user choice required; awaiting approval before `I-ready`.
