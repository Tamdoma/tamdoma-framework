# Position

This sub-issue closes the seam between "we classify anchors into five buckets" ([06]) and "we ship a defensible disavow file" ([11]). The 4-tier toxicity classification from the Buffalo methodology is what actually drives disavow decisions, and the original 15-issue series didn't have it as its own concern. The 5-bucket classification ([06]) is for the report's distribution table; the SS grading ([15]) is the vendor-signal tier; neither replaces the patent-grounded 4-tier classifier the methodology proves out.

The methodology is unusually concrete: it ships the working Python (`toxicity_report.py`) and the disavow build (`disavow_build.py`) verbatim. That's the single biggest reason this sub-issue exists at all. We have a working artifact; the framework's job is to encode its decisions, not to invent new ones. The four tiers are patent-bound. The free-text stripping algorithm is precise (URL → bare-domain → brand, in that exact order). The site-agnostic constants are enumerated (vendor tokens, Telegram patterns, generic anchors). The site-specific config is enumerated (DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS, cluster taxonomy). Codifying this is a translation problem more than a design problem.

I take three positions:

1. **Tier vocabulary stays "Tier 0/1/2/3", not severity labels.** Patent-bound tiers are categorical, not ordinal. Tier 3 is "direct spam" and tier 1 is "exact-match keyword surge"; both are toxic, but they trip different patents and the disavow rationale is different. Severity labels (info/low/medium/high/critical) belong to [08]'s patent detectors and [15]'s Ahrefs grader, where the output IS ordinal. Mixing the two vocabularies produces fuzzy renderer prose. The methodology uses "Tier N" verbatim — we keep it.

2. **Site config is per-target manifest, kit ships site-agnostic constants only.** The methodology's "Reusing for another site" section is explicit: DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS, and cluster taxonomy change per vertical. SPAM_VENDOR_TOKENS, TELEGRAM_PATTERNS, and GENERIC_ANCHORS do not. The split goes in the manifest schema, not the kit. The kit becomes a reusable artifact across every audit; the manifest is the analyst's per-target authoring surface.

3. **The 90-day window is the framework default; manifest can override.** User has explicitly specified 90 (quarterly cadence). The methodology's 60-day default is a Buffalo-specific choice. Encoding 90 as the framework default (with a per-target override) keeps the contract honest: the framework picks one number based on the user's stated cadence, and individual targets can override when their cadence differs. Hardcoding 60 because the methodology says so would be cargo culting.

The trap on this sub-issue is tier-1-vs-tier-2 ambiguity. Both tier 1 (exact-match service keyword) and tier 2 (concatenation of domain/brand + keyword) trip when an anchor contains a service keyword. Free-text stripping is the disambiguator: if URL/domain/brand survives stripping, the anchor is "domain + service" or "brand + service" → tier 2; if the residual is purely service text, → tier 1. Without free-text stripping, the classifier collapses tier 1 into tier 2 (because almost every Buffalo PBN anchor literally contained "buffaloexterminators.com" or "buffalo exterminators"). That's the classification crash the methodology fixes by stripping URLs before bare domains before brand variants — order matters because the brand regex would chew up half a URL otherwise.

The trap-after-the-trap is reusing the same free-text stripping logic in [06]. Both classifiers need it. If [06] has its own implementation and [16] has its own, regex drift becomes a class of bugs nobody can debug because both implementations are subtly slightly different. The free-text stripping library belongs in [06] because [06] is the lower-level analysis pass; [16] consumes it. One implementation, one set of tests.

# Recommended Direction

**Phase 1 — Kit authoring.**

`kit/toxicity-rules/`:

```
kit/toxicity-rules/
  INDEX.md                  # tier_id → file path; patent_citation_keys per tier
  tier-0.md                 # clean residual class
  tier-1.md                 # exact-match keyword (us-8577893, us-8407231)
  tier-2.md                 # programmatic concatenation (us-8577893)
  tier-3.md                 # direct spam (us-7603345, us-10235423)
  EVALUATION-ORDER.md       # the deterministic order from the methodology
```

Each tier file uses the patent-kit schema:

```markdown
---
tier_id: tier-2
patent_citation_keys: [us-8577893]
description: Programmatic concatenation of [domain|brand] + [keyword] + [location].
---

## Mechanism summary
US 8,577,893 (Patterson and Haahr) describes a context-fingerprint pattern where
many surface-variant anchors collapse to a small number of identical fingerprints
when normalised. Programmatic concatenations of [domain|brand] + [keyword] +
[location] are the canonical example: every variant fingerprints identically
under URL stripping + brand stripping.

## Detection-pattern hooks
After free-text stripping (URL → bare-domain → brand):
- if has_domain AND has_service: "naked-URL concatenated with keyword"
- if has_brand AND has_service AND has_location: "brand concatenated with keyword and location"
- if has_brand AND has_service: "brand concatenated with service keyword"

## Caveats
A single concatenated anchor is not toxic. Tier 2 assignment is a per-link signal
that aggregates into the disavow decision in [11]. The patent's claim is
algorithmic discounting at the index level — not "Google penalises sites with
this pattern." Speculative-mapping flag in [02]'s us-8577893.md kit entry
applies and propagates here.

## Citation string
"(US 8,577,893 — Ranking based on reference contexts)"

## Source
kit/patent-reference/us-8577893.md
```

`kit/spam-signals/`:

```
kit/spam-signals/
  INDEX.md
  README.md
  spam-vendor-tokens.md     # SEO-vendor sales-blurb tokens (site-agnostic)
  telegram-patterns.md      # t.me/, telegram (site-agnostic)
  generic-anchors.md        # website, click here, locations (site-agnostic)
```

`spam-vendor-tokens.md`:

```markdown
---
kit_id: spam-vendor-tokens
scope: site-agnostic
provenance: harvested from buffaloexterminators.com 2026-04 audit
---

## Token list
- seoexpress.org
- buybacklinks.agency
- buyseolink.com
- rankva.com
- skylinkseo.com
- exlinko.com
- rankzly.com
- seonexi.com
- itxoft.com
- seoboost.agency
- fiverr
- premium seo backlinks
- guest post
- guest posting
- guest blogging
- dr/da/tf
- whitehat traffic
- backlinks tailored
- ahrefs dr
- monthly seo
- pbn
- off-page seo
- rank boost
- rankings, drive targeted organic
- professional guest posting
- advanced link building
- seo packages
- seo plan
- seo edge
- tailored for [target-domain]            # template; substitute target's domain at evaluation time

## Extension contract
Add new vendor names as they appear in audits. Do not remove tokens from this
list (false negatives are catastrophic; false positives are recoverable via the
analyst spot-check section in the team report).

## Token provenance
Each token here was observed in the Buffalo PBN cluster. Future additions should
record provenance (which audit / which cluster) inline.
```

**Phase 2 — Subroutine authoring.**

`subroutines/analysis/toxicity-tiering/SUBROUTINE.md`:

```yaml
---
subroutine_id: analysis/toxicity-tiering
phase: backlink-analysis
runs_in_modes: [ahrefs-api, user-csv]
runs_in_scope: target-only             # explicit: NOT competitors
depends_on:
  - data/csv-normalise (from [05])
  - libraries/free-text-stripping (from [06])
inputs:
  - source: BacklinkPull (in-memory)
  - source: per-target manifest
    keys: [target_site_tokens, toxicity_window_days]
  - kit: kit/toxicity-rules/INDEX.md
  - kit: kit/spam-signals/INDEX.md
outputs:
  - in-memory: ToxicLinkRow[]
  - filesystem: <run>/raw/toxic-links.csv
  - manifest: toxicity_summary { total_in_window, by_tier, by_cluster }
side_effects:
  - writes raw/toxic-links.csv
  - updates manifest.json toxicity_summary
failure_modes:
  - empty-window (continue, header-only CSV, summary.total_in_window: 0)
  - missing-target-site-tokens (block)
  - kit-resolution-miss (block)
  - free-text-stripping-library-missing (block)
---
```

**Output row shape** (`ToxicLinkRow`):

```typescript
interface ToxicLinkRow {
  link_id: string;             // from BacklinkRow
  tier: "Tier 0" | "Tier 1" | "Tier 2" | "Tier 3";
  reason: string;              // human-readable reason from the evaluation rule
  cluster: string | null;      // resolved cluster from per-target manifest's cluster_taxonomy
  anchor_text: string;
  referring_domain: string;
  referring_url: string;
  target_url: string;
  first_seen: string;
  last_seen: string;
  domain_rating: number;
  link_type: string;
  nofollow: boolean;
  ahrefs_is_spam: boolean;     // tie-breaker only; not tier-determining
  platform: string;
  page_type: string;
  patent_citation_keys: string[];   // resolved from kit at runtime, e.g. ["us-8577893", "us-8407231"]
}
```

**CSV column shape** (`raw/toxic-links.csv`):

```
Tier, Reason, Cluster, Anchor, Referring domain, Referring page URL, Target URL,
First seen, Last seen, DR, Type, Nofollow, Ahrefs Is spam, Platform, Page type
```

Note: `patent_citation_keys` is in the in-memory shape but NOT in the CSV. The CSV is for the analyst's spot-check; patent citations are resolved at render time by [12] from the in-memory shape. This keeps the CSV stable across patent-kit updates.

**Sort order:**

```python
tier_sort_order = {"Tier 1": 0, "Tier 2": 1, "Tier 3": 2, "Tier 0": 3}
rows.sort(key=lambda r: (tier_sort_order[r.tier], r.first_seen))
```

Tier 1 first because exact-match keyword surge is the strongest disavow signal; Tier 0 last because it's the residual class (analyst rarely needs to spot-check it).

**Phase 3 — Cross-reference back-edits.**

The cross-reference set is large but each edit is small:

| Sub-issue | Edit |
|---|---|
| [04] | Manifest gains `target_site_tokens` block + `toxicity_window_days` field (default 90). `target-resolution` accepts and writes them. |
| [06] | `libraries/free-text-stripping/` documented as canonical; [16] consumes it. |
| [11] | Disavow builder reads `raw/toxic-links.csv` as primary; [15]'s SS critical findings and [08]'s topicality findings are augmenters. Disavow rules adopt a tier-based rule with patent provenance. |
| [12] | Team renderer adds "Toxic-link audit (4-tier classification)" section. Client renderer's Recommended Actions section references disavow strategy. Both renderers resolve `patent_citation_keys` at render time. |
| [13] | Test corpus adds tier-0/1/2/3 + clean-pass fixtures. |
| [14] | Phase wiring inserts `analysis/toxicity-tiering` between `analysis/anchor-cluster-keywords` and `analysis/disavow-tail-build`. Promotion excludes `toxic-links.csv` (raw-folder only). |
| [15] | Relationship clarification: SS grades are augmenters to the toxicity CSV, not the primary disavow signal. |

# Risks

- **Free-text stripping library bug propagates.** If [06]'s library has a regex bug, both [06] and [16] fail. Mitigation: the library has its own test set in [06]; both consumers verify against the canonical fixture in their own subroutine tests; regression detected by either side surfaces the bug at the library level.

- **Token list under-coverage.** The Buffalo audit harvested tokens from one PBN cluster. A different vertical's PBN networks use different vendor names. Mitigation: `kit/spam-signals/spam-vendor-tokens.md` carries an explicit "extension contract" telling future audits to add new vendor names. The kit grows over time; the framework's effective coverage grows with each audit completed.

- **Manifest schema drift.** [04] is the schema owner. If [04]'s `target-resolution` is back-edited inconsistently with what [16] reads, runtime failure. Mitigation: the back-edit adds the schema fields at the same time [16] starts reading them; both are tracked in this plan's checklist.

- **CSV column order drift.** The output CSV's column order is a contract. Reorder breaks downstream consumers (analyst spreadsheets, [11]'s disavow builder). Mitigation: column order is enumerated in the SUBROUTINE.md and verified by a regression test that grep's the header row against the contract.

- **Window-filter scope.** The 90-day filter is on `first_seen`, not `last_seen`. A link first-seen 100 days ago that is still active does not enter the toxicity tiering. The methodology is explicit about this: "older PBN spawns of the same network sit in the export but are not in the disavow output unless they reappear inside the window." Mitigation: documented in the SUBROUTINE.md's caveat section so a future maintainer doesn't "fix" it.

- **Tier-0 false negatives are silent.** A clever adversary writing anchors that pass all four classifier checks lands in Tier 0 ("other") and is not flagged. Mitigation: this is the residual-class trade-off. The team report's audit table shows Tier 0 distribution; an analyst spot-checks anomalies. [13]'s test corpus includes a "should-have-been-tier-3 but slipped through" fixture so we know what classes of anchor we currently miss.

- **Per-target manifest drift across runs.** If an analyst tweaks `target_site_tokens` between runs, tier assignments shift, which then shows up as a [10] diff. Mitigation: [10]'s diff explicitly compares tier distributions; a manifest diff is also surfaced in the team report so the analyst can see config drift caused the shift.

- **Confusion with [06] 5-bucket distribution.** Renderer prose may conflate "exact-match bucket" (from [06]) with "Tier 1" (from [16]). They overlap but aren't identical: a Tier 2 row may be in [06]'s "exact-match" bucket because [06] doesn't strip free text. Mitigation: [12]'s renderer documentation explicitly labels which classification produced which table; the team report shows both and explains the difference; the client report only shows the toxicity tiering (4-tier) plus the simpler distribution counts.

- **Sponsored/UGC links graded by tier**. The methodology's classifier is anchor-pattern driven and does not consider link_type. A legitimate sponsored link with a service-keyword anchor lands in Tier 1. Mitigation: the team report's tier-1 evidence table preserves `link_type` so the analyst sees that some Tier 1 rows are sponsored. [11]'s disavow builder respects [15]'s sponsored/UGC baseline as an override: a link that is sponsored AND SS<30 is not added to the disavow set even if it landed in a Tier 1 anchor pattern. This is the rule that prevents Mueller's "spammers want you to waste time" failure mode where benign sponsored content with keyword anchors gets disavowed.

# Simpler Alternative

Skip the dedicated [16] sub-issue; extend [06] to emit both 5-bucket distribution AND 4-tier toxicity from the same classifier. Rejected because:

- The 5-bucket and 4-tier classifications have different evaluation orders and different patent groundings. Forcing them through one classifier produces a hairball.
- [06]'s output is `ClassifiedAnchor[]`, not `ToxicLinkRow[]`. The shape difference is non-trivial: tiering operates per-link (via `BacklinkPull.links`), classification operates per-anchor (`BacklinkPull.anchors`).
- The methodology's `toxicity_report.py` is a per-link script, not a per-anchor script. Cramming it into [06] requires re-architecting [06] around per-link instead of per-anchor.

A second simpler alternative: skip the kit, hardcode tier definitions in the subroutine. Rejected because tier definitions are patent-bound, and the seed's primary-source contract demands citations resolve through a kit. Hardcoded definitions would be folklore by definition.

A third simpler alternative: site-specific tokens (DOMAIN_TOKENS, etc.) ship in the kit, not in the manifest. Rejected because the methodology explicitly states these change per vertical, and the framework's reusability promise depends on them being authoring-surface, not framework-surface.

A fourth simpler alternative: include the toxicity tiering in the per-link grader in [15]. Rejected because the two classifiers have different inputs (anchor pattern vs vendor signal), different outputs (categorical tier vs ordinal grade), and different consumers (disavow vs report-evidence). They're complementary; mashing them together produces a 12-rule classifier that nobody can audit.

# Checklist

**Toxicity-rules kit**
- [ ] `kit/toxicity-rules/INDEX.md` with tier_id → file path mapping and patent citation_keys.
- [ ] `kit/toxicity-rules/tier-0.md` — clean residual.
- [ ] `kit/toxicity-rules/tier-1.md` — exact-match keyword (us-8577893, us-8407231).
- [ ] `kit/toxicity-rules/tier-2.md` — programmatic concatenation (us-8577893).
- [ ] `kit/toxicity-rules/tier-3.md` — direct spam (us-7603345, us-10235423).
- [ ] `kit/toxicity-rules/EVALUATION-ORDER.md` with deterministic ordering and worked examples.
- [ ] All patent citation_keys resolve through `kit/patent-reference/INDEX.md` ([02]).
- [ ] Speculative-mapping flags propagate from [02] entries (us-8577893's flag).

**Spam-signals kit**
- [ ] `kit/spam-signals/INDEX.md`.
- [ ] `kit/spam-signals/README.md` — composition, scope, "site-agnostic" boundary.
- [ ] `kit/spam-signals/spam-vendor-tokens.md` with token list, provenance, extension contract.
- [ ] `kit/spam-signals/telegram-patterns.md`.
- [ ] `kit/spam-signals/generic-anchors.md`.
- [ ] No site-specific tokens (DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS, cluster taxonomy) in the kit.

**Toxicity-tiering subroutine**
- [ ] `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` — frontmatter contract.
- [ ] Free-text stripping consumed from [06]'s library; no duplicate regex.
- [ ] Tier rules consumed from `kit/toxicity-rules/`.
- [ ] Site-agnostic constants consumed from `kit/spam-signals/`.
- [ ] Per-target tokens read from `manifest.target_site_tokens`.
- [ ] First-seen filter respects `manifest.toxicity_window_days` (default 90).
- [ ] Output: `ToxicLinkRow[]` and `raw/toxic-links.csv` and `manifest.toxicity_summary`.
- [ ] CSV column order fixed and documented.
- [ ] Sort order: Tier 1 → Tier 2 → Tier 3 → Tier 0, then by First seen ascending.
- [ ] Target-only scope; explicit guard against competitor pulls.
- [ ] Empty-window emits header-only CSV; does not block.
- [ ] Missing `target_site_tokens` blocks with structured failure.

**Cross-reference back-edits**
- [ ] [04]: `target-resolution` writes `target_site_tokens` and `toxicity_window_days`. Justification gate is an independent addendum, not part of [16].
- [ ] [06]: `libraries/free-text-stripping/` is the canonical implementation, documented and consumed by [16].
- [ ] [11]: disavow builder reads `raw/toxic-links.csv` as primary; rules-adopted.md adopts the tier-based rule.
- [ ] [12]: team renderer adds toxic-link audit section; client renderer's Recommended Actions references disavow.
- [ ] [13]: test corpus adds tier-0/1/2/3 + clean-pass fixtures.
- [ ] [14]: phase wiring inserts `analysis/toxicity-tiering` before `analysis/disavow-tail-build`. Promotion excludes `toxic-links.csv`.
- [ ] [15]: relationship clarification (augmenter, not primary).

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/toxicity-tiering`.

**Verification**
- [ ] Run subroutine against `kit/fixtures/canonical-pull/` with synthetic per-target manifest declaring pestpro vocabulary.
- [ ] Tier distribution matches seeded fixture composition.
- [ ] Tier 1 fires on exact-match keyword anchors.
- [ ] Tier 2 fires on `domain + service` and `brand + service [+ location]`.
- [ ] Tier 3 fires on Telegram, vendor blurbs, competitor-domain anchors, body scrapes.
- [ ] Tier 0 catches branded, naked URL, generic, fallthrough.
- [ ] First-seen filter excludes off-window rows (test with a row first-seen 100 days ago when window is 90).
- [ ] `raw/toxic-links.csv` written with the fixed column order.
- [ ] Sort order verified.
- [ ] `manifest.toxicity_summary` populated with counts.
- [ ] Empty window emits header-only CSV; does not block.
- [ ] Missing `target_site_tokens` blocks.
- [ ] Free-text stripping uses [06]'s library; no duplicate regex.
- [ ] Synthetic plumbing extension test: change `target_site_tokens` to plumbing vocabulary; cluster mapping and tier assignments shift accordingly without code change.
- [ ] Sponsored/UGC links from the fixture: any sponsored link with a service-keyword anchor lands in Tier 1 by anchor pattern; the disavow builder ([11]) excludes them via [15]'s sponsored/UGC baseline override.
- [ ] Patent citation_keys resolve at runtime through [02]'s INDEX.md.

**Sign-off prerequisites**
- [ ] Both consultants agree the tier definitions and patent bindings.
- [ ] Both consultants agree the kit composition (toxicity-rules + spam-signals).
- [ ] Both consultants agree the per-target manifest schema.
- [ ] Both consultants agree the CSV column shape.
- [ ] Both consultants agree the integration shape with [11].
- [ ] User approves before I-draft.

## Rebuttal Addendum

Pending Codex's independent position. Codex must read the methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`) and the parent seed and form an independent position on tier definitions, kit composition, and integration with [11]. Codex's pass should also independently verify the free-text stripping algorithm's regex order against the methodology's Python implementation.

## Addendum Log

- 2026-04-29: Sub-issue created in response to user-provided methodology document. Initial independent planning position drafted from the methodology, the parent seed, the [05] extension, and the [15] relationship.
