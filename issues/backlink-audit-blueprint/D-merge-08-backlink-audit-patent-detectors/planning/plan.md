# Planning Plan — 08 backlink-audit-patent-detectors

## User Intent Snapshot

**Requested change.** Encode the four patent-bound detection passes — surge detection, context fingerprint, source topicality, branded share — as framework subroutines that bind directly to entries in [02]'s patent kit and emit structured findings for [12]'s renderer to consume.

**Outcome sought.** Each detector reads classified anchors (from [06]) plus referring-domain and per-link data, applies its patent-grounded heuristic, emits a structured finding object with citation_keys, evidence rows, and severity. Detectors do not render prose — that is [12]'s job. Every finding's citation_key resolves through `kit/patent-reference/INDEX.md` ([02]).

**Why this matters now.** These four detectors are the analytical heart of the blueprint. Without them, the report has no patent-grounded findings, only bucket distributions. The Buffalo run hand-drove all four; this sub-issue makes them framework subroutines.

**Constraints and exclusions.**
- One subroutine per patent-pattern, not one mega-detector.
- Findings emit `citation_keys` (from [02]'s INDEX), not free-text patent strings. The renderer resolves keys at render time.
- Detectors run on the target AND on each competitor (so [07]'s benchmark can include patent-pattern comparisons).
- No percentage-target prescriptions in detector output. Findings describe pattern presence and signal strength, not "you should be at X%."
- No silent algorithm fallbacks inside a detector. If required evidence is absent, the detector emits no finding (or an explicit insufficient-evidence structured result), it does not switch to a different detection algorithm under the same patent binding.
- Heuristic thresholds are documented in subroutine config and grounded against the canonical fixture before locking.
- Caveat semantics derive from the kit entry's hook label (`[grounded]` vs `[interpretive]`), not from detector-local prose.

**Decision trigger.** Both consultants agree the four subroutine contracts, the finding output shape, the threshold-derivation rule, the no-fallback rule, the kit-derived caveat rule, and the runs-on-competitors-too dispatch. User approves before I-draft.

## Scope

In scope (four subroutines):

- `subroutines/analysis/patent-surge-detection` — temporal-clustering check (US 8,577,893 + US 8,407,231, both `[grounded]`). Detects sudden inbound rate increases.
- `subroutines/analysis/patent-context-fingerprint` — rare-word context fingerprinting (US 8,577,893, `[grounded]`). Detects clusters of links whose rare-token surroundings collide.
- `subroutines/analysis/patent-source-topicality` — body-vs-anchor topicality (US 7,603,345 + US 10,235,423, both `[interpretive]`). Flags off-topic anchor / source-domain pairings.
- `subroutines/analysis/patent-branded-share` — branded-share ratio + editorial-citation gap (US 6,285,999, `[interpretive]`). Computes the metric without prescribing a target.

Out of scope:

- The patent kit itself ([02]).
- Service-page coverage and sanity checks ([09]).
- The diff vs prior run ([10]).
- Disavow tail building ([11]) — though it consumes `patent-source-topicality` and `toxicity-tiering` outputs.
- Renderer logic ([12]).
- Validators ([13]).
- Vendor-quality judgment (Ahrefs SS, DR, link_type) — owned by [15].
- Per-link toxicity tiering — owned by [16].

## Non-goals

- Do not produce prose findings here. Findings are structured objects.
- Do not output recommendations. The detectors describe; the report explains.
- Do not bake percentage prescriptions into detector logic. The branded-share detector reports the ratio plus the editorial-citation gap; it does not assert "this is too low," and it does not scale severity by ratio.
- Do not import vendor-quality gates (DR thresholds, Ahrefs SS) into patent detectors. Patent detectors report patent-grounded patterns; corroboration with vendor signals happens in [11], [15], [16].
- Do not silently fall back to a different algorithm when required evidence is absent. Emit no finding, or an explicit insufficient-evidence structured result.

## Deliverables

### PatentFinding contract

The shared finding shape every detector emits:

```typescript
interface PatentFinding {
  finding_id: string;
  detector_id:
    | "patent-surge-detection"
    | "patent-context-fingerprint"
    | "patent-source-topicality"
    | "patent-branded-share";
  citation_keys: Array<
    | "us-6285999"
    | "us-7603345"
    | "us-8407231"
    | "us-8577893"
    | "us-10235423"
  >;
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;
  pattern_name: string;
  evidence: {
    anchor_rows: ClusteredAnchorSummaryRow[];
    referring_domain_rows: ReferringDomainRow[];
    backlink_rows: BacklinkRow[];
    metrics: Record<string, number | string>;
  };
  caveats: string[];
}
```

Rules:

- `citation_keys` is a literal union of the five keys currently in `kit/patent-reference/INDEX.md`. Adding a future key requires extending the union deliberately.
- `evidence` uses three named arrays, not a row-type union. Each detector populates the arrays it actually used; the arrays it did not use are empty `[]`. Empty arrays are preferred over omitted fields so the renderer and `[13]` validator can introspect each finding without runtime type narrowing.
- `competitor_slug` is present iff `scope === "competitor"`.
- `caveats` is a string array sourced from the bound kit entries' `## Caveats` section, populated only when the bound hook is `[interpretive]` or when the kit entry's `## Caveats` contains material that applies to this finding's pattern. Never populated from detector-local prose.
- `finding_id` is deterministic and ordering-independent: `sha1(detector_id + "|" + scope + "|" + (competitor_slug ?? "") + "|" + pattern_name + "|" + evidence_fingerprint)`. The `evidence_fingerprint` is a sorted hash of the evidence row identifiers (e.g. sorted `link_id` for `backlink_rows`, sorted `anchor` for `anchor_rows`, sorted `domain` for `referring_domain_rows`). This gives `[10]`'s diff a stable per-finding key that survives row reordering.

### Per-detector contracts

`analysis/patent-surge-detection`:

```yaml
inputs:
  - BacklinkPull
  - ClusteredAnchorSummaryRow[]
primary_time_series:
  - prefer BacklinkRow.first_seen_link when BacklinkPull.links is non-empty
  - else ReferringDomainRow.first_seen
  - aggregate AnchorSummaryRow.first_seen is supporting evidence only, not primary
heuristic:
  window_days: 14
  median_lookback_days: 90
  surge_ratio_threshold: 2.0       # daily count > 2× median over lookback
  min_links_for_finding: 10        # do not emit on tiny fluctuations
calibrated_against:
  fixture: kit/fixtures/canonical-pull
  cluster_label: source_cluster == "surge" (test-oracle only; not read at runtime)
citation_keys: [us-8407231, us-8577893]
hook_status: grounded (us-8407231-link-appearance-rate-shift, us-8577893-context-count-distribution-shift)
caveats: copied from us-8407231 ## Caveats and us-8577893 ## Caveats when material
severity_map:
  surge_ratio < 3.0 → low
  surge_ratio in [3.0, 5.0) → medium
  surge_ratio in [5.0, 10.0) → high
  surge_ratio >= 10.0 → critical
evidence_required:
  - non-empty backlink_rows OR non-empty referring_domain_rows
  - if neither is available, emit no finding
no_fallback: detector does not switch to a different time-series source than declared
```

`analysis/patent-context-fingerprint`:

```yaml
inputs:
  - BacklinkPull
  - ClusteredAnchorSummaryRow[]
primary_evidence:
  - BacklinkRow.snippet_left + BacklinkRow.anchor + BacklinkRow.snippet_right (per-link)
heuristic:
  surrounding_token_count_per_side: 5
  rare_token_corpus_frequency_max: 1e-4
  shared_rare_token_threshold: 3   # 3 of the 5 rare tokens shared per side
  min_cluster_size: 5
calibrated_against:
  fixture: kit/fixtures/canonical-pull
  cluster_label: source_cluster == "context-fingerprint" (test-oracle only)
citation_keys: [us-8577893]
hook_status: grounded (us-8577893-rare-word-context-fingerprint)
caveats: copied from us-8577893 ## Caveats when material
severity_map:
  cluster_size in [5, 10) → low
  cluster_size in [10, 25) → medium
  cluster_size >= 25 → high
evidence_required:
  - BacklinkRow.snippet_left and BacklinkRow.snippet_right populated for the rows under consideration
  - if snippets are absent, emit no finding for those rows
no_fallback:
  - the detector does not fall back to anchor-text-only fingerprinting
  - if a future degraded-mode detector is needed, it ships as a separate subroutine with its own patent binding (or none)
```

`analysis/patent-source-topicality`:

```yaml
inputs:
  - BacklinkPull
  - ClusteredAnchorSummaryRow[]
anchor_topic_source:
  - cluster_id (for exact-match) or token analysis (other buckets) on ClusteredAnchorSummaryRow
source_topic_source:
  - ReferringDomainRow.extra fields when the export carried domain title/description
  - BacklinkRow source-side text when available
  - if neither is populated, emit no finding for those rows
heuristic:
  match_score: cosine similarity over token sets
  flag_threshold: match_score < 0.2
calibrated_against:
  fixture: kit/fixtures/canonical-pull
  cluster_label: source_cluster == "off-topic" (test-oracle only)
citation_keys: [us-7603345, us-10235423]
hook_status: interpretive (us-7603345-related-phrase-topicality, us-10235423-entity-weighted-source-fit)
caveats: required, copied from us-7603345 ## Caveats and us-10235423 ## Caveats
severity_map:
  flagged_count in [1, 5) → low
  flagged_count in [5, 20) → medium
  flagged_count >= 20 → high
no_dr_gate:
  - detector does NOT apply DR < 30 or any other vendor-quality gate
  - vendor-quality corroboration is owned by [15] (ahrefs-spam-signals) and consumed by [11] (disavow tail)
no_fallback:
  - detector does not synthesize source-topic from domain-name token analysis when source text fields are absent
  - if source text is absent for a row, that row contributes no flag
consumed_by:
  - [11] disavow tail builder, treating this output as augmenter (not primary) per [16] guidance
```

`analysis/patent-branded-share`:

```yaml
inputs:
  - BacklinkPull
  - ClassifiedAnchorSummaryRow[]
metrics:
  branded_count: count(bucket == "branded")
  naked_url_count: count(bucket == "naked-url")
  exact_match_count: count(bucket == "exact-match")
  generic_count: count(bucket == "generic")
  spam_count: count(bucket == "spam")
  total_legitimate: branded + naked_url + exact_match + generic   # spam excluded
  branded_share: branded_count / total_legitimate
  editorial_citation_gap: branded_count - (naked_url_count + exact_match_count)
calibrated_against:
  not threshold-based — this detector reports the metric on every run
citation_keys: [us-6285999]
hook_status: interpretive (us-6285999-weighted-link-score-share)
caveats: required, copied from us-6285999 ## Caveats
severity:
  always "info" — branded share is a distribution metric over the whole portfolio,
  not a pattern-vs-no-pattern detection. Severity above info would read as a
  prescription regardless of how the subroutine docs frame it.
no_fallback: detector emits the metric whenever ClassifiedAnchorSummaryRow[] is non-empty
note:
  - the detector does NOT specify renderer placement (executive summary inclusion is [12]'s decision)
```

### Threshold derivation discipline

Each subroutine's `SUBROUTINE.md` includes a `## Threshold derivation` section documenting:

1. The exact canonical-fixture cluster used for calibration (referenced by `source_cluster` label).
2. The threshold values that fire on the seeded pattern.
3. The threshold values that do not fire on the clean editorial baseline.
4. The expected `[13]` test-corpus assertion: detector fires on cluster, does not fire on baseline.

`source_cluster` is a fixture/test-oracle column. Runtime detectors must not branch on it.

### Competitor dispatch

Each detector is a pure function `(BacklinkPull, ClusteredAnchorSummaryRow[]) → PatentFinding[]`. The orchestrating phase code iterates `BacklinkPullResult.target` plus `Object.values(BacklinkPullResult.competitors)`. The detector itself has no awareness of "I'm running on a competitor"; it reads only the pull it was given.

Each competitor `BacklinkPull` carries its own `manifest.target_site_tokens` per the `data/csv-normalise.md` field-by-field rule:

- `domain_tokens`: competitor-owned.
- `brand_tokens`: competitor-owned. **Never reuse the audit target's brand_tokens for a competitor.**
- comparison fields (location, service, body_scrape, cluster_taxonomy): inherited from audit target.

`patent-branded-share` reads `manifest.target_site_tokens.brand_tokens` from the pull it was given, so competitor branded-share computes against the competitor's brand vocabulary. `patent-source-topicality` similarly reads the per-pull tokens. Findings tag `scope` and (where applicable) `competitor_slug`.

### Citation resolution flow

```
detector emits PatentFinding with citation_keys: ["us-8577893", "us-8407231"]
  ↓
[12] renderer resolves each key against kit/patent-reference/INDEX.md
  ↓
INDEX.md → kit/patent-reference/<key>.md
  ↓
renderer pulls citation_string and (when present) caveats from that file
  ↓
report prose includes the citation string verbatim
  ↓
[13] validator confirms every finding's citation_keys all resolve
  ↓
unresolvable key → [13] hard-fails the report (not the detector)
```

Detectors are write-side; validators are read-side.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `kit/patent-reference/INDEX.md` ([02]).
- `kit/patent-reference/us-{6285999,7603345,8407231,8577893,10235423}.md` (kit entries; hook labels confirmed grounded vs interpretive).
- `kit/fixtures/canonical-pull/README.md` ([05]).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md` (canonical row contracts: `BacklinkPull`, `BacklinkPullResult`, `AnchorSummaryRow`, `ReferringDomainRow`, `BacklinkRow`).
- The Buffalo run's hand-driven analysis prose for what the patent findings should look like.

## Findings

- The kit's hook labels are the source of truth for caveat polarity. Surge and context fingerprint hooks are `[grounded]`; source topicality (both bound patents) and branded share are `[interpretive]`. Detectors copy caveat text from the bound kit entries' `## Caveats` section, never from detector-local prose, and never from a stale "speculative mapping" label that does not exist in the kit.
- Context fingerprint cannot run faithfully without per-link snippets. `BacklinkRow.snippet_left` and `BacklinkRow.snippet_right` are the primary evidence; aggregate anchor rows lose the snippet entirely and cannot support row-by-row proof.
- Source topicality cannot apply a vendor-quality gate without imported judgment. The patent-topicality detector reports topical mismatch on patent grounds; corroboration with Ahrefs DR / SS / link_type is owned by [15] and merged into disavow decisions by [11].
- Branded share is structurally different from the other three detectors: surge, context fingerprint, and source topicality detect patterns; branded share computes a portfolio-level distribution metric. Severity above `info` reintroduces the percentage-prescription failure mode the no-prescription rule is designed to prevent.
- `finding_id` is needed for `[10]`'s cross-run diff and must be deterministic and ordering-independent. Sequence-based ids fail on row reordering; an evidence-fingerprint hash survives it.
- Surge primary time series should be link-level (`BacklinkRow.first_seen_link`) when available, falling back to domain-level only when `BacklinkPull.links` is empty. This is a declared input choice, not a runtime algorithm fallback — the detector still uses the same patent binding either way.

## Judge synthesis

The two consultants converged on a wide swath of the brief: four separate detectors, citation_keys (not patent strings), pure-function detectors, threshold derivation grounded in fixture, no prose findings, no percentage prescriptions, severity as signal strength, competitor dispatch through the same contracts, and the patent-kit-resolves-at-render-time flow. None of those needed adjudication.

Three real disagreements remained after both rebuttals.

**(1) Source-topicality DR<30 gate.** Claude proposed pairing `match_score < 0.2` with `DR_of_referring_domain < 30` to suppress false positives on legitimate cross-vertical citations. Codex argued this imports vendor-quality judgment into a patent-topicality detector, double-counting work that [15] (Ahrefs spam signals) and [11] (disavow corroboration) already own.

Codex wins on first principles. The detector's contract is "report topical mismatch on patent grounds." A high-DR off-topic citation is still a topical mismatch — its quality interpretation is downstream. Letting DR leak into the detector blurs which subroutine owns which signal and produces silent semantic bugs when a maintainer later changes the DR threshold thinking they are tuning topicality. The synthesized brief drops the DR gate. Severity scales by `flagged_count` magnitude; corroboration happens at the disavow boundary in [11], which already reads [15]'s signals and [16]'s tiers.

**(2) Context-fingerprint anchor-text-only fallback.** Claude proposed degraded-mode anchor-text-only fingerprinting when snippets are unavailable, flagged via `pattern_name`. Codex argued this changes the detector's identity — surrounding-context detection becomes anchor-permutation detection — while still claiming the same patent binding.

Codex wins on contract integrity. US 8,577,893's `[grounded]` hook is specifically "rare words on both sides of a link." A detector that ignores the surroundings and operates on anchor permutations alone has a different semantic claim and would need either a different patent binding or no binding at all. The synthesized brief drops the fallback: if `snippet_left` and `snippet_right` are absent for a row, that row contributes no fingerprint evidence. If anchor-permutation detection turns out to be useful later, it ships as a separate subroutine.

**(3) Source-topicality fallback to domain-name token analysis.** Same shape as (2). Claude proposed synthesizing source topic from domain-name tokens when source text fields are absent. Codex argued this manufactures evidence that the data does not support.

Codex wins. The synthesized brief drops the fallback: if source text is absent for a row, that row contributes no flag.

Beyond the three forks, the synthesis also fixes a factual error from the original planning brief that Claude's independent position parroted: caveats for surge/context were labeled "speculative mapping," but the kit marks those hooks `[grounded]`. The interpretive hooks live on source topicality and branded share. The brief has been rewritten so caveat polarity matches the kit, and the caveat-source-of-truth rule is bound to the kit entry's hook label rather than detector-local prose.

The merged contract also adopts Codex's row-name fidelity (`AnchorSummaryRow` / `ClusteredAnchorSummaryRow` / `ReferringDomainRow` / `BacklinkRow`), explicit-array evidence shape, citation_keys as a literal union, link-first surge time series, competitor-owned tokens, and `source_cluster` as a fixture/test-oracle label only. It keeps Claude's `finding_id` field with Codex's sharper definition (deterministic evidence-fingerprint hash, not sequence). It keeps Claude's flat-`info` branded-share severity (Codex agreed in rebuttal). It scopes the simpler-alternative posture to runtime helper code only — contracts stay locked at the precision shown above.

## Decision

Build the four subroutines with the contracts above. Approve gating on user sign-off; no unresolved fork remains.

## Dependencies

- [02] kit/patent-reference: source of truth for citation strings, hook labels, and caveats.
- [05] kit/fixtures/canonical-pull: source of calibration clusters with `source_cluster` test-oracle column.
- [06] anchor classification: produces `ClusteredAnchorSummaryRow[]` and `ClassifiedAnchorSummaryRow[]`.
- `data/csv-normalise`: produces `BacklinkPullResult` with `BacklinkPull.links`, `BacklinkPull.referring_domains`, `BacklinkPull.anchors`, and per-pull `manifest.target_site_tokens`.
- [12] renderer: consumes `PatentFinding[]`, resolves `citation_keys` through `kit/patent-reference/INDEX.md`.
- [13] validator: hard-fails the report if any `citation_keys` entry fails to resolve.
- [10] diff: uses `finding_id` as the stable per-finding key across runs.
- [11] disavow tail: consumes `patent-source-topicality` findings as augmenter.
- [15] ahrefs-spam-signals: owns vendor-quality judgment; not consumed by [08] detectors.
- [16] toxicity-tiering: owns per-link tier assignment; not consumed by [08] detectors.

## Detailed checklist

**Workstream A — Surge detector.**
- [ ] `subroutines/analysis/patent-surge-detection/SUBROUTINE.md`. Sliding-window contract with link-first time series, domain-level fallback only when `BacklinkPull.links` is empty.
- [ ] `## Threshold derivation` section: surge cluster in canonical fixture (referenced by `source_cluster == "surge"` as test-oracle), `surge_ratio_threshold = 2.0`, `window_days = 14`, `median_lookback_days = 90`, `min_links_for_finding = 10`.
- [ ] Citation keys: `us-8407231`, `us-8577893`. Hook status: grounded. Caveats copied from kit `## Caveats` sections when material.
- [ ] Severity map documented (`< 3.0 → low`, `[3.0, 5.0) → medium`, `[5.0, 10.0) → high`, `≥ 10.0 → critical`).
- [ ] No silent fallback: detector emits no finding when neither `BacklinkPull.links` nor `BacklinkPull.referring_domains` carries usable `first_seen` data.

**Workstream B — Context fingerprint detector.**
- [ ] `subroutines/analysis/patent-context-fingerprint/SUBROUTINE.md`. Per-link rare-token cluster contract operating on `BacklinkRow.snippet_left + BacklinkRow.anchor + BacklinkRow.snippet_right`.
- [ ] `## Threshold derivation` section: context-fingerprint cluster in canonical fixture (`source_cluster == "context-fingerprint"`), `surrounding_token_count_per_side = 5`, `rare_token_corpus_frequency_max = 1e-4`, `shared_rare_token_threshold = 3`, `min_cluster_size = 5`.
- [ ] Citation keys: `us-8577893`. Hook status: grounded. Caveats copied from kit `## Caveats` when material.
- [ ] Severity map documented (`[5, 10) → low`, `[10, 25) → medium`, `≥ 25 → high`).
- [ ] No silent fallback: rows missing `snippet_left` or `snippet_right` contribute no fingerprint evidence; the detector does not switch to anchor-text-only.

**Workstream C — Source topicality detector.**
- [ ] `subroutines/analysis/patent-source-topicality/SUBROUTINE.md`. Anchor-vs-source topic match using clustered anchors plus available source-text fields.
- [ ] `## Threshold derivation` section: off-topic cluster in canonical fixture (`source_cluster == "off-topic"`), `match_score` cosine similarity threshold `0.2`.
- [ ] Citation keys: `us-7603345`, `us-10235423`. Hook status: interpretive. Caveats required, copied from kit `## Caveats`.
- [ ] Severity map documented (`[1, 5) → low`, `[5, 20) → medium`, `≥ 20 → high`).
- [ ] **No DR gate.** Detector does not apply `DR < 30` or any other vendor-quality threshold. Vendor-quality corroboration is owned by [15] and consumed by [11].
- [ ] **No source-text fallback.** Rows missing both `ReferringDomainRow.extra` source-text fields and `BacklinkRow` source-side text contribute no flag; the detector does not synthesize source topic from domain-name tokens.
- [ ] Output consumable by [11]'s disavow tail builder as augmenter.

**Workstream D — Branded share detector.**
- [ ] `subroutines/analysis/patent-branded-share/SUBROUTINE.md`. Counts plus ratio plus editorial-citation gap. Spam excluded from `total_legitimate`.
- [ ] Citation key: `us-6285999`. Hook status: interpretive. Caveats required, copied from kit `## Caveats`.
- [ ] **Severity fixed at `info`.** Subroutine docs explicitly forbid scaling severity by ratio magnitude. The no-prescription rule is the no-problem-statement rule for this detector.
- [ ] No percentage prescriptions in metrics or pattern_name.
- [ ] No statement about renderer placement (executive summary inclusion is [12]'s decision).
- [ ] Reads `manifest.target_site_tokens.brand_tokens` from the pull it was given. Competitor pulls compute against competitor brand vocabulary.

**Workstream E — PatentFinding contract.**
- [ ] `finding_id` formula: `sha1(detector_id + "|" + scope + "|" + (competitor_slug ?? "") + "|" + pattern_name + "|" + evidence_fingerprint)`. `evidence_fingerprint` is a sorted hash of evidence row identifiers (sorted `link_id`, sorted `anchor`, sorted `domain`).
- [ ] `evidence` shape: explicit `anchor_rows`, `referring_domain_rows`, `backlink_rows` arrays plus `metrics` map. Detectors populate the arrays they used and leave the others as `[]`.
- [ ] `citation_keys` typed as the literal-union of the five current kit keys.
- [ ] `caveats` populated from bound kit entries' `## Caveats` sections, never from detector-local prose.

**Workstream F — Competitor dispatch.**
- [ ] Each detector is a pure function over a single `BacklinkPull` plus its anchor classification. Detector has no competitor awareness.
- [ ] Orchestrator iterates `BacklinkPullResult.target` plus each `BacklinkPullResult.competitors[slug]`, sets `scope` and `competitor_slug` on each emitted finding.
- [ ] Detectors read `manifest.target_site_tokens` from the pull they were given. Audit-target tokens never leak into competitor runs.

**Workstream G — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register all four subroutines in `test-audit-backlink-portfolio` `SKILL.md`.

**Workstream H — Verification.**
- [ ] Each detector fires on the corresponding seeded fixture cluster (calibration assertion).
- [ ] No detector fires on the clean editorial baseline.
- [ ] Every emitted `citation_keys` entry resolves through `kit/patent-reference/INDEX.md`.
- [ ] `caveats` populated for findings bound to interpretive hooks; populated for findings bound to grounded hooks only when the kit entry's `## Caveats` text materially applies.
- [ ] Each detector runs on target and each competitor; `scope` and `competitor_slug` tagged correctly; competitor branded-share computed against competitor `brand_tokens`.
- [ ] Detectors are pure: same input → same findings. No shared mutable state. `finding_id` is stable across row reordering.
- [ ] No percentage prescriptions in any detector output. Branded-share severity always `info`.
- [ ] No silent algorithm fallbacks: context fingerprint emits nothing when snippets absent, source topicality emits nothing when source text absent, surge emits nothing when neither time series available.
- [ ] No DR gate or vendor-quality threshold inside `patent-source-topicality`.
- [ ] Runtime detector code does not read fixture-only columns (`source_cluster`).

## Acceptance criteria

This sub-issue lands when:

1. Four subroutines exist under `subroutines/analysis/` and are registered in `SKILL.md`.
2. Each emits `PatentFinding` objects matching the contract above (citation_keys literal union, evidence as explicit arrays, deterministic `finding_id`, kit-derived caveats).
3. Citation keys resolve through `kit/patent-reference/INDEX.md`.
4. Thresholds are documented per detector with `## Threshold derivation` sections that reference the canonical fixture cluster.
5. Detectors run on target and each competitor; `scope` and `competitor_slug` tagged correctly; competitor branded-share uses competitor `brand_tokens`.
6. Branded-share severity fixed at `info`; no percentage prescriptions in any detector output.
7. No silent algorithm fallbacks; no vendor-quality gates inside patent detectors.
8. Caveat text comes from kit entries, not detector-local prose. Caveat polarity matches kit hook labels.

## Done means

[12]'s renderer can iterate the findings list and render each finding's prose using the bound patent kit's citation_string and caveats. [13]'s source-citation validator can confirm every finding's `citation_keys` resolve and hard-fail the report when one does not. [10]'s diff can compare findings across runs by stable `finding_id`. [11]'s disavow tail builder can consume `patent-source-topicality` findings as augmenter alongside [15]'s and [16]'s primary signals.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: New sibling sub-issue [15] backlink-audit-link-grading adds an `analysis/ahrefs-spam-signals` detector that consumes Ahrefs vendor signals (SS, link_type, source_traffic, DR) as primary-source toxicity input. [08]'s detectors and [15]'s detector are complementary: patent-source-topicality reasons heuristically about anchor-vs-source topic; ahrefs-spam-signals reasons from Ahrefs' own assessment. The disavow builder in [11] consumes both. No change required to [08]'s subroutines themselves — [15] is sibling, not back-edit.
- 2026-04-29: New sibling sub-issue [16] backlink-audit-toxicity-tiering adds an `analysis/toxicity-tiering` classifier that produces a per-link 4-tier toxicity CSV grounded in the same patents that bind [08]'s detectors. The two sub-issues are complementary, not redundant: [08]'s detectors emit `PatentFinding` objects (one per detected pattern, with severity and evidence) for the renderer to surface as report findings; [16]'s classifier emits per-link `ToxicLinkRow` rows (one per inbound link, with tier and reason) for [11]'s disavow builder to consume as the primary disavow source. Both bind to `kit/patent-reference/INDEX.md`. The relationship is enumerated explicitly: `patent-source-topicality` (this sub-issue) supplies one per-pattern severity-tagged finding; `toxicity-tiering` ([16]) supplies a per-link tier assignment. The disavow builder ([11]) treats [16]'s tiers as primary and [08]'s topicality findings as augmenters requiring corroboration. No change required to [08]'s subroutines themselves — [16] is sibling, not back-edit.
- 2026-05-02: Synthesis pass merged Claude's and Codex's independent positions plus owned rebuttal addendums into a single planning brief. Convergence locked on row contract names (`AnchorSummaryRow` / `ClusteredAnchorSummaryRow` / `ReferringDomainRow` / `BacklinkRow`), evidence shape as explicit arrays, citation_keys literal union, link-first surge time series, competitor-owned tokens, kit-derived caveats, and `source_cluster` as fixture/test-oracle label only. Three forks resolved: source-topicality DR-gate dropped (separation of concerns vs [15]/[11]), context-fingerprint anchor-text-only fallback dropped (no silent algorithm fallback under same patent binding), source-topicality domain-name fallback dropped (no synthesized source text). Caveat polarity in original brief was reversed; corrected — surge and context-fingerprint hooks are `[grounded]` per kit, source-topicality and branded-share hooks are `[interpretive]`. `finding_id` retained with Codex's deterministic evidence-fingerprint definition (ordering-independent). Branded-share severity locked at `info` (both consultants agreed in rebuttal). Simpler-alternative posture (markdown-contracts-only, no shared TypeScript helper) scoped to runtime code, not contracts.
