# Position

This sub-issue is the seed's "primary-source contract for analytical deliverables" extended to vendor signals. The seed elevates patents and named studies above SEO-blog folklore. Ahrefs Spam Score sits in the same primary-source category — it's a vendor-published signal with documented methodology — and not consuming it would leave the audit's toxicity reasoning entirely heuristic-based when a citeable primary source is sitting in the data we already pulled.

The original 14-issue decomposition pulled anchors and referring-domains but never the per-link Backlinks report, and the toxicity detection ([08]'s `patent-source-topicality`, [11]'s disavow builder) leaned only on heuristics. That's a real gap. This sub-issue closes it without disturbing the existing detector tree — we add a new detector that binds to a new kit, and the disavow builder takes the union of two streams instead of one.

I take three positions:

1. **Ahrefs SS is a primary-source signal and gets its own kit.** `kit/ahrefs-signal-reference/` mirrors the patent-kit schema. Each entry is a vendor-documentation page mirrored into the kit with version pin. The grader's rules cite kit entries; the renderer resolves citations through the kit at render time. Without the kit, the grader's rules are folklore even if SS itself is primary; with the kit, the rules are auditable.

2. **Six tiers, with "ungraded" as a first-class grade.** Five graded tiers (clean / low / medium / high / critical) map cleanly to disavow recommendations. "Ungraded" is the response to null SS — the grader does not invent a value; it surfaces the link for analyst review and the disavow builder ignores it unless another detector flags it. This is the integrity move that prevents the grader from becoming a confidence-laundering mechanism for Ahrefs' data gaps.

3. **Sponsored/UGC link types get a separate baseline.** Google's `rel="sponsored"` / `rel="ugc"` documentation is explicit that proper attribution is the link author's signal that the link is paid or user-generated and should not be treated as endorsement spam. SS thresholds inside those types are bumped — SS < 30 grades as "low" rather than "medium." This respects Google's intended distinction. Without the bump, the grader over-flags legitimate sponsored content, which would itself be a folklore failure (treating a vendor signal as binary toxicity rather than as one input to cumulative reasoning).

4. **[15] and [16] are complementary, not redundant. [15] is an AUGMENTER for disavow, not the PRIMARY source.** [15] grades against vendor signals (SS, link_type, source_traffic, DR) and emits an ordinal grade with citation chain to `kit/ahrefs-signal-reference/`. [16] classifies against patent-grounded anchor patterns and emits a categorical Tier 0/1/2/3 with citation chain to `kit/toxicity-rules/` and `kit/patent-reference/`. The two reason about toxicity from different angles: [15] asks "what does the vendor say?"; [16] asks "what does the patent literature classify this anchor pattern as?" Both bind to citeable sources; neither is folklore.

   For [11]'s disavow builder, [16]'s 4-tier toxic-links CSV is the PRIMARY input; [15]'s `LinkGradeFinding` with grade=critical is an AUGMENTER (the grader picks up SS-critical links that the anchor-pattern classifier missed, and corroborates Tier 1/2 anchor-pattern findings). [08]'s patent-source-topicality findings are also augmenters (corroboration-required since [16] now provides primary signal). This sub-issue's grader contract did not change shape — what changed is that [11] reads the grader's output as augmenter, not primary.

5. **Sponsored/UGC baseline survives the [16] re-shuffle as an OVERRIDE.** A sponsored link with SS<30 graded "low" by [15] is excluded from the disavow set EVEN IF its anchor pattern lands in [16]'s Tier 1 (exact-match keyword anchors). This is the override that prevents Mueller's "spammers want you to waste time" failure mode (over-disavowing legitimate sponsored content with proper rel attributes). [11]'s disavow builder honours the override; [15]'s grader is where the signal lives.

6. **The team report shows BOTH the [15] vendor-signals section AND [16]'s 4-tier section, side by side with explicit labels.** The two vocabularies (`clean/low/medium/high/critical/ungraded` from [15]; `Tier 0/1/2/3` from [16]) are intentionally distinct so the analyst sees corroboration vs divergence at a glance. Collapsing them into a single section would either pretend they measure the same thing or force one vocabulary onto the other. The renderer in [12] preserves both.

The trap on this sub-issue is doing the research pass quickly and ending up with rules that "feel right" rather than rules that cite Ahrefs' methodology. Ahrefs documents SS as a probabilistic estimate based on a model trained on penalised vs non-penalised domains. The grading rules need to acknowledge that probabilistic origin (severity tiers, not binary toxicity) and need to acknowledge SS's known failure modes (false positives on aggressive growth profiles, false negatives on domains too new to have penalty signals). Skipping that nuance produces a grader that fires confidently on patterns it shouldn't — exactly the failure mode the seed's anti-folklore stance prevents.

A second trap, post-[16]: misreading the augmenter status as a downgrade. [15]'s grader still produces a stand-alone deliverable (the team report's per-link audit, the client report's reference-frame paragraph, and the promoted `link-grades.json` artifact). What changed is only [11]'s consumption pattern — disavow takes [16] as primary, [15] as augmenter — and that's a structural improvement (cumulative-signals reasoning) not a demotion of [15]'s evidence.

# Recommended Direction

**Two-phase implementation:**

Phase 1 — Research and kit. Pull Ahrefs SS, link-type, DR, and traffic documentation. Pull Google's link-attributes guidance. Build `kit/ahrefs-signal-reference/` with one entry per concept. Each entry has the patent-kit schema (citation_string, mechanism summary, caveats from the source's own caveats, version pin).

Phase 2 — Grader subroutine. Implement `analysis/ahrefs-spam-signals` to read `BacklinkPull.links`, apply rules, emit `LinkGradeFinding[]` + `LinkGradeSummary`. Rules documented with `citation_chain` to the kit.

Phase 3 — Cross-reference back-edits. Update [04], [11], [12], [13], [14] as listed in plan.md.

**Grading rules** (first cut, refined during planning rebuttal):

```yaml
rules:
  # CLEAN tier
  - id: clean-low-ss-dofollow-trafficked
    when:
      ahrefs_spam_score: { lt: 10 }
      link_type: dofollow
      source_traffic: { gt: 100 }
      domain_rating: { gt: 20 }
    grade: clean
    citation_chain: [ahrefs-ss-spec, ahrefs-link-type-spec]

  # LOW tier
  - id: low-modest-ss-mid-dr
    when:
      ahrefs_spam_score: { in: [10, 30) }
      domain_rating: { gt: 15 }
    grade: low
    citation_chain: [ahrefs-ss-spec]

  - id: low-sponsored-baseline
    when:
      link_type: { in: [sponsored, ugc] }
      ahrefs_spam_score: { lt: 30 }
    grade: low
    citation_chain: [ahrefs-link-type-spec, google-link-attributes]
    # Sponsored/UGC content with low SS is legitimate; respects Google's rel attributes.

  # MEDIUM tier
  - id: medium-ss-low-dr
    when:
      ahrefs_spam_score: { in: [30, 50) }
      domain_rating: { lt: 30 }
    grade: medium
    citation_chain: [ahrefs-ss-spec, ahrefs-dr-spec]

  - id: medium-ss-no-traffic
    when:
      ahrefs_spam_score: { in: [30, 50) }
      source_traffic: { lt: 50 }
    grade: medium
    citation_chain: [ahrefs-ss-spec, ahrefs-traffic-spec]

  # HIGH tier
  - id: high-ss-low-dr-no-traffic
    when:
      ahrefs_spam_score: { in: [50, 70) }
      domain_rating: { lt: 20 }
      source_traffic: { lt: 50 }
    grade: high
    citation_chain: [ahrefs-ss-spec, ahrefs-dr-spec, ahrefs-traffic-spec]

  - id: high-ss-mid-dr
    when:
      ahrefs_spam_score: { in: [50, 70) }
      domain_rating: { lt: 30 }
    grade: high
    citation_chain: [ahrefs-ss-spec, ahrefs-dr-spec]

  # CRITICAL tier
  - id: critical-ss-floor
    when:
      ahrefs_spam_score: { gte: 70 }
    grade: critical
    citation_chain: [ahrefs-ss-spec]
    # SS >= 70 is critical regardless of other signals; Ahrefs' own threshold for high concern.

  - id: critical-ss-low-dr-zero-traffic
    when:
      ahrefs_spam_score: { gte: 50 }
      domain_rating: { lt: 10 }
      source_traffic: { eq: 0 }
    grade: critical
    citation_chain: [ahrefs-ss-spec, ahrefs-dr-spec, ahrefs-traffic-spec]

  # UNGRADED — first-class grade
  - id: ungraded-null-ss
    when:
      ahrefs_spam_score: null
    grade: ungraded
    citation_chain: [ahrefs-ss-availability-note]
    # No invention. Surfaces in team report for analyst review.

# Default fallback (no rule fired): "low"
default: low

evaluation_order: top-to-bottom; first-match-wins.
```

The order matters: critical rules go first, then high, then medium, then low, with sponsored-baseline before generic medium so sponsored content does not trip generic medium thresholds.

**Recommendation seeds** (consumed by [11] as AUGMENTER, not primary):

```
clean → preserve
low → preserve
medium → monitor
high → consider-disavow
critical → disavow-candidate
ungraded → monitor
```

[11]'s disavow builder treats this output as an augmenter:
- `LinkGradeFinding` with grade == "critical" enters the candidate pool directly
  (single primary-source signal: Ahrefs SS spec).
- `consider-disavow` (high) requires second-signal corroboration from [16] (Tier 1/2/3
  anchor-pattern classification) or [08] (patent-source-topicality).
- `monitor` (medium / ungraded) does not enter disavow on this signal alone.

Sponsored/UGC OVERRIDE applies AFTER [16]'s Tier classification: a sponsored or UGC
link with SS < 30 graded "low" by this sub-issue is excluded from the disavow set
even if [16]'s classifier lands the link in Tier 1 (exact-match keyword anchor).
The override is implemented in [11]'s disavow builder; the override signal originates
in this sub-issue's `low-sponsored-baseline` rule and is read by [11] as a hard
exclusion before any candidate-pool aggregation.

**Citation chain resolution** (mirrors patent kit pattern):

```
grader emits Finding with citation_chain: ["ahrefs-ss-spec", "ahrefs-dr-spec"]
  ↓
renderer resolves each key against kit/ahrefs-signal-reference/INDEX.md
  ↓
opens each kit file, extracts citation_string
  ↓
emits inline citations + accumulates Sources entry
```

**Per-link evidence in team report:**

```markdown
## Per-link toxicity audit (Ahrefs vendor signals)

Distribution:
| Grade | Count | Percent |
| clean | 137 | 54.8% |
| low | 62 | 24.8% |
| medium | 31 | 12.4% |
| high | 12 | 4.8% |
| critical | 6 | 2.4% |
| ungraded | 2 | 0.8% |

SS distribution:
| Bucket | Count |
| null | 2 |
| 0-10 | 137 |
| 10-30 | 62 |
| 30-50 | 31 |
| 50-70 | 12 |
| 70-100 | 6 |

### Critical-tier links (6)
| link_id | source | anchor | SS | type | DR | source_traffic | rules |
| ... |

### High-tier links (12)
| ... |

### Sponsored / UGC subset (5)
| ... |   # explicit visibility so analyst can spot-check
```

**Reference-frame mention in client report:**

```markdown
## Link quality reference frame

We graded 250 inbound links against Ahrefs Spam Score and related vendor signals
(Domain Rating, Page Traffic, Link Type). 6 links graded at the critical tier;
12 at the high tier. The grading methodology cites Ahrefs' published Spam Score
methodology (see Sources).
```

No prescription. Counts are facts. Recommended actions live elsewhere.

# Risks

- **Ahrefs SS methodology drift.** Ahrefs may change SS computation between major versions of their product. The kit version-pins the documentation page; future maintenance includes re-pulling the page and updating the kit. Mitigation: kit entries record the page revision date; grader output includes a manifest field `ahrefs_ss_doc_version` so reports cite which version the grading was based on.

- **SS false positives on aggressive growth profiles.** Ahrefs' SS model is trained against penalised domains; rapid genuine growth can light up the same patterns. Mitigation: rule order puts strict thresholds (SS >= 70) at critical; the medium and high tiers require corroboration from DR or traffic signals, not SS alone. Cumulative-signals reasoning prevents single-signal lockouts.

- **Sponsored/UGC under-flagging.** A sponsored link that IS spammy (paid placement on a low-quality network with proper rel attributes) gets graded "low" by the sponsored baseline. Mitigation: the sponsored-baseline rule only applies to SS < 30. Above SS 30, sponsored/UGC fall through to the standard rules. Analyst sees the sponsored subset table in team report and can override per-run.

- **Null-SS gaming.** A user might think "ungraded" means "the grader thinks this is fine." Documentation explicitly says ungraded means "data unavailable, analyst review needed." Mitigation: team report's ungraded section is a separate sub-table with an explanatory note; client report's reference-frame paragraph excludes ungraded from the "X critical / Y high" counts.

- **Rule overlap and order dependency.** First-match-wins means rule order is part of the contract. A rule reorder silently changes grades. Mitigation: rule order documented; the evaluation_order field is part of the SUBROUTINE.md contract; tests include "rule order matters" cases.

- **Citation chain depth.** A single grade may cite 3+ kit entries. The renderer's Sources section needs to dedupe. Mitigation: existing dedupe logic from [12]'s Sources builder applies — no new mechanism.

- **Grader-vs-patent-detector double-flagging.** A link can trip both `patent-source-topicality` and `ahrefs-spam-signals` (both flag a low-DR off-topic source). Mitigation: this is not a bug — it's corroboration. The disavow builder merges by source domain or URL; the team report shows both citations under the same row. The two findings DON'T cancel; they reinforce.

- **Cross-reference back-edits multiplying scope.** This sub-issue touches [04], [11], [12], [13], [14]. Each back-edit is small but they accumulate. Mitigation: each back-edit is a tracked addendum on the target sub-issue's plan.md; this sub-issue does not exit P-draft until all back-edits are applied.

- **Quota cost.** The Backlinks endpoint is more expensive than anchors-by-subdomain. [04]'s credentials doctor's quota minimum needs to account for this. Mitigation: [04]'s contract back-edit raises the minimum quota threshold to cover the third pull.

- **Augmenter status miscast as primary.** A future maintainer reads "[15] grades critical" and routes those findings as primary into [11]'s disavow file. That re-introduces the false-positive risk the [16] re-shuffle specifically addressed (SS-critical alone, without anchor-pattern corroboration, can fire on legitimate sites going through aggressive editorial growth). Mitigation: [11]'s subroutine contract names PRIMARY as `raw/toxic-links.csv` from [16] and AUGMENTERS as [15]/[08]; the canonical phase-wiring document in [14] enforces dispatch order (toxicity-tiering before disavow-tail-build). Code review catches "treat [15] as primary" regressions.

- **Augmenter status miscast as downgrade.** Inverse risk: a maintainer concludes "[15] is just an augmenter, why bother with it" and trims the kit or the per-link audit section. Mitigation: [15]'s output is a stand-alone deliverable (per-link team report section, client reference-frame paragraph, promoted `link-grades.json`). The augmenter relationship is only about [11]'s disavow consumption; everything else is unchanged. The promotion list in [14] explicitly includes `link-grades.json` so the artifact has a downstream-visible home.

- **Sponsored/UGC override drift across sub-issues.** The override originates here ([15]'s `low-sponsored-baseline` rule) but is enforced in [11]'s disavow builder. If either side regresses, the override silently fails. Mitigation: [11]'s subroutine reads the LinkGradeFinding's grade AND link_type fields and applies the exclusion before candidate-pool aggregation; tests in [13]'s `grade-sponsored-not-overflagged/` corpus fixture verify the override at the disavow output. Dual ownership requires dual coverage.

# Simpler Alternative

Skip the dedicated grader; have [11]'s disavow builder consume Ahrefs SS directly from the link rows when synthesising disavow rules. Rejected because:

- The grading produces evidence beyond disavow — the team report's per-link audit is itself a deliverable, separate from the disavow file.
- [12]'s renderer needs structured findings, not raw SS values, to produce per-link prose with citations.
- Mixing SS reading into disavow logic spreads vendor-signal interpretation across multiple subroutines instead of concentrating it in one auditable place.

A second simpler alternative: collapse the kit into one ahrefs-signal-reference.md file. Rejected for the same reason as [02]'s simpler alternative — runtime lookup by citation_key against a single file is fragile, and adding a future signal (say, "Ahrefs Power" or whatever they ship next) means appending to one big file.

A third simpler alternative: don't grade competitors, only the target. Rejected because [07]'s competitor benchmark needs comparable data; if we grade only the target, the benchmark cannot say "target's critical-tier link percentage is X, competitor median is Y."

# Checklist

**Research pass (planning step)**
- [ ] Pull Ahrefs Spam Score documentation. Capture verbatim methodology summary. Version pin (date + URL).
- [ ] Pull Ahrefs Link Type documentation. Capture categories.
- [ ] Pull Ahrefs Domain Rating documentation.
- [ ] Pull Ahrefs Page Traffic documentation.
- [ ] Pull Google Search Central documentation on `rel="sponsored"` / `rel="ugc"`.
- [ ] Cross-reference `kit/patent-reference/us-7603345.md`.

**Reference kit**
- [ ] `kit/ahrefs-signal-reference/INDEX.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-ss-spec.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-link-type-spec.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-dr-spec.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-traffic-spec.md`.
- [ ] `kit/ahrefs-signal-reference/ahrefs-ss-availability-note.md`.
- [ ] `kit/ahrefs-signal-reference/google-link-attributes.md`.

**Grader subroutine**
- [ ] `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md`.
- [ ] Grading rules documented with citation_chain.
- [ ] Sponsored/UGC baseline rule.
- [ ] Null-SS handling (ungraded grade).
- [ ] Evaluation order documented.
- [ ] Output: LinkGradeFinding[] + LinkGradeSummary.
- [ ] Runs on target and each competitor.

**Cross-reference back-edits**
- [ ] [04]: `csv-ingest-doctor` validates `raw/backlinks.csv`. Quota minimum accounts for backlinks pull.
- [ ] [05]: extended BacklinkPull shape and fixture (already applied 2026-04-29).
- [ ] [11]: `kit/disavow-rules/rules-adopted.md` carries the ss-critical rule as AUGMENTER (not primary). Disavow builder reads [16]'s toxic-links.csv as PRIMARY, this sub-issue's `LinkGradeFinding` (grade=critical) as AUGMENTER A, and [08]'s patent-source-topicality findings as AUGMENTER B (corroboration-required).
- [ ] [11]: sponsored/UGC override implemented as a hard exclusion before candidate-pool aggregation. Sponsored/UGC link with SS<30 (graded "low" here) excluded from disavow even if [16] classifies the anchor as Tier 1.
- [ ] [12]: team renderer adds per-link audit section with grades + sponsored/UGC subset; client renderer adds reference-frame paragraph. Both sections coexist with [16]'s 4-tier classification section under explicit labels.
- [ ] [13]: test corpus adds grade-clean, grade-critical-floor, grade-sponsored-not-overflagged, grade-ungraded fixtures. Validator confirms no invented SS values appear in any rendered report. The `grade-sponsored-not-overflagged/` fixture also exercises [11]'s override (sponsored link with [16] Tier 1 anchor pattern must NOT enter the disavow file).
- [ ] [14]: phase wiring adds `analysis/ahrefs-spam-signals` between source-topicality and disavow-tail-build (target + competitors dispatch). Promotion list adds `link-grades.json` as one of the nine canonical artifacts.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register `ahrefs-spam-signals`.

**Verification**
- [ ] Grader runs against [05]'s canonical fixture. Distribution matches seeded SS distribution.
- [ ] Sponsored/UGC sample (5+5 links, SS<15) graded "low," not flagged.
- [ ] Null-SS links produce "ungraded."
- [ ] Critical-tier rule (SS >= 70) fires on the 10 explicit toxic links seeded in [05]'s fixture.
- [ ] Aggregate counts match per-link findings.
- [ ] Disavow builder ([11]) consumes this output as AUGMENTER (not primary); critical-grade findings enter the candidate pool; high-grade requires corroboration; medium/ungraded do not enter.
- [ ] Sponsored/UGC override verified end-to-end: a synthetic sponsored link with SS<30 whose anchor lands in [16] Tier 1 must NOT appear in any disavow output file.
- [ ] Team report's per-link section renders correctly with sponsored/UGC subset visible.
- [ ] Team report's per-link section coexists with [16]'s 4-tier section, both labelled explicitly.
- [ ] Client report's reference-frame paragraph contains no percentage prescriptions.
- [ ] [13]'s grade-* fixtures pass/fail as expected.
- [ ] [13]'s vendor-signal-integrity validator pass: no invented SS values for null-SS links in any rendered report.
- [ ] [14]'s promotion list includes `link-grades.json` as one of the nine canonical artifacts.

**Sign-off prerequisites**
- [ ] Both consultants completed the research pass (verified by content of the kit).
- [ ] Both consultants agree the tier vocabulary, the sponsored/UGC baseline, and the null-SS handling.
- [ ] Both consultants agree the augmenter relationship to [11] (and that augmenter status is not a downgrade — this sub-issue's stand-alone deliverables remain).
- [ ] Both consultants agree the sponsored/UGC override flow (originated here, enforced in [11], tested in [13]).
- [ ] Both consultants agree the cross-reference back-edits are scoped correctly.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position lands a correct and serious field-real correction that my own independent position got wrong, and I concede it cleanly before naming where Codex's framing is still too soft.

**Concede 1 — `vendor_quality_metric` is fictional, `is_spam` is real.** Codex is right that Ahrefs does not publish a 0-100 "spam score" through `site-explorer/all-backlinks`. Repo evidence backs this up: `subroutines/data/ahrefs-backlinks-pull.md` selects `is_spam, domain_rating_source, url_rating_source, traffic, link_type, is_nofollow, is_ugc, is_sponsored, is_redirect` (and timestamps/snippets) — there is no numeric spam-score field in the API selection. `subroutines/data/csv-normalise.md` exposes `is_spam: boolean | null` as the first-class typed field and documents `spam_score_raw?: string` as optional CSV-only enrichment with aliases `Spam Score`, `SS`, `Spam Score (0-100)`. My independent position's `ahrefs_spam_score: { gte: 70 }` predicates were therefore citing nothing. The plan's `vendor_quality_metric` abstraction has the same problem one layer up. Synthesis must rename and reshape the rule contract around documented Ahrefs API fields. The new `LinkGradeFinding.link_summary` should expose `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `link_type`, `rel_attributes`, `is_redirect` directly — not a generic numeric.

**Concede 2 — kit rename, including the anti-folklore note.** `kit/ahrefs-signal-reference/` should be renamed around real signals: `ahrefs-is-spam-field.md`, `ahrefs-link-attributes.md`, `ahrefs-domain-rating.md`, `ahrefs-url-rating.md`, `ahrefs-traffic.md`, `google-link-attributes.md`. Codex's `ahrefs-no-spam-score-note.md` is the move I missed: future maintainers will see `spam_score_raw` columns in fixture CSVs and the CSV alias map, and without an explicit kit entry saying "Ahrefs does not publish a 0-100 spam score; this column is CSV-only enrichment, never an API-owned field," the folklore reintroduces itself. Adopt that file as a hard requirement, not optional.

**Concede 3 — target-scope-only critical into [11].** My independent position said [11] consumes critical-grade findings as AUGMENTER A but did not nail down the scope filter. Codex tightens it: [11] reads only `LinkGradeFinding[]` where `scope == "target" AND grade == "critical"`. Competitor-scope grades still get produced (the grader runs against target plus each competitor) and still flow into `link-grades.json` and [12]'s competitor comparison surface, but they cannot enter the disavow candidate pool. That's the correct boundary. Adopt it.

**Concede 4 — UR is a genuine signal upgrade.** Codex pulls `url_rating_source` (Ahrefs URL Rating, the per-page authority signal) into the rule set alongside DR. The API selection already returns it. My rule set used DR plus traffic but ignored UR. Adding UR catches multi-domain spam farms where DR is propped up by other inbound links but the page itself shows as zero-authority. The kit gets `ahrefs-url-rating.md` as a sibling to `ahrefs-domain-rating.md`.

**Push back 1 — `is_spam === true` alone is not enough for `critical`.** This is the most important fork. Codex floats `is_spam === true → critical` as the default rule, and only mentions corroboration as "if synthesis wants extra conservatism." That's the wrong default. Codex's own Risk #2 says exactly this: "If synthesis treats `is_spam === true` alone as sufficient for `critical`, the implementation plan should explicitly record why Ahrefs' known-spam-domain flag is strong enough." The honest answer is: it isn't. `is_spam` is a single bit emitted by Ahrefs' classifier; like any classifier output, it has a non-zero false-positive rate, and the seed's anti-folklore stance applies to vendor classifications too. The seed elevates vendor-published primary signals above SEO-blog folklore — it does not say "treat any single vendor classifier output as ground truth." Cumulative-signals reasoning is the discipline that prevents [15] from becoming a confidence-laundering channel for whatever Ahrefs decides `is_spam` means this quarter. Synthesis should make corroboration the default: `critical` requires `is_spam === true` AND at least one supporting weak-source signal (`url_rating_source < 10` OR `domain_rating_source < 10` OR `traffic == 0`). Single-signal `is_spam` lands at `high` instead, which routes through [11]'s "consider-disavow" path with [16] / [08] corroboration required. This costs nothing in real spam coverage (genuinely toxic domains will trip multiple signals; that's why they're toxic) and prevents [15] from over-firing on aggressive but legitimate growth profiles where Ahrefs has flagged a domain on incomplete signal.

**Push back 2 — `spam_score_raw` does not enter the default grader contract at all.** Codex's position leaves a small ambiguity here: the plan should "back-edit `data/csv-normalise` so `spam_score_raw` is documented as optional CSV enrichment, not an Ahrefs API-owned signal." Agreed. But the plan should also explicitly say that [15]'s grading rules do NOT read `spam_score_raw`, full stop. If an upload contains it, [12]'s team report can surface it under an explicit "User-supplied CSV enrichment (not Ahrefs API)" label so the analyst sees what was uploaded — but no rule predicate consumes it, no grade depends on it, and `link-grades.json` does not derive any field from it. This is what makes the field-real correction durable: a future maintainer cannot smuggle the 0-100 assumption back in by reading `spam_score_raw` from the row.

**Push back 3 — fix the upstream column-write bug in scope.** `ahrefs-backlinks-pull.md` line 65 writes `spam_score_raw` as a canonical CSV header even though line 64's API `select=` does not request a spam-score field. That is a live bug — the column will always be empty when written by the live API path, and only get values when CSV is uploaded by a user. Codex's checklist names this back-edit but routes it as a [05]/[04] concern. I agree it lives in [05]'s data subroutine, but [15]'s plan should make the back-edit a hard prerequisite rather than a soft "back-edit": [15] cannot land while a canonical CSV header exists on the API write path that the API never populates, because that's exactly the surface that grows folklore. The [15] checklist should block on the [05] back-edit removing `spam_score_raw` from the API-write canonical header set (it stays as a recognized alias in `csv-normalise` for CSV-only enrichment uploads).

**Push back 4 — sponsored/UGC override gets cleaner under the rename, do not lose it.** My independent position said sponsored/UGC links with low vendor-metric score grade `low` and are excluded from disavow as a hard override even when [16] flags the anchor. Codex agrees ("preserve sponsored/UGC non-overflagging") but does not state the override mechanism explicitly. Under the rename, the rule becomes cleaner: `(is_sponsored === true OR is_ugc === true) AND is_spam !== true → low`, and [11]'s disavow builder applies that as a hard exclusion before candidate-pool aggregation. The override is even more defensible now because it reads documented boolean fields directly, not a thresholded numeric. Synthesis must keep the override end-to-end: rule originates in [15], hard exclusion enforced in [11], fixture coverage in [13]'s `grade-sponsored-not-overflagged/`.

**Convergent — keep what already works.** The six-tier vocabulary (`clean / low / medium / high / critical / ungraded`) survives unchanged. The `ungraded` first-class grade for missing required Ahrefs fields survives unchanged. The augmenter-not-primary relationship to [11] (where [16]'s 4-tier `toxic-links.csv` is PRIMARY, [15]'s critical findings are AUGMENTER A, [08]'s patent-source-topicality is AUGMENTER B) survives unchanged. The dual-section [12] team report (Ahrefs grade vocabulary alongside [16]'s tier vocabulary, both labelled explicitly) survives unchanged. The promoted `link-grades.json` survives unchanged. None of these were challenged by Codex, and none should be re-litigated in synthesis.

**Net effect on the plan.** Synthesis rewrites the rule contract, the kit, and the `LinkGradeFinding.link_summary` shape around documented Ahrefs v3 fields; adds an anti-folklore kit entry; tightens [11]'s consumption to target-scope-critical only; promotes corroboration from optional to default for `critical`; bans `spam_score_raw` from the rule contract while keeping it readable as labelled CSV enrichment; and gates [15]'s landing on the [05] back-edit that removes `spam_score_raw` from the API-write canonical header set. The tier vocabulary, the `ungraded` semantics, the augmenter relationship, the sponsored/UGC override, and the dual-section [12] report all carry forward intact.

## Addendum Log

- 2026-04-29: Sub-issue created in response to user-flagged coverage gap. Initial independent planning position drafted from the parent seed and the [05] extension.
- 2026-04-29: Body propagated per QA audit. Position now carries six numbered points (added [15]/[16] complementarity with augmenter status, sponsored/UGC override survival, [12] dual-section coexistence); the trap section names a second trap (augmenter-status-misread-as-downgrade). Recommended Direction's Recommendation seeds section now explicitly states that [11] reads this output as AUGMENTER (not primary): critical-grade enters candidate pool; high-grade requires corroboration; medium/ungraded does not enter. Sponsored/UGC override flow documented end-to-end (originated here, enforced in [11], tested in [13]). Risks added augmenter-status-miscast-as-primary, augmenter-status-miscast-as-downgrade, and sponsored/UGC-override-drift. Cross-reference checklist for [11] / [12] / [13] / [14] all updated to reflect the augmenter relationship, the dual-section team report, the override fixture coverage, and the nine-artifact promotion list. Verification gained the augmenter-flow check and the sponsored/UGC-override end-to-end test. Sign-off prerequisites added the augmenter-relationship and sponsored/UGC-override consensus items.
- 2026-05-04: Rebuttal addendum written against Codex's independent planning position. Conceded the field-real correction (Ahrefs API does not publish a 0-100 spam score; rule contract reshapes around `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, link attributes), the kit rename including the anti-folklore `ahrefs-no-spam-score-note.md`, the target-scope-only critical filter for [11], and the addition of UR (`url_rating_source`) to the rule set. Pushed back on four points: (1) `is_spam === true` alone must NOT reach `critical` — corroboration with at least one of `url_rating_source < 10` / `domain_rating_source < 10` / `traffic == 0` is the default, single-signal `is_spam` lands at `high`; (2) `spam_score_raw` must be banned from rule predicates and `link-grades.json` derivations entirely, surfaced only as labelled CSV-enrichment in [12]'s team report; (3) the `ahrefs-backlinks-pull.md` upstream column-write bug (writes `spam_score_raw` to canonical CSV header without selecting it from the API) becomes a hard prerequisite back-edit on [05] that gates [15]'s landing; (4) the sponsored/UGC override gets cleaner under the rename as `(is_sponsored OR is_ugc) AND is_spam !== true → low` with hard exclusion enforced in [11]. Tier vocabulary, `ungraded` semantics, augmenter relationship to [11], and the dual-section [12] team report all carry forward intact.
