# Position

This sub-issue closes the seam between "we classify anchors into five buckets" ([06]) and "we ship a defensible disavow file" ([11]). The 4-tier toxicity classification from the portable methodology is what actually drives disavow decisions, and the original 15-issue series didn't have it as its own concern. The 5-bucket classification ([06]) is for the report's distribution table; the SS grading ([15]) is the vendor-signal tier; neither replaces the patent-grounded 4-tier classifier the methodology proves out.

The methodology is unusually concrete: it ships the working Python (`toxicity_report.py`) and the disavow build (`disavow_build.py`) verbatim. That's the single biggest reason this sub-issue exists at all. We have a working artifact; the framework's job is to encode its decisions, not to invent new ones. The four tiers are patent-bound. The free-text stripping algorithm is precise (URL → bare-domain → brand, in that exact order). The site-agnostic constants are enumerated (vendor tokens, Telegram patterns, generic anchors). The site-specific config is enumerated (DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS, cluster taxonomy). Codifying this is a translation problem more than a design problem.

I take three positions:

1. **Tier vocabulary stays "Tier 0/1/2/3", not severity labels.** Patent-bound tiers are categorical, not ordinal. Tier 3 is "direct spam" and tier 1 is "exact-match keyword surge"; both are toxic, but they trip different patents and the disavow rationale is different. Severity labels (info/low/medium/high/critical) belong to [08]'s patent detectors and [15]'s Ahrefs grader, where the output IS ordinal. Mixing the two vocabularies produces fuzzy renderer prose. The methodology uses "Tier N" verbatim — we keep it.

2. **Site config is per-target manifest, kit ships site-agnostic constants only.** The methodology's "Reusing for another site" section is explicit: DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS, and cluster taxonomy change per vertical. SPAM_VENDOR_TOKENS, TELEGRAM_PATTERNS, and GENERIC_ANCHORS do not. The split goes in the manifest schema, not the kit. The kit becomes a reusable artifact across every audit; the manifest is the analyst's per-target authoring surface.

3. **The 90-day window is the framework default; manifest can override.** User has explicitly specified 90 (quarterly cadence). The methodology's 60-day default is a project-specific choice. Encoding 90 as the framework default (with a per-target override) keeps the contract honest: the framework picks one number based on the user's stated cadence, and individual targets can override when their cadence differs. Hardcoding 60 because the methodology says so would be cargo culting.

The trap on this sub-issue is tier-1-vs-tier-2 ambiguity. Both tier 1 (exact-match service keyword) and tier 2 (concatenation of domain/brand + keyword) trip when an anchor contains a service keyword. Free-text stripping is the disambiguator: if URL/domain/brand survives stripping, the anchor is "domain + service" or "brand + service" → tier 2; if the residual is purely service text, → tier 1. Without free-text stripping, the classifier collapses tier 1 into tier 2 (because almost every seed-corpus anchor literally contained "fixture-service.test" or "sample service providers"). That's the classification crash the methodology fixes by stripping URLs before bare domains before brand variants — order matters because the brand regex would chew up half a URL otherwise.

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
provenance: harvested from fixture-service.test 2026-04 audit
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
Each token here was observed in the seed link corpus. Future additions should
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

- **Token list under-coverage.** The sample audit harvested tokens from one PBN cluster. A different vertical's PBN networks use different vendor names. Mitigation: `kit/spam-signals/spam-vendor-tokens.md` carries an explicit "extension contract" telling future audits to add new vendor names. The kit grows over time; the framework's effective coverage grows with each audit completed.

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
- [ ] Run subroutine against `kit/fixtures/canonical-pull/` with synthetic per-target manifest declaring serviceco vocabulary.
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

This responds to Codex's independent planning position only — not to any later Codex rebuttal.

Codex and I converge on the substance: [16] is a separate target-only row-level detector, four tiers stay verbatim, free-text stripping is consumed (not duplicated) from [06]'s library, evaluation order keeps Tier 3 first then Tier 2 before Tier 1, `target_site_tokens` and `toxicity_window_days` live in the per-target manifest, patent citations resolve through [02], and competitor-domain handling is target-link evidence rather than a competitor-pull dispatch. Where Codex pushes back, four points are correct on the evidence and one is worth refining rather than adopting wholesale.

**Conceded — repo layout. Codex wins.** I planned a `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` directory shape and parallel `kit/` paths at the repo root. The live framework actually places every analysis subroutine as a single markdown file under `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/<name>.md` with YAML frontmatter (verified against `disavow-tail-build.md`, `anchor-classification.md`, `ahrefs-spam-signals.md`, `patent-source-topicality.md`, etc.), and the kit lives under `.claude/skills/test-audit-backlink-portfolio/kit/` next to the existing `patent-reference/`, `disavow-rules/`, `fixtures/`, and `ahrefs-signal-reference/` directories. The synthesized plan must normalize to:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`
- `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/`
- `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/`

Anything else would silently break `meta-update-skill-subroutines` registration and discovery in the rest of the skill.

**Conceded — disavow authority contradiction. Codex wins, with stronger evidence than Codex cited.** My plan's "Integration with [11]" section says "anchor-pattern toxicity (Tier 1/2/3) is sufficient on its own; SS-critical alone is sufficient; topicality alone requires corroboration," while the 2026-05-04 addendum log entry asserts the opposite ("Tier 1 alone never writes disavow.txt, Tier 2/3 alone never writes disavow.txt"). Codex caught the textual contradiction. The live `analysis/disavow-tail-build.md` frontmatter settles it: `toxic_links_csv`, `link_grade_findings`, and `patent_findings` are all listed as required inputs — the framework already implements two-detector consensus, and the older "sufficient on its own" prose in my main body is stale wording the [15] addendum already superseded. The synthesized plan must rewrite "Integration with [11]" so Tier 1/2/3 rows enter the candidate pool, [11] remains the renderer, and same-root corroboration from at least one other detector family ([15] high/critical or [08] target-scope topicality) is required before any row renders into `disavow.txt`. Sponsored/UGC stays under [11]'s stricter override (Tier 2/3 or [08]; Tier 1 alone insufficient).

**Conceded — `toxic-links-summary.json` must be a deliverable, not addendum trivia.** I left it floating in the addendum log as a [10] consumer note while the deliverables block only defined `raw/toxic-links.csv` and `manifest.toxicity_summary`. Codex is right that this is a dangling cross-issue dependency. Add the artifact explicitly with a fixed schema so [10] can pin to a stable file rather than parsing a mutable manifest block:

```json
{
  "generated_at": "2026-05-04T12:00:00Z",
  "toxicity_window_days": 90,
  "total_in_window": 412,
  "by_tier": { "Tier 0": 287, "Tier 1": 64, "Tier 2": 48, "Tier 3": 13 },
  "by_cluster": { "Repair": 18, "Core Service (general)": 22, "...": 0 },
  "by_reason": { "exact-match keyword anchor": 64, "brand concatenated with service keyword": 31, "...": 0 }
}
```

`manifest.toxicity_summary` carries the same payload so the manifest block stays the single in-process source of truth and the JSON is a frozen file artifact. Both are written in the same pass.

**Conceded — off-window CSV behavior must be explicit. Picking the rule.** Codex correctly says my plan does not commit to whether off-window rows appear in `raw/toxic-links.csv` as Tier 0 or are excluded entirely. Choose excluded. The CSV is an analyst spot-check artifact and a [11] disavow-builder input; loading 100k off-window Tier 0 rows would defeat both purposes. The window filter applies before tier evaluation; off-window rows are not classified, do not appear in the CSV, and contribute zero to `by_tier`. `total_in_window` makes the truncation visible. The contract sentence to add: "The CSV contains in-window rows only; off-window rows are dropped at the window filter and never enter tier evaluation."

**Refined, not adopted — missing methodology source.** Codex correctly notes that `issues/fixture-service.test-toxic-link-methodology_2026-04-29.md` and `.spec/workspaces/seo/logs/toxicity_report.py` are not present in this worktree (I verified — `Glob **/fixture-service*` and `**/toxicity_report*` both return zero matches). Codex's recommendation is "restore the source artifact or formally supersede." The right call is the second: the planning brief itself becomes the canonical specification of the four tiers, the evaluation order, the free-text stripping order, and the token lists. The plan already restates the regex order (URL → bare-domain → brand), the four tier definitions, the patent bindings, and the harvested vendor token list verbatim from the original methodology. We do not depend on re-reading the source to verify implementation parity; we depend on the plan to be self-contained. The synthesized plan should record this superseding decision in the addendum log so future maintainers know the source artifact is intentionally not in the repo.

**Where Codex's framing is slightly off.** Codex's "documentation-first detector contract, not a new runtime implementation with broad plumbing" is already what my plan describes — the subroutine is a markdown contract that consumes [06]'s shared library, reads two kits, and writes one CSV plus one summary plus one manifest block. There is no new config machinery; `prep/target-resolution.md` already owns `target_site_tokens` and `toxicity_window_days` (Codex confirmed this). The framing implies my plan over-built; on the substance, both positions describe the same surface area.

**Net change for synthesis.** The synthesized `plan.md` should: (1) normalize all subroutine and kit paths to the live `.claude/skills/test-audit-backlink-portfolio/...` layout; (2) rewrite "Integration with [11]" to the two-detector consensus rule and remove the "sufficient on its own" wording; (3) promote `raw/toxic-links-summary.json` to a deliverable with the schema above and align it with `manifest.toxicity_summary`; (4) commit the off-window-excluded rule in the evaluation order; (5) record in the addendum log that the planning brief supersedes the missing methodology source. The tier vocabulary, free-text stripping consumption, manifest schema split, 90-day default, and competitor-domain target-only scope all stand unchanged.

## Addendum Log

- 2026-05-04: Rebuttal addendum written against Codex's independent planning position only. Conceded four points (repo layout normalization to `.claude/skills/test-audit-backlink-portfolio/...`, disavow authority two-detector consensus, `raw/toxic-links-summary.json` as a defined deliverable with schema, off-window rows excluded from CSV) and refined one (planning brief supersedes the missing legacy methodology source rather than blocking on restoration). Codex's rebuttal addendum was not read.
- 2026-04-29: Sub-issue created in response to user-provided methodology document. Initial independent planning position drafted from the methodology, the parent seed, the [05] extension, and the [15] relationship.
