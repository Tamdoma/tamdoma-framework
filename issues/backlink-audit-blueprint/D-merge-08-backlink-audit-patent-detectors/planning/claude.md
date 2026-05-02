# Position

The four patent detectors are where the seed's "no SEO-blog folklore" promise either becomes real or stays aspirational. Each detector binds to a specific patent kit entry, and its output is what the renderer cites when it claims the report is patent-grounded. If any detector fakes its citation binding — emits a finding without a working citation_key resolution — the entire patent-grounded posture collapses.

I take three positions:

1. **Findings emit citation_keys, never patent strings.** A detector that emits `"citation": "US 8,577,893"` is fragile: the kit might pin a different format. A detector that emits `"citation_keys": ["us-8577893"]` is durable: the renderer resolves through the kit at render time. This is the contract that makes the patent kit a real lookup, not just decoration.

2. **Severity is the renderer's signal, not the detector's prescription.** Detectors emit severity based on the magnitude of what they observed (surge ratio, off-topic count, fingerprint cluster size) — not based on "this should worry the reader." The renderer maps severity to report-section emphasis (executive summary inclusion, finding ordering). This split keeps detectors describable: "this surge cluster has 50 anchors in a 7-day window with all-sub-DR-30 sources" is a fact; "this should be top-of-report" is editorial.

3. **Detectors do not read other detectors' findings.** Each detector reads only `BacklinkPull` + classified anchors. Cross-detector synthesis (e.g. "the surge cluster overlaps with the off-topic cluster, suggesting paid-link campaign") is the renderer's job. Keeping detectors as pure functions over data means the diff in [10] can compare detector_id × pattern across runs without worrying about cascading effects.

The trap on this sub-issue is the threshold problem. "Surge of >2× per-day median over 14 days" sounds precise; in practice it's a calibration choice. The integrity move is calibrating against the canonical fixture and locking the calibration in `## Threshold derivation` sections so future maintainers know the threshold's provenance. Without that, "tuning thresholds" becomes folklore.

# Recommended Direction

**PatentFinding shape:**

```typescript
interface PatentFinding {
  finding_id: string;             // detector_id + scope + competitor_slug + sequence
  detector_id: "patent-surge-detection" | "patent-context-fingerprint"
              | "patent-source-topicality" | "patent-branded-share";
  citation_keys: string[];        // resolved through kit/patent-reference/INDEX.md
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;
  pattern_name: string;
  evidence: {
    anchor_rows?: AnchorRow[];
    domain_rows?: ReferringDomainRow[];
    metrics: Record<string, number | string>;
  };
  caveat?: string;                // pulled from kit when bound patent flags speculative mapping
}
```

**Per-detector contracts:**

`patent-surge-detection`:

```yaml
heuristic:
  window_days: 14
  median_lookback_days: 90
  surge_ratio_threshold: 2.0    # daily count > 2× median
  min_anchors_for_finding: 10   # don't emit on tiny fluctuations
calibrated_against: kit/fixtures/canonical-pull/raw/anchors.csv (surge cluster: 50 anchors in 2026-03-15..2026-03-22)
citation_keys: [us-8577893, us-8407231]
caveat: from kit entry us-8577893 (speculative-mapping label)
severity_map:
  surge_ratio < 3.0 → low
  surge_ratio in [3.0, 5.0) → medium
  surge_ratio in [5.0, 10.0) → high
  surge_ratio >= 10.0 → critical
```

`patent-context-fingerprint`:

```yaml
heuristic:
  surrounding_text_token_count: 5     # 5 tokens before + 5 after anchor (when available)
  rare_token_corpus_frequency_max: 1e-4
  shared_rare_token_threshold: 3      # 3 of 5 surrounding rare tokens shared
  min_cluster_size: 5
calibrated_against: kit/fixtures/canonical-pull/raw/anchors.csv (context-fingerprint cluster: 30 anchors)
citation_keys: [us-8577893]
caveat: from kit entry us-8577893
severity_map:
  cluster_size in [5, 10) → low
  cluster_size in [10, 25) → medium
  cluster_size >= 25 → high
note: if referring page snippet text is unavailable (Ahrefs export doesn't always include it), fall back to anchor-text-only fingerprinting and label the finding "fingerprint-from-anchor-text-only" in pattern_name
```

`patent-source-topicality`:

```yaml
heuristic:
  anchor_topic: from cluster_id (exact-match) or token analysis (other buckets)
  source_topic: from referring_domain.extra fields (title, description) when available;
                fallback: domain name token analysis
  match_score: cosine similarity of token sets, threshold 0.2
  flag_threshold: match_score < 0.2 AND DR_of_referring_domain < 30
calibrated_against: fixture off-topic cluster (anchors on cooking domain pointing to pest control page)
citation_keys: [us-7603345, us-10235423]
severity_map:
  flagged_count in [1, 5) → low
  flagged_count in [5, 20) → medium
  flagged_count >= 20 → high
note: this detector's output is consumed by [11]'s disavow tail builder
```

`patent-branded-share`:

```yaml
metrics:
  branded_count: count(bucket == "branded")
  naked_url_count: count(bucket == "naked-url")
  exact_match_count: count(bucket == "exact-match")
  total_legitimate: branded + naked_url + exact_match + generic   # spam excluded
  branded_share: branded_count / total_legitimate
  editorial_citation_gap: branded_count - (naked_url_count + exact_match_count)
calibrated_against: not threshold-based — this detector reports the ratio always
citation_keys: [us-6285999]
severity:
  always "info" — this detector is a metric report, not a pattern flag
note: the no-percentage-prescription rule means severity is fixed at info; the renderer decides whether to surface this in client report (not in client report by default — client report shows distribution chart, not ratio with prescription)
```

**Competitor dispatch:**

Each detector is a pure function `(BacklinkPull, ClassifiedAnchors) → PatentFinding[]`. Run once per `BacklinkPull` (target + each competitor). Findings tag `scope` and `competitor_slug`. The orchestrating phase code iterates competitors; the detector subroutine itself has no awareness of "I'm running on a competitor."

**Citation resolution flow:**

```
detector emits Finding with citation_keys: ["us-8577893"]
  ↓
renderer in [12] resolves "us-8577893" against kit/patent-reference/INDEX.md
  ↓
INDEX.md → kit/patent-reference/us-8577893.md
  ↓
renderer pulls citation_string and caveat from that file
  ↓
report prose includes the citation string verbatim
  ↓
validator in [13] confirms the finding's citation_keys all resolve
```

If a citation_key fails to resolve, [13]'s validator hard-fails the report, not the detector. Detectors are write-side; validators are read-side.

# Risks

- **Threshold calibration drift.** A maintainer tunes a threshold, the fixture still triggers the detector, but a different real-world pattern that should have triggered now slips through. Mitigation: thresholds are documented with `calibrated_against` reference; [13]'s test corpus includes both the canonical fixture pattern and adversarial variants.

- **Severity bloat in renderer.** If every finding emits `medium` because thresholds are conservative, the report's severity ordering becomes meaningless. Mitigation: severity_map per detector is explicit; calibration step exercises both the seeded pattern (above threshold) and a clean baseline (below threshold).

- **US 8,577,893 over-binding.** Both surge and context-fingerprint cite us-8577893; the patent kit's caveat must propagate to both detectors' findings without making them sound the same. Mitigation: `pattern_name` differs per detector ("temporal surge cluster" vs "rare-token context fingerprint"); the renderer differentiates.

- **Source topicality unreliability.** Topic comparison via cosine similarity over short token sets is noisy. The detector's `match_score < 0.2` rule will produce false positives on legitimate cross-vertical citations. Mitigation: pair the score threshold with `DR < 30` so the detector only flags low-quality off-topic sources. High-DR off-topic citations (a tech blog citing a pest control article) are left alone.

- **Branded share misuse.** Even with severity fixed at info, a maintainer might wire it into the client report's executive summary as a percentage. Mitigation: `patent-branded-share/SUBROUTINE.md` explicitly states "this metric must not appear in client report as a prescription." The renderer in [12] enforces this by structure (no percentage in client report's executive summary section).

- **Competitor finding noise.** Running every detector on every competitor produces a lot of findings — most of which the report won't show. Mitigation: findings stream is the audit trail; the renderer filters to surface-worthy findings via severity threshold.

- **Detector cross-talk via shared state.** If detectors mutate shared mutable state (a shared list of "flagged anchors"), running them in different orders produces different findings. Mitigation: detectors are pure functions; each takes its own copy of inputs and returns findings without mutating the inputs.

# Simpler Alternative

One mega-detector that runs all four passes. Rejected because:

- Each binds to different patents and the validator needs to confirm citation_keys per finding, not per detector.
- Severity is per-pattern, not per-detector; collapsing into one detector means severity logic spreads across `if pattern_name == ...` branches.
- Adding a fifth detector later (e.g. when a new patent is added to the kit) means modifying the mega-detector rather than adding a sibling subroutine.

A second simpler alternative: detectors emit prose findings directly. Rejected because the renderer for client vs team report needs to pick the same finding's prose differently; emitting structured findings with metrics is the only way the same finding can read differently in the two reports without re-running the detector.

# Checklist

**Surge detector**
- [ ] `subroutines/analysis/patent-surge-detection/SUBROUTINE.md` — sliding-window contract, threshold derivation against fixture surge cluster.
- [ ] Citation keys: `us-8577893`, `us-8407231`. Caveat from kit entry.
- [ ] Severity map documented.
- [ ] Fires on fixture's 50-anchor surge cluster; does not fire on clean baseline.

**Context fingerprint detector**
- [ ] `subroutines/analysis/patent-context-fingerprint/SUBROUTINE.md` — rare-token cluster contract.
- [ ] Citation key: `us-8577893`. Caveat propagated.
- [ ] Fallback to anchor-text-only when surrounding text unavailable; pattern_name reflects fallback.
- [ ] Fires on fixture's 30-anchor fingerprint cluster.

**Source topicality detector**
- [ ] `subroutines/analysis/patent-source-topicality/SUBROUTINE.md` — anchor-vs-source topic match.
- [ ] Citation keys: `us-7603345`, `us-10235423`.
- [ ] DR < 30 + match_score < 0.2 combined gate.
- [ ] Output consumable by [11]'s disavow tail builder.
- [ ] Fires on fixture's 15-anchor off-topic cluster.

**Branded share detector**
- [ ] `subroutines/analysis/patent-branded-share/SUBROUTINE.md` — ratio + gap, severity always info.
- [ ] Citation key: `us-6285999`.
- [ ] No percentage prescriptions in output.
- [ ] Spam excluded from total_legitimate.

**Registration**
- [ ] Run `meta-update-skill-subroutines` for all four.

**Verification**
- [ ] Each detector fires on the corresponding seeded fixture cluster.
- [ ] None fire on clean editorial baseline.
- [ ] All citation_keys resolve through `kit/patent-reference/INDEX.md`.
- [ ] Caveat strings present where kit entries flag speculative mapping.
- [ ] Run on competitors: scope tagged correctly, competitor_slug populated.
- [ ] Detectors are pure: same input → same findings. No shared mutable state.
- [ ] Branded share output contains no prescriptive language.

**Sign-off prerequisites**
- [ ] Both consultants agree the PatentFinding shape, threshold derivation rule, severity vocabulary, citation_key resolution flow, and competitor dispatch.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position is sharper than mine on contract fidelity and exposes one outright factual error in my own draft. I concede those, refine my contract accordingly, and push back on three places where I still think my framing is correct.

**1. Concede: row contract names. My position used `AnchorRow` and a loose `AnchorRow[] | ReferringDomainRow[]` union as evidence shape. Codex is right that the framework already publishes `AnchorSummaryRow`, `ReferringDomainRow`, and `BacklinkRow` in `.claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md`. There is no `AnchorRow`. Adopt Codex's contract names.** The evidence shape in synthesis should be:

```typescript
evidence: {
  anchor_rows: AnchorSummaryRow[];        // or ClusteredAnchorSummaryRow[] post-classification
  referring_domain_rows: ReferringDomainRow[];
  backlink_rows: BacklinkRow[];
  metrics: Record<string, number | string>;
}
```

Discriminated empty arrays per detector beat a broad row-type union — the renderer and the [13] validator can inspect each array slot without runtime type narrowing. Codex's framing wins on evidence.

**2. Concede outright — and this is a real error in my draft: caveat polarity is reversed in the planning brief and my position parroted it. The kit shows `us-8407231` and `us-8577893` hooks are `[grounded]`, while `us-7603345`, `us-10235423`, and `us-6285999` are `[interpretive]`.** My checklist line "Caveat string sourced from US 8,577,893 kit entry (speculative mapping)" is wrong on its face — that entry's hooks are grounded. The detectors that need caveat strings propagated from interpretive kit entries are `patent-source-topicality` (both bound patents are interpretive) and `patent-branded-share` (its bound patent is interpretive). Surge and context fingerprint do not need a speculative-mapping caveat sourced from the kit because their hooks are grounded; if there is a caveat to surface, it must be the kit entry's `## Caveats` text (e.g. "this patent does not say that repeated surrounding text is always spam"), not a speculative-mapping label that does not exist for those hooks. The synthesized brief and `kit/patent-reference/INDEX.md` audit must fix both polarities together.

**3. Concede: context fingerprint must operate on per-link snippets, not on aggregate anchor text.** My contract said "5-token surrounding text from referring URL (or referring page snippet if available)" but kept the evidence union loose. Codex is right that the rare-token rule has to read `BacklinkRow.snippet_left + anchor + BacklinkRow.snippet_right` directly, and that the evidence rows must be `BacklinkRow[]` so the renderer and validator can show row-by-row proof. Aggregate anchor rows lose the snippet entirely. Locking this at planning prevents the implementation from regressing to anchor-text-only fingerprinting silently. The "anchor-text-only fallback" caveat I had stays, but it must be expressed as a degraded mode flagged in `pattern_name`, not as a primary path.

**4. Concede: surge primary time series should be link `first_seen_link` first.** I said "sliding window over `first_seen` dates" without disambiguating which row's `first_seen`. Codex is right that `BacklinkRow.first_seen_link` is the finest-grained signal and `ReferringDomainRow.first_seen` is the next available; aggregate anchor `first_seen` is the weakest. Detector should prefer link-level when `BacklinkPull.links` is non-empty and aggregate to domain or anchor when not. Aggregate rows still appear in `evidence.anchor_rows` and `evidence.referring_domain_rows` as supporting context, but the primary time series is link-level.

**5. Concede: competitor dispatch must use competitor-owned tokens.** My "pure function over BacklinkPull" framing implies this but does not say it. Codex is right to make it explicit: each competitor pull carries its own `manifest.target_site_tokens` populated per the csv-normalise field-by-field rule (competitor-owned `domain_tokens` and `brand_tokens`, inherited comparison fields). `patent-branded-share` and `patent-source-topicality` must read those, not the audit target's. The synthesized brief should record this as a hard contract because regression here produces silent semantic bugs — the detector still runs, the finding still emits, but the branded-share count is computed against the wrong brand vocabulary.

**6. Concede: `source_cluster` is a fixture/test-oracle label, not a runtime input.** Good catch. The `## Threshold derivation` section in each subroutine must reference `source_cluster` only as the calibration cluster identifier in the canonical fixture; runtime detectors must derive their inputs from the BacklinkPull contract fields and never branch on `source_cluster`. The `[13]` test corpus uses `source_cluster` to assert which cluster fired the detector; production CSVs do not carry that column.

**7. Concede: citation_keys should be a literal string union, not free `string[]`.** Codex's `Array<"us-6285999" | "us-7603345" | "us-8407231" | "us-8577893" | "us-10235423">` is strictly better than my `string[]` because it makes a typo unrepresentable at the type boundary, and any future kit addition forces a deliberate union extension. Adopt.

**Push back 1: branded-share severity stays flat at `info`. Codex says "info or signal-strength based without implying 'target this ratio.'" I think signal-strength branded-share severity reintroduces the prescription problem through the back door.** A `medium` or `high` branded-share finding reads as "this is a problem to fix" no matter how the subroutine docs frame severity. Branded share is structurally different from the other three detectors: surge, context fingerprint, and source topicality detect *patterns* (clusters of suspicious anchors); branded share computes a *distribution metric* over the whole portfolio. There is no pattern-vs-no-pattern boundary to scale severity against. The integrity move is to fix severity at `info` and let the renderer surface the metric (ratio + editorial citation gap) as a chart, never as a severity-tagged finding card. If a future maintainer wants severity, the right move is to add a separate detector that flags a specific branded-share-related pattern — not to upgrade this one.

**Push back 2: keep `finding_id`.** Codex's contract dropped my `finding_id` field. The diff in `[10]` needs a stable per-finding key to compare findings across runs; `detector_id + scope + competitor_slug + pattern_name` is not unique because one detector can emit multiple findings of the same pattern (multiple surge clusters in different windows, multiple off-topic clusters with different DR profiles). Without `finding_id`, the diff has to synthesize one ad-hoc, and two runs will not agree on the synthesized key. The cost of a `finding_id` field is one string per finding; the benefit is a clean primary key for `[10]`. Keep it.

**Push back 3: defer the documentation-first simpler alternative as a separate decision rather than as the planning posture.** Codex's "simpler alternative" — subroutine markdown only, defer TypeScript helper extraction until implementation issues prove a need — is actually a sound posture for the I-draft phase, and I think we should record that explicitly in the synthesized planning brief. But I would not collapse the planning deliverables into "just the markdown contracts." The threshold derivation discipline, severity vocabulary, finding shape, and competitor dispatch rules all still need to be locked in `planning/plan.md` so the four implementation passes do not each invent their own. The simpler-alternative posture applies to the executable-code layer; the contract layer stays at the level Codex's own contracts are pitched at. I think this is what Codex intended — the simpler alternative is about runtime helper code, not about contract precision — but the synthesized brief should make that boundary explicit so I-draft does not under-spec.

**One thing Codex did not address that I want preserved in synthesis:** the `## Threshold derivation` section per subroutine documenting which fixture cluster calibrates each threshold, plus the `[13]` test-corpus requirement that the calibration is exercised on both seeded pattern and clean baseline. Codex's checklist mentions the seeded fixture cluster passes but does not call out the documented derivation step. Without it, "tuning thresholds" becomes folklore — exactly the failure mode this whole sub-issue is supposed to prevent.

**Net position after rebuttal:** my contract converges on Codex's where Codex is right (row names, evidence array discrimination, caveat polarity, per-link snippets, link-first surge, competitor tokens, fixture-label discipline, citation-key literal union). My contract holds against Codex's on three points (branded-share severity stays at `info`, `finding_id` stays in the shape, simpler-alternative posture applies to runtime code only). The synthesized brief should adopt Codex's contract refinements wholesale, my three holds, and the threshold-derivation discipline neither of us wants to lose.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-05-02: Rebuttal addendum written against Codex's independent position. Conceded seven contract-fidelity points (row names, evidence array shape, caveat polarity, per-link snippet operation, link-first surge time series, competitor token usage, source_cluster as fixture-only, citation_keys literal union) and held three (branded-share severity flat at info, finding_id retained, simpler-alternative posture scoped to runtime code only). Did not read Codex's rebuttal addendum.
