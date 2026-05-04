# Planning Plan — 15 backlink-audit-link-grading

## User Intent Snapshot

**Requested change.** Add a per-link toxicity-grading layer that consumes documented Ahrefs API v3 link signals through a normalized framework shape. The grader emits structured `LinkGradeFinding[]` the renderer surfaces as per-link evidence; [11] consumes only `LinkGradeFinding[]` where `scope == "target" AND grade == "critical"` as AUGMENTER A alongside [16]'s primary toxic-tier rows and [08]'s patent-source-topicality findings.

**Outcome sought.** Every link in `BacklinkPull.links` is graded against rules built from Ahrefs' real, documented API fields — `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `link_type`, `rel_attributes`, `is_redirect` — plus Google's link-attribute guidance. The grading produces per-link findings with `link_id`, grade, scope, rule hits, citation chains, and a structured `ahrefs_signals` snapshot, plus an aggregate summary by grade tier and link attributes. The renderer in [12] surfaces per-link evidence in the team report and a count-only reference frame in the client report.

**Why this matters now.** The original seed's toxicity detection is heuristic-based and the audit lacks a citeable vendor-signal evidence stream. Earlier drafts of this plan reached for a `vendor_quality_metric` / "Spam Score" abstraction; the live Ahrefs API does not publish a 0-100 spam score, and `subroutines/data/ahrefs-backlinks-pull.md` already selects `is_spam, domain_rating_source, url_rating_source, traffic, link_type, is_nofollow, is_ugc, is_sponsored, is_redirect`. Building [15] on the real fields keeps the seed's primary-source contract intact and prevents folklore from re-entering through fictional metrics.

**Constraints and exclusions.**
- Safe-default disavow policy. Over-disavow is worse than under-disavow. A wrongly-disavowed legitimate inbound link costs the user real authority Google was already crediting; a not-quite-spammy link left in is a low-cost outcome Google's own algorithms mostly handle. Therefore [11] never writes a disavow line on a single detector's verdict. Every disavow line is backed by at least two independent detectors out of `{[16] Tier 1+ (patent-grounded anchor), [15] target-scope critical (Ahrefs vendor signals), [08] target-scope topicality (patent-grounded source mismatch)}`. See `## Safe-default disavow policy` for the full statement.
- Ahrefs-owned link-quality signals are vendor sources. Grading rules cite Ahrefs API v3 documentation directly through `kit/ahrefs-signal-reference/`.
- Grades are tiered (clean / low / medium / high / critical / ungraded), not percentage-prescribed.
- The grader must NOT over-flag legitimate sponsored or UGC links. Properly attributed sponsored/UGC content where `is_spam !== true` does not reach `critical` from link type or rel attribute alone.
- The grader's output is structured; the renderer formats it.
- This sub-issue depends on [05]'s extended `BacklinkPull` shape and on [05]'s subroutine no longer writing a `spam_score_raw` column the API never selects.
- If a required Ahrefs API field is absent on a row, the grader emits `ungraded` rather than guessing.
- `spam_score_raw` is a CSV-only enrichment field. It is NOT read by any grading rule, NOT used in any `link-grades.json` derivation, and surfaces in [12]'s team report only under an explicit "User-supplied CSV enrichment (not Ahrefs API)" label.

**Decision trigger.** Both consultants agree the grading rules, the kit renamed around documented signals, the per-link finding shape, the aggregate summary shape, and the integration points with [05], [11], and [12]. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/ahrefs-spam-signals` — per-link grader. Reads `BacklinkPull.links`, applies grading rules, emits `LinkGradeFinding[]` + `LinkGradeSummary`.
- `kit/ahrefs-signal-reference/` — citeable reference kit for documented Ahrefs API v3 signals plus the anti-folklore note.
- Updates to `subroutines/data/ahrefs-backlinks-pull.md` and `subroutines/data/csv-normalise.md` so `spam_score_raw` is no longer written by the API path and is documented as CSV-only enrichment.
- Updates to [11]'s `kit/disavow-rules/` to consume `LinkGradeFinding[]` filtered to `scope == "target" AND grade == "critical"` as AUGMENTER A.
- Updates to [12]'s renderer subroutines to add per-link evidence sections and the labelled CSV-enrichment surface.
- Updates to [14]'s phase wiring to include `analysis/ahrefs-spam-signals` and to promote `link-grades.json`.
- Updates to [13]'s test corpus to include grade-* fixtures plus a no-invented-rendered-spam-score validator.

Out of scope:

- The Ahrefs Backlinks data pull itself ([05] handles that, with the `spam_score_raw` column-write bug fixed as a same-milestone back-edit).
- Patent-grounded detectors ([08]).
- The 4-tier patent-grounded toxic classifier ([16]).
- Disavow file writing ([11] consumes [15]'s output but produces the file itself).

## Non-goals

- Do not invent missing vendor-field values. Emit `ungraded`; the link does not enter [11]'s candidate list on that basis alone.
- Do not introduce a 0-100 numeric "Ahrefs Spam Score" anywhere in the grader, the kit, the finding shape, the summary shape, or the rendered reports. Ahrefs does not publish such a score; [15] never invents one.
- Do not let `spam_score_raw` drive any grading rule, scoring decision, or `link-grades.json` derivation. CSV-only enrichment surfaces in [12]'s team report under an explicit label and stops there.
- Do not produce percentage prescriptions in the client report. Counts and grade tiers are facts; "industry typical of X%" is folklore.
- Do not let [15] veto [16]'s primary patent-grounded toxic classification. Sponsored/UGC handling lives as a graded outcome at [15] plus a [11]-side de-escalation rule, not as a hard `[15]→[16]` override.
- Do not emit a disavow line for any link/domain backed by only a single detector. [15] target-scope critical alone never disavows. [08] target-scope topicality alone never disavows. [16] Tier 1 alone never disavows. Single-detector findings stay in [11]'s candidate pool for analyst review and surface in [12]'s team report; they do not flow into the disavow output file.

## Deliverables

**Per-link finding shape:**

```typescript
interface AhrefsLinkSignals {
  is_spam: boolean | null;
  domain_rating_source: number;
  url_rating_source: number;
  traffic: number | null;
  traffic_domain: number | null;
  link_type: string;
  rel_attributes: {
    nofollow: boolean;
    ugc: boolean;
    sponsored: boolean;
  };
  is_redirect: boolean;
}

interface LinkGradeFinding {
  detector_id: "ahrefs-spam-signals";
  link_id: string;                        // from BacklinkPull.links[].link_id
  grade: "clean" | "low" | "medium" | "high" | "critical" | "ungraded";
  scope: "target" | "competitor";
  competitor_slug?: string;
  rule_hits: {
    rule_id: string;
    citation_chain: string[];             // keys from kit/ahrefs-signal-reference/INDEX.md
    matched_signals: Partial<AhrefsLinkSignals>;
  }[];
  link_summary: {
    source_url: string;
    target_url: string;
    anchor_text: string;
    ahrefs_signals: AhrefsLinkSignals;
  };
  recommendation_seed: "preserve" | "monitor" | "consider-disavow" | "disavow-candidate";
}
```

`spam_score_raw` does NOT appear in `LinkGradeFinding`. If [12]'s team report wants to surface a CSV-uploaded value, it reads it directly from `BacklinkPull.links[].spam_score_raw` (the optional CSV-enrichment field exposed by `csv-normalise`) and labels it "User-supplied CSV enrichment (not Ahrefs API)".

**Aggregate summary shape:**

```typescript
interface LinkGradeSummary {
  scope: "target" | "competitor";
  competitor_slug?: string;
  total_links: number;
  by_grade: { clean: number; low: number; medium: number; high: number; critical: number; ungraded: number };
  by_link_type: { dofollow: number; nofollow: number; ugc: number; sponsored: number; redirect: number };
  is_spam_distribution: { true_count: number; false_count: number; null_count: number };
  url_rating_buckets: { bucket_0_10: number; bucket_10_30: number; bucket_30_50: number; bucket_50_70: number; bucket_70_100: number; null_count: number };
  domain_rating_buckets: { bucket_0_10: number; bucket_10_30: number; bucket_30_50: number; bucket_50_70: number; bucket_70_100: number; null_count: number };
  surface_observations: string[];         // pre-rendered phrases the renderer can pick from
}
```

**Grading rules** — all rules read documented Ahrefs API v3 fields. Evaluation is top-to-bottom, first-match-wins. Rule order is part of the contract.

```yaml
rules:
  # CRITICAL — corroboration required.
  # is_spam === true alone is NOT enough. A second weak-source signal must also fire.
  - rule_id: critical-is-spam-corroborated
    when:
      is_spam: { eq: true }
      any_of:
        - url_rating_source: { lt: 10 }
        - domain_rating_source: { lt: 10 }
        - traffic: { eq: 0 }
    grade: critical
    citation_chain: [ahrefs-is-spam-field, ahrefs-url-rating, ahrefs-domain-rating, ahrefs-traffic]

  # HIGH — single primary spam signal without weak-source corroboration,
  # OR multiple weak-source signals coinciding on a live followed/redirect link.
  - rule_id: high-is-spam-uncorroborated
    when:
      is_spam: { eq: true }
    grade: high
    citation_chain: [ahrefs-is-spam-field]

  - rule_id: high-multi-weak-source-followed
    when:
      is_spam: { ne: true }
      rel_attributes.nofollow: false
      url_rating_source: { lt: 10 }
      domain_rating_source: { lt: 20 }
      traffic: { lt: 50 }
    grade: high
    citation_chain: [ahrefs-url-rating, ahrefs-domain-rating, ahrefs-traffic, ahrefs-link-attributes]

  # MEDIUM — one weak-source signal on a followed link, or low authority + no traffic
  # without spam-domain confirmation.
  - rule_id: medium-weak-source-followed
    when:
      is_spam: { ne: true }
      rel_attributes.nofollow: false
      any_of:
        - url_rating_source: { lt: 15 }
        - domain_rating_source: { lt: 20 }
        - traffic: { eq: 0 }
    grade: medium
    citation_chain: [ahrefs-url-rating, ahrefs-domain-rating, ahrefs-traffic]

  # LOW — properly attributed sponsored/UGC where is_spam is not true, or low-risk
  # vendor observations. Sponsored/UGC do NOT reach critical from link type alone.
  - rule_id: low-sponsored-or-ugc-not-spam
    when:
      is_spam: { ne: true }
      any_of:
        - rel_attributes.sponsored: true
        - rel_attributes.ugc: true
    grade: low
    citation_chain: [ahrefs-link-attributes, google-link-attributes]

  - rule_id: low-modest-authority
    when:
      is_spam: { ne: true }
      domain_rating_source: { gte: 15, lt: 30 }
      url_rating_source: { gte: 5 }
    grade: low
    citation_chain: [ahrefs-domain-rating, ahrefs-url-rating]

  # CLEAN — live followed/editorial-looking, non-spam, with authority and traffic support.
  - rule_id: clean-editorial-supported
    when:
      is_spam: { ne: true }
      rel_attributes.nofollow: false
      rel_attributes.sponsored: false
      rel_attributes.ugc: false
      domain_rating_source: { gte: 30 }
      traffic: { gte: 100 }
    grade: clean
    citation_chain: [ahrefs-is-spam-field, ahrefs-domain-rating, ahrefs-traffic]

  # UNGRADED — required Ahrefs fields absent or unparseable after csv-normalise.
  - rule_id: ungraded-missing-required-fields
    when:
      any_of:
        - is_spam: { eq: null }
        - domain_rating_source: { eq: null }
        - url_rating_source: { eq: null }
    grade: ungraded
    citation_chain: [ahrefs-no-spam-score-note]

# Default fallback (no rule fires): low.
default: low

evaluation_order: top-to-bottom, first-match-wins.
```

**Recommendation seeds:**

```
clean → preserve
low → preserve
medium → monitor
high → consider-disavow
critical → disavow-candidate
ungraded → monitor
```

[11] consumption rules (governed by the `## Safe-default disavow policy`):

- All findings enter [11]'s candidate pool with their detector identity preserved. Pool entry never implies disavow.
- `scope == "competitor"` findings from [15], regardless of grade, NEVER enter [11]'s candidate pool. They flow only into `link-grades.json` and [12]'s competitor benchmark surface.
- `scope == "target" AND grade in [medium, ungraded]` from [15] does not enter the candidate pool on this signal alone.
- `scope == "target" AND grade in [high, critical]` from [15] enters the candidate pool. `critical` and `high` are equally weighted from [11]'s disavow-emission perspective; their distinction lives in [12]'s reports and the `recommendation_seed` field, not in [11]'s output gate.
- [11] emits a disavow line only when at least two of `{[16] Tier 1+, [15] target-scope critical, [15] target-scope high, [08] target-scope topicality}` agree on the same link/domain. Single-detector evidence is held in the candidate pool for analyst review and surfaced in [12]'s team report under "Single-detector candidates (analyst review)"; it does NOT flow into the disavow output file.
- Note: [15]'s `critical` and `high` are NOT counted as two independent signals against each other — they're the same detector with two different grades. The two signals must come from two distinct detectors out of `{[16], [15], [08]}`.
- Sponsored/UGC de-escalation: when a target-scope link has `rel_attributes.sponsored == true` or `rel_attributes.ugc == true` and `is_spam !== true`, [11] requires stricter-than-default corroboration. The default 2-signal rule is not enough on its own — at least one of the two signals must be `[16] Tier 2/3` (concatenated brand-spam fingerprint or direct spam pattern) OR an `[08]` topicality finding. `[16] Tier 1` (exact-match anchor) plus `[15] critical` is NOT sufficient to disavow a properly-attributed sponsored/UGC link, because both signals are within their known false-positive bands for that link type.

**Reference kit** (`kit/ahrefs-signal-reference/`):

- `INDEX.md` — citation_keys mapped to file paths.
- `ahrefs-is-spam-field.md` — what the documented `is_spam` boolean signal represents per Ahrefs v3 API documentation, methodology summary, false-positive caveats, version-pinned source.
- `ahrefs-link-attributes.md` — Ahrefs' link attribute booleans (`is_nofollow`, `is_ugc`, `is_sponsored`, `is_redirect`) and the `link_type` enum.
- `ahrefs-domain-rating.md` — Domain Rating definition, scale, interpretation.
- `ahrefs-url-rating.md` — URL Rating per-page authority signal.
- `ahrefs-traffic.md` — Page traffic and (when used) domain traffic estimation methodology.
- `ahrefs-no-spam-score-note.md` — explicit anti-folklore note: Ahrefs does not publish a 0-100 spam score; any `Spam Score` / `SS` column is CSV-only enrichment, never an API-owned signal; the grader does not consume it.
- `google-link-attributes.md` — Google Search Central documentation on `rel="sponsored"` / `rel="ugc"`.

Each entry uses the patent-kit schema (frontmatter with `citation_key`, body with `## Mechanism summary`, `## Detection-pattern hooks`, `## Caveats`, `## Citation string`, `## Source`).

**Integration with [05] data subroutines** (cross-reference back-edit, same-milestone with [15]):

- `subroutines/data/ahrefs-backlinks-pull.md` removes `spam_score_raw` from the canonical CSV header set written by the API path. The API `select=` already does not request a spam-score field; the column is dropped from the file write contract. CSV uploads (where the user has their own enrichment column) continue to surface `spam_score_raw` through `csv-normalise`.
- `subroutines/data/csv-normalise.md` already exposes `is_spam: boolean | null` as the first-class typed field and `spam_score_raw?: string` as optional CSV-only enrichment with aliases `Spam Score`, `SS`, `Spam Score (0-100)`. Add a `## Caveats` note clarifying that `spam_score_raw` is non-Ahrefs-API enrichment that no analysis subroutine consumes — only [12]'s renderer surfaces it under a "User-supplied CSV enrichment (not Ahrefs API)" label.

**Integration with [11]** (cross-reference back-edit):

```markdown
## Rule: link-grade-augmenter (governed by safe-default disavow policy)
- Description: Contribute LinkGradeFindings to [11]'s candidate pool; never solely
  authorize a disavow line.
- Pool entry: scope == "target" AND grade in {high, critical}.
- Disavow gate (applies to ALL detectors, not just [15]): emit a disavow line only
  when at least two of {[16] Tier 1+, [15] target-scope critical, [15] target-scope high,
  [08] target-scope topicality} agree on the same link/domain. Two grades from [15]
  do not count as two signals — the two signals must come from two distinct detectors.
- Provenance: every disavow line records the detector identities and citation chains
  of all corroborating signals.
- Sponsored/UGC de-escalation: for target-scope links with rel_attributes.sponsored
  or rel_attributes.ugc and is_spam !== true, at least one of the two corroborating
  signals must be [16] Tier 2/3 OR [08] topicality. [16] Tier 1 + [15] critical is
  insufficient to disavow properly-attributed sponsored/UGC.
- Competitor scope: [15] competitor-scope findings NEVER enter this candidate pool.
- Single-detector candidates: held in pool for analyst review and surfaced in [12]'s
  team report under "Single-detector candidates"; never written to disavow.txt.
```

[11] reads [16]'s `raw/toxic-links.csv` as one detector input, target-scope `LinkGradeFinding[]` (high+critical) from [15] as a second detector input, and target-scope `patent-source-topicality` findings from [08] as a third detector input. There is no "PRIMARY" detector in the disavow-emission sense; every disavow line requires multi-detector consensus per the safe-default policy.

**Integration with [12]** (cross-reference back-edit):

Team report adds a "Per-link toxicity audit (Ahrefs vendor signals)" section:

- Distribution table: count and percent by grade tier.
- `is_spam` distribution: true / false / null counts.
- URL Rating bucket histogram and Domain Rating bucket histogram.
- Per-grade evidence: for high and critical grades, list each link with link_id, source, anchor, the full `ahrefs_signals` snapshot, rule hits.
- Sponsored / UGC subset: explicit sub-table for analyst spot-check that legitimate sponsored content was not over-flagged.
- Single-detector candidates: explicit sub-table listing target-scope links flagged by [15] high/critical that did NOT receive a second detector signal from [16] or [08]. These links did NOT enter the disavow output (per safe-default policy) but the analyst can review them and override per-run if desired. The sub-table records each link's full `ahrefs_signals` snapshot, the [15] grade and rule hits, and an explicit note "No corroborating [16] or [08] signal — disavow withheld."
- Optional CSV-enrichment surface: when a row has `spam_score_raw` from CSV upload, render it in a sub-table under the heading "User-supplied CSV enrichment (not Ahrefs API)" with the literal value and the explicit note that no grading rule consumed it. Never describe this as Ahrefs Spam Score.

The [15] section coexists with [16]'s 4-tier classification section under explicit labels. The two vocabularies (`clean/low/medium/high/critical/ungraded` from [15]; `Tier 0/1/2/3` from [16]) are intentionally distinct so the analyst sees corroboration vs divergence at a glance.

Client report adds a brief "Link quality reference frame" section:

- "We graded N inbound links against documented Ahrefs vendor signals. K links graded at the critical tier; M at the high tier."
- No percentage prescriptions, no "industry typical" prose, no `Spam Score` / `SS` mention.
- Cite `ahrefs-is-spam-field` inline.

**Integration with [13]** (cross-reference back-edit):

Test corpus gains:

- `kit/test-corpus/grade-clean/` — backlinks profile that should grade entirely clean.
- `kit/test-corpus/grade-critical-corroborated/` — backlinks profile with `is_spam == true` rows that ALSO carry low UR / low DR / zero traffic. Critical rule must fire.
- `kit/test-corpus/grade-is-spam-uncorroborated/` — backlinks profile with `is_spam == true` rows that do NOT have the weak-source corroboration. Grader must produce `high`, NOT `critical`.
- `kit/test-corpus/grade-sponsored-not-overflagged/` — sponsored/UGC heavy profile where `is_spam !== true`. Grader must NOT produce `critical` from link type alone. Bonus assertion: when [16] also classifies the anchor as Tier 1, [11]'s disavow output requires the additional [16] Tier 2/3 or [08] corroboration before the link enters the disavow file.
- `kit/test-corpus/grade-ungraded/` — profile where required Ahrefs fields are null on most rows. Grader produces `ungraded`, never invented values.
- `kit/test-corpus/disavow-requires-two-signals/` — profile where some rows are flagged by [15] critical alone (no [16] or [08] corroboration) and some rows are flagged by two detectors. Validator must confirm only the multi-detector rows appear in `disavow.txt`; the single-detector rows appear in [12]'s "Single-detector candidates" sub-table only.
- Validator: rendered reports MUST NOT contain a "Spam Score" or `SS` claim unless backed by an explicit `spam_score_raw` value AND the explicit "User-supplied CSV enrichment (not Ahrefs API)" label.
- Validator: target-scope high+critical findings appear in [11]'s candidate pool; competitor-scope findings NEVER do.
- Validator: every line in `disavow.txt` has provenance recording at least two distinct detectors out of `{[16], [15], [08]}` agreeing on it. A `disavow.txt` line backed by only one detector is a test failure.
- Validator: properly attributed sponsored/UGC link with `is_spam !== true` does NOT enter `disavow.txt` unless one of the two corroborating signals is `[16] Tier 2/3` OR `[08]` topicality. `[16] Tier 1` + `[15] critical` for a sponsored/UGC link is held in single-detector-candidates, not disavowed.

**Integration with [14]** (cross-reference back-edit):

Phase wiring in `backlink-portfolio-audit.md` adds `analysis/ahrefs-spam-signals` between `analysis/patent-source-topicality` and `analysis/disavow-tail-build` for both target and competitor dispatch. The promotion list adds `link-grades.json` as the eighth canonical artifact.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `issues/backlink-audit-blueprint/.../planning/plan.md` for [05] (the extended `BacklinkPull` shape).
- `subroutines/data/ahrefs-backlinks-pull.md` and `subroutines/data/csv-normalise.md` (live repo evidence on the actual API field selection and the CSV enrichment alias map).
- Ahrefs official API v3 documentation for `site-explorer/all-backlinks` and Ahrefs help articles confirming there is no published 0-100 spam score.
- Ahrefs link-attribute, DR, UR, and traffic documentation.
- Google Search Central `rel="sponsored"` / `rel="ugc"` guidance.
- `kit/patent-reference/us-7603345.md` ([02]) for the patent-grounded toxicity context.

## Findings

- The original draft's `vendor_quality_metric` abstraction did not survive contact with the live Ahrefs API. Repo-grounded evidence (`ahrefs-backlinks-pull.md` line 64 API `select=` and the `BacklinkRow` shape in `csv-normalise.md`) confirms `is_spam` is the documented spam-domain signal and `spam_score_raw` is a non-API CSV enrichment.
- `is_spam` alone is a single classifier output and carries non-zero false-positive rate. Routing single-signal `is_spam` to `critical` would generate disavow-candidate pressure on legitimate domains Ahrefs has flagged on incomplete signal. Corroboration with one weak-source signal (UR < 10, DR < 10, or traffic == 0) is the cumulative-signals discipline that keeps `critical` defensible.
- A hard `[15]→[16]` veto on sponsored/UGC links would let a vendor's rel-attribute signal override [16]'s patent-grounded primary classification. That is architecturally wrong. The same anti-overflag goal is achieved by [15] grading sponsored/UGC properly attributed as `low` plus a [11]-side de-escalation rule that requires stronger corroboration before disavowing them.
- `ahrefs-backlinks-pull.md` line 65 writes `spam_score_raw` as a canonical CSV header even though line 64's API `select=` does not request a spam-score field. That is a live bug producing always-empty columns on the API path and only-populated columns on CSV upload. The fix is a same-milestone back-edit to [05]'s subroutine.
- URL Rating (`url_rating_source`) is already returned by the API selection and was missing from the original rule set. Adding it catches multi-domain spam farms where DR is propped up by other links but the page itself shows zero authority.

## Safe-default disavow policy

Over-disavow is materially worse than under-disavow. A wrongly-disavowed legitimate inbound link costs the user real authority Google was already crediting and can suppress real ranking the user earned. A not-quite-spammy link left in is a low-cost outcome — Google's own algorithms already discount or ignore most low-quality inbound links algorithmically, and the user's authority remains intact. The asymmetry is large and stable across cases.

The policy this implies, applied uniformly across [11]'s disavow-emission step:

1. No single detector authorizes a disavow line. Every line in `disavow.txt` is backed by at least two independent detectors out of `{[16] Tier 1+, [15] target-scope critical/high, [08] target-scope topicality}`. Two grades from the same detector ([15] critical AND [15] high on the same link, or two [16] tiers) do not count as two signals.
2. Single-detector findings stay in [11]'s candidate pool with detector identity preserved. They surface in [12]'s team report under "Single-detector candidates" so the analyst can review and override per-run, but they do not flow into the disavow output file.
3. Sponsored/UGC properly attributed (`is_spam !== true` AND (`rel_attributes.sponsored` OR `rel_attributes.ugc`)) require strictly higher corroboration: the default 2-signal rule is necessary but not sufficient — at least one of the two signals must be `[16] Tier 2/3` (concatenated brand-spam fingerprint or direct spam pattern) OR an `[08]` topicality finding. `[16] Tier 1` (exact-match anchor) plus `[15] critical` is within both detectors' known false-positive bands for these link types and is insufficient on its own.
4. The candidate-pool / disavow-emission separation is structural. [11]'s candidate pool is internal bookkeeping; the analyst-visible distinction is "in disavow.txt" vs "in single-detector-candidates sub-table." Both are visible; only the former is a Google-facing action.
5. This policy applies to all three contributing detectors symmetrically. [16]'s `toxic-links.csv` is one detector input, not an automatic-disavow source. [15] target-scope critical is one detector input, not an automatic-disavow source. [08] target-scope topicality is one detector input, not an automatic-disavow source. The disavow output is an intersection-style consensus, not a union.
6. Cross-reference for [16]'s planning synthesis: when [16] enters synthesis, the same safe-default policy applies. [16] Tier 1 alone never disavows; Tier 2/3 alone never disavows; [16]'s contribution to `disavow.txt` always requires a second-detector signal from [15] or [08].

## Judge synthesis

Three real forks resolved during synthesis:

1. **Single `is_spam === true` → critical, or corroboration required?** Resolved toward corroboration. Ahrefs' `is_spam` is one classifier bit; the seed's anti-folklore stance applies to vendor classifications too. Genuinely toxic domains will trip multiple weak-source signals; that's why they're toxic. Single-signal `is_spam` lands at `high` and routes through [11]'s consider-disavow path with [16]/[08] corroboration required.

2. **Sponsored/UGC: hard `[15]→[16]` veto, or [11]-side de-escalation?** Resolved toward de-escalation. Letting a vendor rel-attribute boolean override [16]'s patent-grounded primary classification crosses a structural line. The user-intent goal (no over-flagging legitimate sponsored/UGC) is met by grading them `low` at [15] AND requiring stronger corroboration at [11] before disavowing them, without giving [15] a veto over [16].

3. **Single-detector disavow allowed, or multi-detector consensus required?** Resolved toward multi-detector consensus. Over-disavow is materially worse than under-disavow because losing legitimate inbound authority Google was crediting cannot easily be undone, while a not-quite-spammy link left in is largely handled by Google's algorithmic discounting. No single detector ([16], [15], or [08]) authorizes a disavow line on its own. The candidate pool retains all single-detector findings for analyst review, but `disavow.txt` is reserved for multi-detector consensus only. This collapses the prior `critical-direct-disavow` AUGMENTER A semantics into a uniform 2-signal gate at [11]. See `## Safe-default disavow policy`.

Convergent decisions inherited from both consultants:

- Rename rule contract, kit, and `link_summary` shape around documented Ahrefs API v3 fields. Add `ahrefs-no-spam-score-note.md` as anti-folklore guard.
- Six-tier vocabulary `clean / low / medium / high / critical / ungraded` survives unchanged.
- `LinkGradeFinding[]` filtered to `scope == "target" AND grade == "critical"` is the only stream feeding [11]; competitor-scope grades feed only [12]/[14].
- Add `url_rating_source` (UR) to the rule set and the kit.
- `spam_score_raw` is banned from rule predicates and `link-grades.json` derivations entirely; surfaces in [12] only under explicit CSV-enrichment label.
- The `ahrefs-backlinks-pull.md` column-write bug is a same-milestone back-edit to [05].
- Augmenter-not-primary relationship to [11] (where [16]'s 4-tier classifier is PRIMARY, [15] is AUGMENTER A, [08] is AUGMENTER B) survives unchanged.
- Dual-section [12] team report ([15] grade vocabulary alongside [16] tier vocabulary, both labelled) survives unchanged.
- Promoted `link-grades.json` survives unchanged.

## Decision

Approve [15] as the Ahrefs vendor-signal grading layer with: the field-real rule contract reading documented Ahrefs API v3 signals; the renamed kit including the anti-folklore `ahrefs-no-spam-score-note.md`; the corroboration-required `critical` grading rule; the de-escalation (not veto) sponsored/UGC mechanism; the explicit `spam_score_raw` ban from grader logic; the same-milestone [05] back-edit removing `spam_score_raw` from the API-path canonical CSV header; and the safe-default disavow policy that requires multi-detector consensus at [11] before any line is written to `disavow.txt`. Implementation pass writes the subroutine, the kit, the [05] data-subroutine fixes, and the cross-reference back-edits to [11], [12], [13], [14], including [12]'s "Single-detector candidates" sub-table and [13]'s `disavow-requires-two-signals` fixture. Awaiting user approval before advancing to I-draft.

## Detailed checklist

**Workstream A — Research pass (planning artifacts).**
- [ ] Pull Ahrefs API v3 documentation for `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `link_type`, link attributes, `is_redirect`. Capture verbatim methodology summaries. Version-pin (date + URL).
- [ ] Pull Ahrefs help article confirming there is no published 0-100 spam score.
- [ ] Pull Google Search Central documentation on `rel="sponsored"` / `rel="ugc"`.
- [ ] Cross-reference `kit/patent-reference/us-7603345.md`.

**Workstream B — Reference kit.**
- [ ] `kit/ahrefs-signal-reference/INDEX.md` — citation_keys mapped to file paths.
- [ ] `kit/ahrefs-signal-reference/ahrefs-is-spam-field.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-link-attributes.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-domain-rating.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-url-rating.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-traffic.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-no-spam-score-note.md` (anti-folklore guard).
- [ ] `kit/ahrefs-signal-reference/google-link-attributes.md`.
- [ ] All entries use the patent-kit schema.

**Workstream C — Grader subroutine.**
- [ ] `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md` — reads `BacklinkPull.links`, applies the field-real grading rules, emits `LinkGradeFinding[]` and `LinkGradeSummary`.
- [ ] Grading rules documented with `citation_chain` to the kit. Evaluation order recorded.
- [ ] `critical` rule requires `is_spam === true` AND at least one weak-source signal (UR < 10 OR DR < 10 OR traffic == 0). Single-signal `is_spam` lands at `high`.
- [ ] Sponsored/UGC `low` rule: `is_spam !== true AND (rel_attributes.sponsored OR rel_attributes.ugc) → low`.
- [ ] `ungraded` rule for missing required fields (`is_spam == null` OR `domain_rating_source == null` OR `url_rating_source == null`).
- [ ] Subroutine reads NEITHER `spam_score_raw` NOR any non-API enrichment. Code review enforces this.
- [ ] Subroutine runs on target AND each competitor (mirrors [08]).

**Workstream D — Cross-reference back-edits.**
- [ ] [05] `subroutines/data/ahrefs-backlinks-pull.md`: remove `spam_score_raw` from the canonical CSV header set written by the API path.
- [ ] [05] `subroutines/data/csv-normalise.md`: add a `## Caveats` note that `spam_score_raw` is non-Ahrefs-API CSV enrichment that no analysis subroutine consumes.
- [ ] [11] `kit/disavow-rules/`: add the `link-grade-augmenter` rule (governed by the safe-default disavow policy). Disavow builder reads target-scope high+critical `LinkGradeFinding[]` only into the candidate pool; competitor-scope NEVER enters the pool.
- [ ] [11] disavow builder: implement the safe-default 2-signal disavow gate. Emit a `disavow.txt` line only when ≥2 distinct detectors out of `{[16], [15], [08]}` agree on the same link/domain. Two grades from [15] (e.g. critical + high) do not count as two signals.
- [ ] [11] disavow builder: implement sponsored/UGC de-escalation. For target-scope properly-attributed sponsored/UGC, at least one of the two corroborating signals must be `[16] Tier 2/3` OR `[08]` topicality. `[16] Tier 1` + `[15] critical` is insufficient.
- [ ] [11] disavow builder: every emitted disavow line records the detector identities and citation chains of all corroborating signals (provenance for analyst audit and re-run reproducibility).
- [ ] [12] team renderer: add per-link audit section with full `ahrefs_signals` snapshot per high/critical row, sponsored/UGC subset table, "Single-detector candidates" sub-table (links flagged by [15] but not corroborated by [16] or [08] — held out of disavow per safe-default policy), and labelled `spam_score_raw` CSV-enrichment surface (when present).
- [ ] [12] team renderer: keep [15] section and [16] 4-tier section coexisting under explicit labels.
- [ ] [12] client renderer: add reference-frame paragraph with counts only, no percentage prescriptions, no `Spam Score` / `SS` mention.
- [ ] [13] test corpus: `grade-clean`, `grade-critical-corroborated`, `grade-is-spam-uncorroborated`, `grade-sponsored-not-overflagged`, `grade-ungraded`, `disavow-requires-two-signals` fixtures.
- [ ] [13] validator: rendered reports MUST NOT contain "Spam Score" or `SS` claims unless backed by literal `spam_score_raw` value AND the CSV-enrichment label.
- [ ] [13] validator: target-scope high+critical findings appear in [11] candidate pool; competitor-scope findings NEVER do.
- [ ] [13] validator: every line in `disavow.txt` has provenance recording at least 2 distinct detectors agreeing. Single-detector lines in `disavow.txt` are a test failure.
- [ ] [13] validator: single-detector candidates appear in [12]'s team report sub-table but NOT in `disavow.txt`.
- [ ] [13] validator: sponsored/UGC link with [16] Tier 1 anchor and [15] critical (no [16] Tier 2/3 and no [08]) does NOT enter `disavow.txt`.
- [ ] [14] phase wiring: add `analysis/ahrefs-spam-signals` between `analysis/patent-source-topicality` and `analysis/disavow-tail-build`. Promotion list adds `link-grades.json`.

**Workstream E — Fixture residue cleanup.**
- [ ] Migrate or cordon off existing `ahrefs-signal-spam-score` fixture entries: either rewrite as documented Ahrefs signal references (preferred) or explicitly label as CSV-enrichment compatibility tests.

**Workstream F — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/ahrefs-spam-signals`.

**Workstream G — Verification.**
- [ ] Grader runs against [05]'s canonical fixture. Distribution matches seeded signal mix.
- [ ] `is_spam == true` row WITH weak-source corroboration → `critical`.
- [ ] `is_spam == true` row WITHOUT weak-source corroboration → `high` (NOT `critical`).
- [ ] Sponsored/UGC sample with `is_spam !== true` → `low`.
- [ ] Null `is_spam` / null DR / null UR row → `ungraded`.
- [ ] Aggregate counts match per-link findings.
- [ ] [11] consumes only target-scope high+critical findings into the candidate pool; competitor-scope filtered out.
- [ ] [11] safe-default disavow gate verified: link with only [15] critical (no [16] or [08] corroboration) appears in candidate pool and in [12]'s "Single-detector candidates" but NOT in `disavow.txt`.
- [ ] [11] safe-default disavow gate verified: link with [16] Tier 1 + [15] critical (two distinct detectors) DOES enter `disavow.txt` (unless sponsored/UGC).
- [ ] [11] sponsored/UGC de-escalation verified end-to-end (sponsored/UGC link with [16] Tier 1 anchor and [15] critical and `is_spam !== true` does NOT enter `disavow.txt`; would require [16] Tier 2/3 or [08] topicality).
- [ ] Every `disavow.txt` line carries provenance recording the corroborating detectors and their citation chains.
- [ ] Team report's per-link section renders correctly with `ahrefs_signals` snapshot and sponsored/UGC subset.
- [ ] Team report includes labelled CSV-enrichment surface when `spam_score_raw` is present in upload.
- [ ] Team report's [15] section coexists with [16]'s 4-tier section.
- [ ] Client report's reference-frame paragraph contains no percentage prescriptions and no "Spam Score" / `SS` text.
- [ ] No-invented-rendered-spam-score validator passes against all rendered fixtures.
- [ ] [05] fix verified: API-path `backlinks.csv` no longer writes `spam_score_raw`; CSV-upload path still surfaces it through `csv-normalise`.
- [ ] [14] promotion list includes `link-grades.json`.

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/analysis/ahrefs-spam-signals` exists, registered, and produces `LinkGradeFinding[]` + `LinkGradeSummary` against documented Ahrefs API v3 fields only.
2. `kit/ahrefs-signal-reference/` populated with the eight files listed, including `ahrefs-no-spam-score-note.md`.
3. Grading rules cite Ahrefs API v3 documentation through citation chains and (where overlapping) the patent kit.
4. `critical` requires `is_spam === true` AND at least one weak-source signal; single-signal `is_spam` lands at `high`.
5. Sponsored/UGC properly attributed and not flagged by `is_spam` grade `low`. For disavow, [11] applies de-escalation: at least one of the two corroborating signals must be [16] Tier 2/3 OR [08] topicality. [16]'s primary classification is never vetoed by a sponsored/UGC attribute.
6. `spam_score_raw` is not consumed by any grading rule, does not appear in `link-grades.json` derivations, and surfaces only in [12]'s team report under "User-supplied CSV enrichment (not Ahrefs API)" label.
7. `subroutines/data/ahrefs-backlinks-pull.md` no longer writes `spam_score_raw` on the API path; `subroutines/data/csv-normalise.md` documents the alias as CSV-only enrichment.
8. [11] reads target-scope high+critical `LinkGradeFinding[]` into the candidate pool; competitor-scope findings NEVER enter the candidate pool. Every line in `disavow.txt` is backed by ≥2 distinct detectors out of `{[16], [15], [08]}`; single-detector findings are held in [12]'s "Single-detector candidates" sub-table and never written to `disavow.txt`.
9. [12]'s reports include the per-link evidence (team) and reference-frame mention (client) without `Spam Score` / `SS` text on the API-derived path.
10. [13]'s test corpus and validators cover all five graded scenarios plus the no-invented-spam-score guard.
11. [14]'s phase wiring includes `analysis/ahrefs-spam-signals` and the promotion list includes `link-grades.json`.
12. No live API spend during planning. Grader exercised against [05]'s canonical fixture.

## Done means

The blueprint's analytical surface answers "is this link toxic?" with two citation-bound reasoning streams: heuristic/vendor-signal-based (Ahrefs API v3 fields from [15]) and patent-grounded (anchor patterns from [16] and source-topicality from [08]). [11]'s disavow output is built from multi-detector consensus: every line in `disavow.txt` is backed by at least two distinct detectors out of `{[16], [15], [08]}`, with sponsored/UGC links requiring strictly higher corroboration. Single-detector findings stay visible to the analyst in [12]'s team report under "Single-detector candidates" but never reach Google. No fictional 0-100 "Ahrefs Spam Score" appears anywhere in rules, kit, findings, or reports. The safe-default disavow policy makes over-disavow structurally impossible: a wrongly-disavowed legitimate inbound link cannot be emitted on a single detector's verdict. The Buffalo-style hand-driven "guess at toxicity" failure mode is retired.

## Addendum log

- 2026-05-04: Post-synthesis policy refinement from user. Adopted explicit `## Safe-default disavow policy`: over-disavow is materially worse than under-disavow, so no single detector authorizes a `disavow.txt` line. Every emitted line requires ≥2 distinct detectors out of `{[16] Tier 1+, [15] target-scope critical/high, [08] target-scope topicality}` agreeing on the same link/domain. Two grades from the same detector do not count as two signals. Sponsored/UGC properly attributed require strictly higher corroboration: at least one of the two signals must be `[16] Tier 2/3` OR `[08]` topicality. Collapsed the prior `critical-direct-disavow` AUGMENTER A semantics into a uniform 2-signal gate at [11]; `critical` and `high` from [15] are now equally weighted at the disavow-emission step (the distinction lives in [12]'s reports and `recommendation_seed`). Added [12]'s "Single-detector candidates" sub-table for analyst-visible held-out findings, [13]'s `disavow-requires-two-signals/` fixture, and validators that single-detector lines cannot appear in `disavow.txt` and that every emitted line carries multi-detector provenance. Recorded a cross-reference for [16]'s planning synthesis: the same safe-default policy applies — [16] Tier 1 alone never disavows, Tier 2/3 alone never disavows; [16]'s contribution to `disavow.txt` always requires a second-detector signal from [15] or [08].
- 2026-05-04: Synthesis pass. Both consultants converged on field-real rule contract (rename around `is_spam`, DR, UR, traffic, link attributes; ban `vendor_quality_metric`), kit rename including `ahrefs-no-spam-score-note.md`, target-scope-only critical filter into [11], six-tier vocabulary with `ungraded` first-class, and the [05] same-milestone back-edit removing `spam_score_raw` from the API-path canonical CSV header. Two real forks resolved: (1) `is_spam === true` alone → `critical` was rejected in favour of corroboration-required (single-signal `is_spam` lands at `high`); (2) hard `[15]→[16]` veto on sponsored/UGC was rejected in favour of [11]-side de-escalation (sponsored/UGC properly attributed grade `low` here; [11] requires [16] Tier 2/3 or [08] corroboration before disavowing them). Convergent decisions inherited unchanged: augmenter-not-primary relationship to [11], dual-section [12] team report, promoted `link-grades.json`, sponsored/UGC anti-overflagging intent, `ungraded` semantics, competitor-scope grades reserved for [12]/[14] only.
- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. `analysis/diff-vs-prior-run` switches its toxic-tail source from patent-source-topicality findings to `toxic-links-summary.json` when [15]/[16] land; `link-grades.json` remains part of the promoted prior pack for the same complete-pack contract, not a runtime file-existence branch.
- 2026-04-29: Sub-issue created in response to user-flagged coverage gap. Adds per-link grading layer that consumes Ahrefs vendor signals as primary-source input to toxicity reasoning. Cross-references back-edits to [04], [05], [11], [12], [13], [14].
- 2026-04-29: Relationship clarification from new sibling sub-issue [16] backlink-audit-toxicity-tiering. The two sub-issues are complementary, not redundant: [15] grades each link against Ahrefs-owned vendor signals and emits an ordinal grade with citation chain to `kit/ahrefs-signal-reference/`. [16] classifies each link against patent-grounded anchor patterns and emits a categorical Tier 0/1/2/3 with citation chain to `kit/toxicity-rules/` and `kit/patent-reference/`. The integration with [11] is now explicit: [16]'s 4-tier toxic-links CSV is the PRIMARY disavow source; [15]'s `LinkGradeFinding` with grade=critical (target-scope only) is AUGMENTER A; [08]'s patent-source-topicality findings are AUGMENTER B and require corroboration. [12]'s renderer surfaces both the Ahrefs grading section and the 4-tier classification section with explicit labels. The promotion list growth from this sub-issue (`link-grades.json`) is preserved; [16] adds its own (`toxic-links-summary.json`) on top. The three disavow files (per-domain, TLD-aggressive, cumulative) introduced by [16]+[11] back-edits remain NOT promoted.
