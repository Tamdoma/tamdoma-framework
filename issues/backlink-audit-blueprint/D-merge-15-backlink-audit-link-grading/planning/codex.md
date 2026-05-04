# Position

Codex supports adding [15] as a separate per-link vendor-signal grading layer, but the current planning brief needs one important correction before synthesis: the grader must not be built around a generic numeric `vendor_quality_metric` or any fixture-only "Spam Score" abstraction. Ahrefs' own help documentation says Ahrefs does not provide a predefined spam score. The live API documentation for `site-explorer/all-backlinks` instead exposes concrete fields such as `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `traffic_domain`, `link_type`, `is_nofollow`, `is_ugc`, `is_sponsored`, and `is_redirect`.

That changes the planning center of gravity. [15] should still grade each `BacklinkPull.links[]` row and emit `LinkGradeFinding[]` plus `LinkGradeSummary`, but its rule set should be boolean-and-corroboration based, not thresholded against a nonexistent 0-100 Ahrefs spam score. The plan's intent is right: [15] is an Ahrefs-owned evidence stream, [16] remains the primary disavow source, [08] remains the patent topicality augmenter, and [12] renders the evidence. The implementation contract just needs to name the actual Ahrefs fields and make unsupported vendor metrics impossible to render.

Repo evidence backs this concern. The current `data/ahrefs-backlinks-pull` subroutine selects real Ahrefs API v3 fields and still writes a `spam_score_raw` column that is not selected from the API. `data/csv-normalise` treats `spam_score_raw` as optional CSV enrichment via aliases such as `Spam Score` and `SS`. Validator and fixture surfaces already contain mock `ahrefs-signal-spam-score` entries. Those can be useful compatibility checks for uploaded CSVs, but they must not become the primary Ahrefs-owned field contract for [15].

The right planning direction is to keep the six-tier vocabulary:

- `clean`
- `low`
- `medium`
- `high`
- `critical`
- `ungraded`

But redefine the rules around documented signals:

- `is_spam === true` is the strongest Ahrefs-owned spam-domain signal.
- `domain_rating_source`, `url_rating_source`, `traffic`, and optionally `traffic_domain` are supporting source-quality signals.
- `is_ugc`, `is_sponsored`, `is_nofollow`, `is_redirect`, and `link_type` describe how the link exists and must prevent careless over-flagging.
- Missing core vendor fields produce `ungraded`, not guessed values.

The planning brief should also tighten the downstream boundary: [11] consumes only target-scope `LinkGradeFinding[]` where `grade == "critical"` as AUGMENTER A. Competitor-scope grades can still be produced for [12]'s comparison and [14]'s promoted `link-grades.json`, but competitor links must never enter disavow selection.

# Recommended Direction

Recommend approving [15] with a field-real rewrite of the rule contract before implementation planning.

The final planning synthesis should replace `vendor_quality_metric` with an explicit `ahrefs_signals` object, for example:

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
```

The `LinkGradeFinding.link_summary` should mirror those names instead of exposing `vendor_quality_metric`. If CSV mode includes a user-supplied `spam_score_raw`, it should live under an optional raw/enrichment area with a citation key that clearly says it is CSV-provided or fixture-provided, not Ahrefs API-owned. It should not drive the default Ahrefs grader unless the planning synthesis explicitly authorizes a separate non-Ahrefs source path.

Recommended first-pass rule posture:

- `critical`: `is_spam === true` plus target scope, with citation to Ahrefs' `is_spam` API field and disavow-rule kit constraints. If synthesis wants extra conservatism, require one supporting poor-source signal such as very low DR/UR or zero traffic.
- `high`: spam-domain signal absent, but multiple weak-source signals coincide on a live followed text or redirect link.
- `medium`: one weak-source signal on a followed link, or low authority plus no traffic without spam-domain confirmation.
- `low`: low-risk vendor observations, including properly marked sponsored/UGC links where `is_spam !== true`.
- `clean`: live followed/editorial-looking links with non-spam source signal, authority/traffic support, and no weak-source cluster.
- `ungraded`: required Ahrefs fields absent or unparseable after boundary normalization.

The reference kit should be renamed around real signal keys:

- `ahrefs-is-spam-field.md`
- `ahrefs-link-attributes.md`
- `ahrefs-domain-rating.md`
- `ahrefs-url-rating.md`
- `ahrefs-traffic.md`
- `google-link-attributes.md`
- `ahrefs-no-spam-score-note.md`

The `ahrefs-no-spam-score-note.md` file matters. It prevents future maintainers from reintroducing a 0-100 spam-score assumption after seeing legacy fixture labels.

# Risks

Highest risk: building around a nonexistent or non-Ahrefs numeric spam score. That would violate the user's primary-source constraint, make [12]'s rendered evidence look more authoritative than it is, and give [11] a brittle disavow augmenter.

Second risk: making `critical` too easy to reach. Disavow is a high-stakes output, and [15] is only an augmenter beside [16]'s patent-grounded primary classifier. If synthesis treats `is_spam === true` alone as sufficient for `critical`, the implementation plan should explicitly record why Ahrefs' known-spam-domain flag is strong enough and should verify the justification-gate banner behavior still applies through [11].

Third risk: over-flagging sponsored and UGC links. Google's link-attribute guidance supports treating sponsored and UGC attributes as relationship/context labels. They do not make a bad link good, but they do mean paid or user-generated placement is not spam by definition. The [15] rules should only escalate those links when other documented Ahrefs signals justify escalation.

Fourth risk: scope bleed into [16]. [16] owns patent-grounded four-tier toxicity classification and writes `raw/toxic-links.csv`. [15] should not classify anchor toxicity, token spam, Telegram patterns, or site-specific service/brand vocabulary. If [15] starts doing that, the renderer and disavow builder will receive duplicate opinions with different names.

Fifth risk: existing fixture residue. Several current fixtures and validator notes use `spam_score_raw` and `ahrefs-signal-spam-score`. Synthesis should require implementation to either migrate those fixtures to documented Ahrefs signals or cordon them off as explicit CSV-enrichment tests.

# Simpler Alternative

The simpler alternative is to drop [15] as a disavow augmenter and keep only a non-disavow Ahrefs evidence summary in [12]. That would avoid the hardest threshold decisions.

I do not recommend that alternative. The seed asks for vendor-source evidence, [14] already promotes `link-grades.json`, [11] already expects a critical-grade augmenter, and the Ahrefs API does expose a real `is_spam` field plus source-quality fields. The smaller safe path is not deleting [15]; it is narrowing [15] to documented Ahrefs signals and making the non-Ahrefs score path impossible to confuse with the primary contract.

# Checklist

- [ ] Rewrite `LinkGradeFinding.link_summary` around documented Ahrefs API v3 field names: `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `traffic_domain`, `link_type`, `rel_attributes`, `is_redirect`.
- [ ] Remove default-rule dependence on `vendor_quality_metric` unless synthesis maps it to one documented Ahrefs field.
- [ ] Add `ahrefs-no-spam-score-note.md` to `kit/ahrefs-signal-reference/`.
- [ ] Add reference entries for `is_spam`, DR, UR, page/domain traffic, link attributes, and Google sponsored/UGC guidance.
- [ ] Define `critical` so only target-scope findings can feed [11].
- [ ] Decide in synthesis whether `is_spam === true` alone is `critical` or whether it needs one supporting poor-source signal.
- [ ] Keep competitor-scope findings report-only and promoted in `link-grades.json`; do not feed them to disavow selection.
- [ ] Preserve `ungraded` for missing required vendor fields.
- [ ] Preserve sponsored/UGC non-overflagging: properly marked sponsored/UGC with `is_spam !== true` must not become `critical` from link type alone.
- [ ] Back-edit `data/ahrefs-backlinks-pull` so it does not promise a `spam_score_raw` value from an API response that did not select one.
- [ ] Back-edit `data/csv-normalise` so `spam_score_raw` is documented as optional CSV enrichment, not an Ahrefs API-owned signal.
- [ ] Back-edit source-citation fixtures that currently cite `ahrefs-signal-spam-score` as if it were authoritative Ahrefs documentation.
- [ ] Keep [15] out of [16]'s four-tier anchor classifier and [08]'s patent-source-topicality detector.
- [ ] Verify [12] renders both [15] grade vocabulary and [16] tier vocabulary without merging them.
- [ ] Verify [11] consumes only `LinkGradeFinding[]` with `scope == "target"` and `grade == "critical"`.
- [ ] Verify `link-grades.json` contains both findings and summaries and promotes through [14].
- [ ] Verify clean, high, critical, sponsored/UGC, and ungraded fixture profiles.
- [ ] Verify no rendered report contains an unsupported "Spam Score" or `SS` claim unless it is backed by an explicit source value and non-Ahrefs provenance.

## Rebuttal Addendum

Claude is right about the shape of the sub-issue and wrong about the vendor field at the center of it.

I agree with Claude on the durable architecture:

- [15] should remain a separate detector, not logic embedded inside [11].
- `kit/ahrefs-signal-reference/` should exist and should mirror the citation-key lookup style of the patent kit.
- Six grades, including `ungraded`, are the right output vocabulary.
- [15] and [16] should stay complementary: [16] is the primary patent-grounded disavow source; [15] is the Ahrefs vendor-signal augmenter and report evidence stream.
- [12] should render [15] grades and [16] tiers as separate labeled sections.
- `link-grades.json` should remain a promoted artifact through [14].

The disagreement is the premise that "Ahrefs SS" is a documented primary-source metric. Claude builds almost every concrete rule around `ahrefs_spam_score`, including `< 10`, `10-30`, `30-50`, `50-70`, and `>= 70` thresholds, plus kit files like `ahrefs-ss-spec.md` and `ahrefs-ss-availability-note.md`. That is not safe. Ahrefs' own current help article says Ahrefs does not provide a predefined spam score, and the current Ahrefs v3 `site-explorer/all-backlinks` documentation exposes `is_spam` as a boolean known-spam-domain indicator, not a 0-100 spam score. The local worktree reinforces the mismatch: `data/ahrefs-backlinks-pull` does not select any spam-score field from the API, while `csv-normalise` only preserves `spam_score_raw` as optional CSV/export enrichment.

So the synthesis should preserve Claude's structure while replacing Claude's SS-based rule set. The vendor kit should not be:

```text
ahrefs-ss-spec.md
ahrefs-ss-availability-note.md
SS distribution buckets
SS >= 70 critical floor
```

It should become:

```text
ahrefs-is-spam-field.md
ahrefs-no-spam-score-note.md
ahrefs-domain-rating.md
ahrefs-url-rating.md
ahrefs-traffic.md
ahrefs-link-attributes.md
google-link-attributes.md
```

That keeps the primary-source contract intact. It also gives [15] a better boundary: the grader consumes real fields already present in `BacklinkPull.links[]`, and any CSV-supplied `spam_score_raw` stays clearly marked as optional non-API enrichment.

I also disagree with Claude's proposed hard sponsored/UGC override as written. The user intent says the grader must not over-flag legitimate sponsored or UGC links; it does not say a sponsored or UGC rel attribute should nullify [16]'s primary patent-grounded Tier 1/2/3 classification. A blanket exclusion such as "sponsored link with SS < 30 is excluded even if [16] lands Tier 1" has two problems: it depends on the nonexistent SS field, and it lets a rel attribute override the primary disavow signal. The safer synthesis is a de-escalation rule, not a hard global veto:

- properly marked sponsored/UGC links should not become `critical` from link type alone;
- sponsored/UGC should appear in a dedicated analyst-review subset;
- [11] may require stronger corroboration before disavowing them;
- but [15] should not unilaterally suppress [16]'s target-scope primary toxicity evidence.

Claude's concern about over-disavowing is valid. The mechanism needs to be narrower.

One more point: Claude rejects target-only grading because competitor comparison benefits from comparable grades. I agree, with the boundary I already named: competitor-scope grades are report and benchmark evidence only. [11] must consume only target-scope `grade == "critical"` findings from [15]. That scope filter should be explicit in synthesis because the plan currently says the subroutine mirrors [08] and runs on target plus competitors.

My recommended merge path:

- Keep Claude's detector/kit/renderer/promotion architecture.
- Keep the six-grade vocabulary.
- Keep `ungraded`.
- Keep sponsored/UGC special handling.
- Replace every SS threshold and SS kit entry with documented Ahrefs v3 fields.
- Treat `is_spam === true` as the strongest Ahrefs-owned signal, then decide in synthesis whether it alone can produce `critical` or whether it needs one supporting weak-source signal.
- Treat `spam_score_raw` only as optional CSV enrichment unless the user explicitly authorizes a separate non-Ahrefs metric path.
- Replace Claude's hard sponsored/UGC override with a documented de-escalation/corroboration rule.
- Require [13] fixtures to catch invented rendered spam scores and to verify no competitor-scope [15] finding enters [11].

## Addendum Log

- 2026-05-04: Initial independent planning position written from `planning/plan.md`, live repo context, Ahrefs official API/help documentation, and Google Search Central link-attribute guidance. Main recommendation: keep [15], but replace the generic `vendor_quality_metric` / spam-score framing with documented Ahrefs fields before implementation planning.
- 2026-05-04: Rebuttal addendum written against Claude's independent planning position. Agreement: preserve [15]'s separate detector, kit, six grades, augmenter relationship, renderer surfaces, and promoted `link-grades.json`. Disagreement: replace Claude's Ahrefs SS / 0-100 threshold premise with documented Ahrefs v3 fields, and narrow the sponsored/UGC override into a de-escalation rule rather than a hard veto over [16].
