# Planning Plan — 15 backlink-audit-link-grading

## User Intent Snapshot

**Requested change.** Add a per-link toxicity-grading layer that consumes Ahrefs-owned vendor signals through a normalized framework shape. The grader emits structured findings the renderer surfaces as per-link evidence and [11] consumes only as `LinkGradeFinding[]` augmenter data alongside the patent-source-topicality findings.

**Outcome sought.** Every link in `BacklinkPull.links` is graded against a small set of rules grounded in Ahrefs' own documentation. The grading produces per-link findings with `link_id`, grade, reason, and `citation_chain`, plus an aggregate summary by grade tier and link attributes. [11] reads only the normalized findings where `grade == "critical"` as AUGMENTER A; [16]'s toxic-tier CSV remains [11]'s primary source. The renderer in [12] surfaces per-link evidence in the team report and an aggregate summary in the client report.

**Why this matters now.** The original seed's toxicity detection is heuristic-based (patent-source-topicality computes anchor-vs-source topic match and DR threshold) but does not consume Ahrefs-owned link-quality signals through a citation-bound framework contract. Without [15], reports lack per-link vendor-signal evidence and [11] lacks the normalized critical-grade augmenter stream. With [15], vendor-signal reasoning is explicit, citation-bound, and separated from [11]'s upload-file rules.

**Constraints and exclusions.**
- Ahrefs-owned link-quality signals are vendor sources. The grading rules cite Ahrefs documentation directly.
- Grades are tiered (e.g. clean / low / medium / high / critical), not percentage-prescribed.
- The grader must NOT over-flag legitimate sponsored or UGC links. Sponsored and UGC link types have different baseline expectations than dofollow editorial links.
- The grader's output is structured; the renderer formats it.
- This sub-issue depends on [05]'s extended `BacklinkPull` shape (with `links` array). It cannot land before [05].
- Ahrefs-vendor signals are the primary input to [15]. The grader does not invent missing vendor metrics; if a required metric is absent, the grader emits an `ungraded` tier rather than guessing.

**Decision trigger.** Both consultants agree the grading rules, the citation chain to Ahrefs documentation, the per-link finding shape, the aggregate summary shape, and the integration points with [11] and [12]. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/ahrefs-spam-signals` — per-link grader. Reads `BacklinkPull.links`, applies grading rules, emits findings + aggregate summary.
- `kit/ahrefs-signal-reference/` — citeable reference kit explaining each Ahrefs vendor signal we consume (`vendor_quality_metric`, link type, source traffic, DR), with version-pinned Ahrefs documentation links and the rule derivations.
- Updates to [11]'s `kit/disavow-rules/` to consume normalized critical `LinkGradeFinding[]` as AUGMENTER A alongside [16]'s primary toxic-tier rows and [08]'s patent-source-topicality findings.
- Updates to [12]'s renderer subroutines to add per-link evidence sections.
- Updates to [14]'s phase wiring to include `analysis/ahrefs-spam-signals` in the analysis phase.
- Updates to [13]'s test corpus to include vendor-metric fixtures.

Out of scope:

- The Ahrefs Backlinks data pull itself ([05] handles that).
- Patent-grounded detectors ([08]).
- Disavow file writing ([11] consumes [15]'s output but produces the file itself).

## Non-goals

- Do not invent missing vendor metric values. Emit `ungraded`; the link does not enter [11]'s candidate list on that basis alone.
- Do not over-interpret a single vendor metric. Vendor signals are not ground truth. Grading rules acknowledge cumulative-signals reasoning.
- Do not produce percentage prescriptions in the client report. Aggregate summary reports counts and tier percentages as facts; it does NOT say "industry typical of X%."

## Deliverables

**Per-link finding shape:**

```typescript
interface LinkGradeFinding {
  detector_id: "ahrefs-spam-signals";
  link_id: string;                    // from BacklinkPull.links[].link_id
  grade: "clean" | "low" | "medium" | "high" | "critical" | "ungraded";
  scope: "target" | "competitor";
  competitor_slug?: string;
  rule_hits: {
    rule_id: string;                  // e.g. "vendor-metric-above-30-low-dr-source"
    citation_chain: string[];         // sources from kit/ahrefs-signal-reference/INDEX.md
    matched_metrics: Record<string, number | string>;
  }[];
  link_summary: {
    source_url: string;
    target_url: string;
    anchor_text: string;
    vendor_quality_metric: number | null;
    link_type: string;
    domain_rating: number;
    source_traffic: number | null;
  };
  recommendation_seed: "preserve" | "monitor" | "consider-disavow" | "disavow-candidate";
}
```

**Aggregate summary shape:**

```typescript
interface LinkGradeSummary {
  scope: "target" | "competitor";
  competitor_slug?: string;
  total_links: number;
  by_grade: { clean: number; low: number; medium: number; high: number; critical: number; ungraded: number };
  by_link_type: { dofollow: number; nofollow: number; ugc: number; sponsored: number; redirect: number };
    vendor_metric_distribution: {
    null_count: number;
    bucket_0_10: number;
    bucket_10_30: number;
    bucket_30_50: number;
    bucket_50_70: number;
    bucket_70_100: number;
  };
  surface_observations: string[];     // pre-rendered phrases the renderer can pick from
}
```

**Grading rules** (each with citation_chain to `kit/ahrefs-signal-reference/`):

A first-cut rule set (refined during planning rebuttal + research):

```yaml
rules:
  - rule_id: clean-low-vendor-metric-dofollow-trafficked
    description: vendor_quality_metric < 10 AND link_type=dofollow AND source_traffic > 100 AND DR > 20.
    grade: clean
    citation_chain: [ahrefs-quality-metric-spec, ahrefs-link-type-spec]

  - rule_id: low-modest-vendor-metric-mixed-source
    description: vendor_quality_metric in [10, 30) AND DR > 15.
    grade: low
    citation_chain: [ahrefs-quality-metric-spec]

  - rule_id: medium-vendor-metric-low-dr
    description: vendor_quality_metric in [30, 50) AND DR < 30.
    grade: medium
    citation_chain: [ahrefs-quality-metric-spec, ahrefs-dr-spec]

  - rule_id: high-vendor-metric-low-dr-no-traffic
    description: vendor_quality_metric in [50, 70) AND DR < 20 AND source_traffic < 50.
    grade: high
    citation_chain: [ahrefs-quality-metric-spec, ahrefs-dr-spec, ahrefs-traffic-spec]

  - rule_id: critical-vendor-metric-floor
    description: vendor_quality_metric >= 70 (regardless of other signals).
    grade: critical
    citation_chain: [ahrefs-quality-metric-spec]

  - rule_id: critical-vendor-metric-low-dr-zero-traffic
    description: vendor_quality_metric >= 50 AND DR < 10 AND source_traffic == 0.
    grade: critical
    citation_chain: [ahrefs-quality-metric-spec, ahrefs-dr-spec, ahrefs-traffic-spec]

  - rule_id: ungraded-missing-vendor-metric
    description: vendor_quality_metric is null.
    grade: ungraded
    citation_chain: [ahrefs-quality-metric-availability-note]

  - rule_id: sponsored-baseline
    description: link_type in [sponsored, ugc] AND vendor_quality_metric < 30.
    grade: low                        # legitimate sponsored content; not over-flagged
    citation_chain: [ahrefs-link-type-spec, google-link-attributes]

recommendation_seeds:
  clean: preserve
  low: preserve
  medium: monitor
  high: consider-disavow
  critical: disavow-candidate
  ungraded: monitor                   # cannot grade; surfaces in team report for analyst review
```

**Reference kit** (`kit/ahrefs-signal-reference/`):

- `kit/ahrefs-signal-reference/INDEX.md` — entries indexed by the citation chain keys above.
- `kit/ahrefs-signal-reference/ahrefs-quality-metric-spec.md` — what the consumed Ahrefs link-quality metric represents, methodology summary, and version-pinned Ahrefs documentation.
- `kit/ahrefs-signal-reference/ahrefs-link-type-spec.md` — Ahrefs' link type categories (dofollow, nofollow, ugc, sponsored, redirect) and what each implies.
- `kit/ahrefs-signal-reference/ahrefs-dr-spec.md` — Domain Rating definition, scale, interpretation.
- `kit/ahrefs-signal-reference/ahrefs-traffic-spec.md` — Page traffic estimation methodology.
- `kit/ahrefs-signal-reference/ahrefs-quality-metric-availability-note.md` — when the vendor metric is absent, why, and what the grader does with it.
- `kit/ahrefs-signal-reference/google-link-attributes.md` — Google's `rel="sponsored"` / `rel="ugc"` documentation, since the grader must respect Google's intended distinctions.

Each entry has the same schema as the patent kit's entries (frontmatter with citation_key, body with `## Mechanism summary`, `## Detection-pattern hooks`, `## Caveats`, `## Citation string`, `## Source`).

**Integration with [11]** (cross-reference back-edit):

[11]'s `kit/disavow-rules/` consumes [15]'s normalized critical-grade rule:

```markdown
## Rule: link-grade-critical-disavow
- Description: Disavow at the link level for any LinkGradeFinding with grade=critical.
  Use domain-level disavow if multiple critical links share a referring domain.
- Provenance:
  - [15] citation chain: supplied by `LinkGradeFinding.rule_hits[].citation_chain`
  - Patent kit: us-7603345 (phrase-based spam patent — supports the broader pattern)
- Applies-to filter: LinkGradeFinding where grade == critical
- [11] owns upload-line formatting in its disavow rules kit.
```

[11] reads [16] toxic tiers as PRIMARY, [15] `LinkGradeFinding[]` with `grade == "critical"` as AUGMENTER A, and [08] `patent-source-topicality` findings as AUGMENTER B. [11] does not re-read Ahrefs documentation or name vendor-native fields.

**Integration with [12]** (cross-reference back-edit):

Team report adds a "Per-link toxicity audit" section:

- Distribution table: count and percent by grade tier.
- Vendor-metric distribution histogram (numeric, no chart).
- Per-grade evidence: for high and critical grades, list each link with link_id, source, anchor, vendor_quality_metric, link_type, DR, source_traffic, rule_hits.
- Sponsored / UGC subset: explicit sub-table so analysts can spot-check legitimate sponsored content the grader did not over-flag.

Client report adds a much smaller "Link quality reference frame" section:

- Brief paragraph: "We graded N inbound links against Ahrefs-owned link-quality signals. K links scored at the critical tier; M at the high tier."
- No percentage prescriptions. Counts are facts; tiers are facts; what to do about them lives in Recommended actions.
- Cite `ahrefs-quality-metric-spec` inline.

**Integration with [13]** (cross-reference back-edit):

Test corpus gains:

- `kit/test-corpus/grade-clean/` — a backlinks profile that should grade entirely clean.
- `kit/test-corpus/grade-critical-floor/` — a backlinks profile with critical-threshold vendor metric rows seeded in.
- `kit/test-corpus/grade-sponsored-not-overflagged/` — a profile heavy in sponsored/UGC links that should NOT trip critical-tier flags.
- `kit/test-corpus/grade-ungraded/` — a profile where the vendor metric is absent on most links; grader should produce ungraded findings, not invented values.

**Integration with [14]** (cross-reference back-edit):

Phase wiring in `backlink-portfolio-audit.md` adds `analysis/ahrefs-spam-signals` between `analysis/patent-source-topicality` and `analysis/disavow-tail-build`. The promotion list adds `link-grades.json` (the consolidated LinkGradeFinding stream) as the eighth canonical artifact.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `issues/backlink-audit-blueprint/P-draft-05-backlink-audit-data-pulls/planning/plan.md` (the extended `BacklinkPull` shape).
- Ahrefs official documentation for the consumed link-quality metric (planner pulls during research).
- Ahrefs link-type documentation.
- Google Search Central `rel="sponsored"` / `rel="ugc"` guidance.
- `kit/patent-reference/us-7603345.md` ([02]) for the patent-grounded toxicity context.

## Findings (initial)

- Ahrefs-owned link-quality evidence is the most direct vendor signal family available to [15]. Using it is the vendor-source upgrade the seed's contracts implicitly call for.
- Sponsored and UGC link types have their own baseline expectations. Google's link-attributes guidance is the corroborating authority that "sponsored" content is not inherently spam.
- Vendor metrics can be absent on some export variants. Treating absence as `ungraded` rather than `clean` or a guess preserves grading honesty.
- Cumulative-signals reasoning applies: one vendor metric alone is not dispositive. Pairing it with DR and source traffic produces grades that survive single-signal noise.

## Decision framing

Three real decisions:

1. **Tier vocabulary.** Recommend six tiers: clean / low / medium / high / critical / ungraded. Five graded tiers map cleanly to disavow recommendations (preserve / preserve / monitor / consider-disavow / disavow-candidate); ungraded sits outside the spectrum and signals "Ahrefs did not provide enough data."

2. **Sponsored/UGC handling.** Recommend a separate baseline for sponsored/UGC link types. Vendor-metric thresholds inside sponsored/UGC are bumped so low-threshold values in those types are "low" (legitimate paid placement), not "medium." This matches Google's intent that sponsored content with proper rel attributes is not spam.

3. **Missing-metric handling.** Recommend `ungraded` as a first-class grade. The grader does not use heuristics to fill the gap; the team report shows ungraded links for analyst review, and [11] ignores ungraded links unless other detectors flag them independently.

## Detailed checklist

**Workstream A — Research pass (planning step before subroutine drafting).**
- [ ] Pull Ahrefs documentation for the consumed link-quality metric. Capture methodology summary. Version pin.
- [ ] Pull Ahrefs Link Type / Link Status documentation. Capture categories and definitions.
- [ ] Pull Ahrefs Domain Rating documentation.
- [ ] Pull Ahrefs Page Traffic documentation.
- [ ] Pull Google Search Central documentation on `rel="sponsored"` / `rel="ugc"`.
- [ ] Cross-reference patent kit `us-7603345.md` for relevant overlap.

**Workstream B — Reference kit.**
- [ ] `kit/ahrefs-signal-reference/INDEX.md` — citation_keys mapped to file paths.
- [ ] `ahrefs-quality-metric-spec.md`, `ahrefs-link-type-spec.md`, `ahrefs-dr-spec.md`, `ahrefs-traffic-spec.md`, `ahrefs-quality-metric-availability-note.md`, `google-link-attributes.md`.
- [ ] Each entry uses the patent-kit schema (frontmatter, mechanism summary, detection-pattern hooks, caveats, citation string, source).

**Workstream C — Grader subroutine.**
- [ ] `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md` — reads `BacklinkPull.links`, applies grading rules, emits LinkGradeFinding[] and LinkGradeSummary.
- [ ] Grading rules documented with citation_chain.
- [ ] Sponsored/UGC baseline documented and tested.
- [ ] Missing vendor-metric handling documented and tested.
- [ ] Runs on target AND each competitor (mirrors [08]).

**Workstream D — Cross-reference back-edits.**
- [ ] [05]'s plan and claude.md updated (already done) to include backlinks pull and extended BacklinkPull.
- [ ] [04]'s `csv-ingest-doctor` contract updated to require backlinks.csv presence in CSV mode.
- [ ] [11]'s `kit/disavow-rules/` consumes the critical-grade rule. [11] reads [16] primary toxic tiers plus [15] and [08] augmenters.
- [ ] [12]'s renderer subroutines add per-link team report section and reference-frame client report mention.
- [ ] [13]'s test corpus adds grade-* fixtures.
- [ ] [14]'s phase wiring adds `analysis/ahrefs-spam-signals` between source-topicality and disavow-tail-build. Promotion list adds `link-grades.json`.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register the new subroutine.

**Workstream F — Verification.**
- [ ] Run grader against fixture: produces graded findings matching the seeded vendor-metric distributions.
- [ ] Sponsored/UGC sample links graded "low," not "high" or "critical."
- [ ] Missing-metric links produce "ungraded" findings.
- [ ] Aggregate summary counts match the per-link findings.
- [ ] Disavow builder consumes both finding streams and emits the union.
- [ ] Team report's per-link section renders correctly.
- [ ] Client report's reference-frame paragraph renders without percentage prescriptions.
- [ ] [13]'s grade-* corpus fixtures pass/fail as expected.

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/analysis/ahrefs-spam-signals` exists, registered, and produces LinkGradeFinding[] + LinkGradeSummary.
2. `kit/ahrefs-signal-reference/` populated with at least the six entries listed.
3. Grading rules cite Ahrefs documentation and (where overlapping) the patent kit.
4. Sponsored/UGC links get a baseline that respects Google's intended distinctions.
5. Missing-metric links produce "ungraded" findings, not invented values.
6. [11] reads [16] primary toxic tiers plus [15] `LinkGradeFinding[]` and [08] patent-source-topicality augmenters.
7. [12]'s reports include the per-link evidence (team) and reference-frame mention (client).
8. [13]'s test corpus has grade-* fixtures.
9. [14]'s phase wiring includes the new subroutine and promotion list includes `link-grades.json`.
10. No live API spend during planning. Grader exercised against [05]'s canonical fixture.

## Done means

The blueprint's analytical surface answers "is this link toxic?" with both heuristic-based reasoning (patent-source-topicality) and vendor-signal-based reasoning, each citation-bound. [11]'s disavow output is built from [16] primary toxic tiers plus [15] and [08] augmenters. Reports surface per-link evidence so analysts and clients can audit the grading. The Buffalo-style hand-driven "guess at toxicity" failure mode is retired.

## Addendum log

- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. `analysis/diff-vs-prior-run` switches its toxic-tail source from patent-source-topicality findings to `toxic-links-summary.json` when [15]/[16] land; `link-grades.json` remains part of the promoted prior pack for the same complete-pack contract, not a runtime file-existence branch.
- 2026-04-29: Sub-issue created in response to user-flagged coverage gap. Adds per-link grading layer that consumes Ahrefs vendor signals as primary-source input to toxicity reasoning. Cross-references back-edits to [04], [05], [11], [12], [13], [14].
- 2026-04-29: Relationship clarification from new sibling sub-issue [16] backlink-audit-toxicity-tiering. The two sub-issues are complementary, not redundant: [15] grades each link against Ahrefs-owned vendor signals (`vendor_quality_metric`, link_type, source_traffic, DR) and emits an ordinal grade (clean/low/medium/high/critical/ungraded) with citation chain to `kit/ahrefs-signal-reference/`. [16] classifies each link against patent-grounded anchor patterns and emits a categorical tier (Tier 0/1/2/3) with citation chain to `kit/toxicity-rules/` and `kit/patent-reference/`. The integration with [11] is now explicit: [16]'s 4-tier toxic-links CSV is the PRIMARY disavow source; [15]'s `LinkGradeFinding` with grade=critical is AUGMENTER A; [08]'s patent-source-topicality findings are AUGMENTER B and require corroboration. Sponsored/UGC baseline from [15] survives this re-shuffle: a sponsored link with a low vendor-metric value is excluded from the disavow set even if its anchor pattern lands in [16]'s Tier 1. [12]'s renderer surfaces both the Ahrefs grading section (this sub-issue) and the 4-tier classification section ([16]) with explicit labels so the analyst can see how the two corroborate or diverge. No structural changes to [15]'s subroutine, kit, or output shape. The promotion list growth from this sub-issue (link-grades.json) is preserved; [16] adds its own (toxic-links-summary.json) on top. The three disavow files (per-domain, TLD-aggressive, cumulative) introduced by [16]+[11] back-edits remain NOT promoted.
