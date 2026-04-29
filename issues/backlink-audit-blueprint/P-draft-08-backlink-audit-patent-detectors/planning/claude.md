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

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
