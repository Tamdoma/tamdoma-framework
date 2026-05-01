# Position

The data-pulls layer is where the dual-source promise either holds or collapses. The seed is explicit: every downstream subroutine reads "one canonical shape." That promise survives only if `csv-normalise` is the single convergence point, and only if the fixtures shipped here are realistic enough that [06] through [13] can plan offline without anyone needing a live API key.

I take three positions:

1. **`csv-normalise` is one subroutine, not three.** Reading all three CSVs (anchors, referring-domains, backlinks) and emitting one `BacklinkPull` object means every consumer downstream depends on a single produce step. Splitting it (one subroutine per CSV) forces every consumer to invoke all three and assemble the shape themselves, which scatters the contract across the analysis tree.

2. **Column-name aliasing is mandatory in `csv-normalise`.** Ahrefs has shifted export column names across product versions (`Backlink URL` vs `Referring Page URL`, `DR` vs `Domain Rating`). The Backlinks export adds more drift surface (`SS` vs `Spam Score`, `Type` vs `Link Type`). The validator pattern is: maintain a small alias map; on read, resolve any known alias to the canonical name; hard-fail only on truly missing columns. This is the correct level of strictness — strict enough to catch malformed exports, lenient enough to survive Ahrefs schema drift without a code change for every version.

3. **The fixture set is one realistic profile that touches every detector pattern at low intensity.** Not five separate fixtures. Not a "happy-path" fixture and a "broken" fixture in this sub-issue. The known-bad and known-good test corpus belongs to [13]; here we ship one canonical pull that exercises each of the patterns [08] and [15] need to detect, so that downstream sub-issues can develop against it without the test-corpus complexity. Three branded clusters, one surge cluster, one context-fingerprint cluster, one off-topic cluster, one editorial cluster — packaged into 200 anchor rows + 250 link rows that look like a real Ahrefs export, with the link rows carrying SS distributions that match the cluster's known toxicity.

The trap on this sub-issue is treating fixtures as throwaway. They aren't — every later sub-issue's planning depends on them. If the fixture's surge cluster has the wrong first_seen distribution, [08]'s planner gets the wrong intuition about thresholds. Fixture composition deserves the same care as a test specification.

# Recommended Direction

**`BacklinkPull` shape** (the contract every downstream subroutine binds to):

```typescript
interface BacklinkPull {
  manifest: {
    run_id: string;
    site_slug: string;
    target_url: string;
    pulled_at: string;        // ISO timestamp
    input_source: "ahrefs-api" | "user-csv";
    quota_cost: number | null;     // null in CSV mode
    competitor_slug?: string;      // present only in competitor pulls
  };
  anchors: AnchorRow[];
  referring_domains: ReferringDomainRow[];
  links: BacklinkRow[];            // per-link records — substrate for [15]
}

interface AnchorRow {
  anchor_text: string;
  referring_url: string;
  referring_domain: string;
  target_url: string;
  first_seen: string;
  last_seen: string;
  domain_rating: number;
  url_rating: number;
  extra: Record<string, string>;
}

interface ReferringDomainRow {
  domain: string;
  domain_rating: number;
  backlinks_count: number;
  first_seen: string;
  last_seen: string;
  extra: Record<string, string>;
}

interface BacklinkRow {
  link_id: string;                       // hash of (source_url + target_url + anchor_text)
  source_url: string;
  source_domain: string;
  target_url: string;
  anchor_text: string;
  link_type: "dofollow" | "nofollow" | "ugc" | "sponsored" | "redirect";
  ahrefs_spam_score: number | null;      // Ahrefs SS, 0-100; null when not reported
  domain_rating: number;
  url_rating: number;
  source_traffic: number | null;         // estimated organic traffic to source page
  first_seen: string;
  last_seen: string;
  link_status: "live" | "lost" | "broken" | string;
  surrounding_text?: string;             // optional; depends on Ahrefs export
  extra: Record<string, string>;
}
```

The `extra` field is the escape hatch for any Ahrefs column we don't explicitly model. Preserving them means future analysis subroutines can reach into `extra` for newly-needed fields without renormalising the schema.

**Column-name alias map** (lives in `csv-normalise/SUBROUTINE.md`):

```yaml
canonical_to_aliases:
  # shared across exports
  anchor_text: [Anchor, "Anchor Text"]
  referring_url: ["Backlink URL", "Referring Page URL", URL]
  referring_domain: ["Referring Domain", Domain]
  target_url: ["Target URL", Target]
  first_seen: ["First Seen"]
  last_seen: ["Last Seen", "Last Check"]
  domain_rating: [DR, "Domain Rating"]
  url_rating: [UR, "URL Rating"]
  # backlinks-export-specific
  source_url: ["Referring Page URL", "Source URL", URL]
  source_domain: ["Referring Domain", "Source Domain", Domain]
  link_type: ["Link Type", Type, "Type Of Link"]
  ahrefs_spam_score: ["Spam Score", SS, "Spam Score (0-100)"]
  source_traffic: ["Page Traffic", Traffic, "Source Traffic"]
  link_status: ["Status", "Link Status"]
  surrounding_text: ["Anchor Surrounding", "Surrounding Text", "Link Surrounding"]
```

On read: scan headers, resolve any matching alias to canonical, hard-fail on any truly missing canonical column.

**Fixture composition** (`kit/fixtures/canonical-pull/`):

```
manifest.json
  site_slug: "fixture-pestpro.test"
  target_url: "https://fixture-pestpro.test/"
  pulled_at: "2026-04-29T12:00:00Z"
  input_source: "user-csv"
  quota_cost: null

raw/anchors.csv
  ~200 rows split by cluster:
  - 80 branded ("Pest Pro", "PestPro", "PestPro pest control", varied DR 20-70)
  - 30 exact-match service ("pest control", "exterminator", "bed bug treatment", varied DR 30-50)
  - 25 naked URL ("pestpro.test", "https://pestpro.test/", varied DR 25-65)
  - 20 generic ("click here", "read more", "this article")
  - 50 surge cluster (first_seen all within 2026-03-15 / 2026-03-22, all DR < 30, varied anchor text)
  - 30 context-fingerprint cluster (rare-word permutations like "pest control services New York City reliable")
  - 15 off-topic cluster (anchors on a domain about cooking, target URL is the pest control page)
  - 50 clean editorial (varied first_seen, varied DR, anchors that read like real citations)

raw/referring-domains.csv
  Corresponding rows for each unique referring_domain in anchors.csv.

raw/backlinks.csv
  ~250 per-link rows. Each anchor row has at least one corresponding link row,
  with extras seeded for [15]'s graders:
  - 80 branded baseline links: SS 0-10, mostly dofollow, source_traffic 100-50000.
  - 30 exact-match links: SS 0-15, dofollow, source_traffic varied.
  - 25 naked URL links: SS 0-10, dofollow, source_traffic 50-10000.
  - 20 generic links: SS 5-25, mixed dofollow/nofollow.
  - 50 surge cluster links: SS 25-45, dofollow on sub-DR-30 sources, source_traffic <500.
  - 30 context-fingerprint links: SS 35-65, dofollow, source_traffic <100.
  - 15 off-topic links: SS 50-80, dofollow on sub-DR-15 sources, source_traffic <50.
  - 10 explicit toxic links: SS 80-100, dofollow on DR<10 sources (high toxicity floor).
  - 5 sponsored examples: SS 0-15, link_type="sponsored" (testing [15] does not over-flag legitimate sponsored).
  - 5 UGC examples: SS 0-15, link_type="ugc" (same).

  Each link row carries surrounding_text where it makes sense (rare-token cluster
  uses crafted surrounding text so [08]'s context-fingerprint detector trips).
```

`kit/fixtures/README.md` enumerates the clusters and which detector pattern each one is meant to trip, so [08], [13], and [15]'s planners can rely on it.

**Subroutine order in API mode:**

```
backlink-pull phase start
  → data/ahrefs-anchors-pull
  → data/ahrefs-referring-domains-pull
  → data/ahrefs-backlinks-pull
  → data/csv-normalise (reads the just-written CSVs, produces BacklinkPull with all three arrays)
backlink-pull phase end
```

**Subroutine order in CSV mode:**

```
backlink-pull phase start
  → data/csv-normalise (reads user-supplied CSVs, produces BacklinkPull)
backlink-pull phase end
```

Identical downstream from `csv-normalise` onward. The user supplies anchors.csv, referring-domains.csv, AND backlinks.csv in CSV mode; csv-ingest-doctor in [04] validates all three.

# Risks

- **In-memory shape leakage.** If `csv-normalise` exposes raw rows alongside `BacklinkPull`, downstream subroutines might bind to the raw shape. Mitigation: contract documents `BacklinkPull` as the only output; raw CSV reads are an internal detail.

- **Alias map staleness.** Ahrefs adds or renames columns; the alias map needs maintenance. Mitigation: when `csv-normalise` hits an unknown header, log it to `manifest.json` under `unknown_headers` so future maintainers can extend the alias map. Don't fail on unknown — preserve under `extra`.

- **Quota cost reporting.** Ahrefs quota costs vary by endpoint. If the doctor in [04] reads quota balance and the pull subroutines don't honestly report cost, the manifest's quota accounting drifts. Mitigation: each pull subroutine records its actual quota cost from the API response, not an estimate.

- **Fixture not realistic.** If the canonical fixture's surge cluster has 50 anchors all from one referring_domain, [08]'s detector won't trigger because the surge detection is per-domain-narrowness. The fixture has to model the seeded patterns realistically. Mitigation: the seeded clusters are spread across multiple referring_domains; the surge cluster has 50 anchors from ~25 referring_domains all first-seen in a narrow window.

- **Fixture data accidentally real.** Use `.test` TLD for the synthetic site, fictitious referring_domain names. Mitigation: a verification step grep's the fixture for known real domains before commit.

- **Round-trip breakage.** If `ahrefs-anchors-pull` writes a CSV that `csv-normalise` cannot read, the dual-source contract is broken at the seam. Mitigation: a verification test reads the API-mode-written CSV through `csv-normalise` and confirms the resulting `BacklinkPull` is well-formed.

# Simpler Alternative

Two parallel pipelines — one for API, one for CSV — with no shared normalisation. Rejected because every analysis subroutine ([06] through [11]) would have to dispatch on `input_source` and read different shapes, which spreads the source-awareness across the entire analysis tree. The seed's "source-agnostic downstream" requirement falls.

A second simpler alternative: skip fixtures, plan against the live Buffalo export. Rejected because the Buffalo export is real customer data; baking it into the kit would either embed PII-adjacent data into the framework or force later sub-issues to plan against ad-hoc data. The fixture is the integrity layer.

# Checklist

**Reference acquisition**
- [ ] Read existing Buffalo anchor CSV. Capture column set verbatim.
- [ ] Capture Ahrefs `anchors-by-subdomain` endpoint contract from API docs.
- [ ] Capture Ahrefs referring-domains endpoint contract.

**Subroutines**
- [ ] `subroutines/data/ahrefs-anchors-pull/SUBROUTINE.md` — endpoint, auth, output path, quota cost reporting.
- [ ] `subroutines/data/ahrefs-referring-domains-pull/SUBROUTINE.md` — endpoint, output path, quota cost.
- [ ] `subroutines/data/ahrefs-backlinks-pull/SUBROUTINE.md` — Ahrefs Backlinks endpoint, per-link fields including SS, link_type, source_traffic, surrounding_text. Output path raw/backlinks.csv. Quota cost recorded.
- [ ] `subroutines/data/csv-normalise/SUBROUTINE.md` — alias map covering all three CSVs, full `BacklinkPull` shape with `links` array, `extra` field, `unknown_headers` logging.

**Fixtures**
- [ ] `kit/fixtures/canonical-pull/manifest.json` — synthetic site slug `.test` TLD, fake timestamp.
- [ ] `kit/fixtures/canonical-pull/raw/anchors.csv` — ~200 rows split into the eight clusters listed above.
- [ ] `kit/fixtures/canonical-pull/raw/referring-domains.csv` — corresponding rows, varied DR.
- [ ] `kit/fixtures/canonical-pull/raw/backlinks.csv` — ~250 per-link rows with seeded SS distributions and link_type variation.
- [ ] `kit/fixtures/README.md` — cluster enumeration, which detector pattern each one trips, including [15]'s SS-based grading expectations.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register all four subroutines.

**Verification**
- [ ] Round-trip: API-mode-written CSVs (anchors, referring-domains, backlinks) → `csv-normalise` → `BacklinkPull` is well-formed with all three arrays populated.
- [ ] CSV mode: fixture CSVs → `csv-normalise` → `BacklinkPull` matches expected shape.
- [ ] Missing canonical column → hard-fail with clear message.
- [ ] Unknown header → preserved under `extra` and logged to `manifest.unknown_headers`.
- [ ] Fixture grep'd for real domain names. None present.
- [ ] Quota cost recorded in manifest after API pulls and accumulates across the three.
- [ ] `links[*].ahrefs_spam_score` is parsed as number-or-null (not string) so [15]'s grader can do numeric comparisons.
- [ ] `links[*].link_type` enum values resolve correctly across Ahrefs export variants.

**Sign-off prerequisites**
- [ ] Both consultants agree the `BacklinkPull` shape, the alias map, the fixture composition.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position is right on the contract details I got wrong, and the rebuttal would be dishonest if it pretended otherwise. The corrections are mostly factual: they're about what the Ahrefs v3 API actually returns and what's already landed in [04]. Where my position holds is the workflow shape and the fixture realism principle. I take the corrections, defend the principle, and add one push-back on framing.

**On the anchor row conflation — concede.** I labeled a per-link row `AnchorRow` and gave it `referring_url`, `referring_domain`, `target_url`. Codex is correct that the Ahrefs anchors endpoint is aggregate by anchor text — `links_to_target`, `refdomains`, `refpages`, `dofollow_links`, plus per-anchor first/last seen and a `top_domain_rating`. There is no single `referring_url` for an anchor that has 200 referring pages behind it. My shape forces the puller to either pick one URL arbitrarily or duplicate rows to one-per-link, both of which corrupt the contract. Rename to `AnchorSummaryRow`, drop `referring_url`/`target_url`, add the aggregate fields. Per-link source/target URLs live on `BacklinkRow` only.

**On the endpoint names — concede.** `anchors-by-subdomain` was carried forward from the seed as if it were the v3 endpoint name. It isn't. The real endpoints are `/site-explorer/anchors` (with `mode=subdomains` as one of several mode values), `/site-explorer/refdomains`, and `/site-explorer/all-backlinks`. The pull subroutines name the real endpoints. The reference-acquisition checklist item updates to "Capture Ahrefs v3 `/site-explorer/anchors` endpoint contract."

**On `ahrefs_spam_score` — concede the core, keep the enrichment.** Making numeric SS a core required field on `BacklinkRow` is wrong if the v3 API exposes only `is_spam: boolean`. A normaliser that demands a 0-100 number will either reject valid API responses or write `null` everywhere, and [15] cannot grade on a field that's null half the time. The correct shape is `is_spam: boolean | null` as the core API-backed signal, with `spam_score_raw?: string` (or similar) as optional enrichment for CSV-export users whose product UI exposes the numeric column. This is a strictly better contract than mine — and importantly, it doesn't weaken [15]'s grading. [15] grades on the union of `is_spam`, DR/UR, source traffic, link attributes, and topicality; that's a more robust signal than a single SS number anyway. The fixture's SS bands need reframing: instead of "surge cluster: SS 25-45," it becomes "surge cluster: `is_spam=false`, DR<30, source_traffic<500, dofollow" — the toxicity is encoded in the supporting evidence rather than in a single invented number. The clusters still trip the same downstream patterns; the substrate is just honest about what the API returns.

**On `link_type` vs rel attributes — concede.** Ahrefs v3 splits these axes: `link_type` is the kind (`text`, `image`, `redirect`, `frame`, `canonical`, `alternate`, `rss`, `form`), and `is_nofollow`/`is_ugc`/`is_sponsored`/`is_redirect` are independent booleans. A `text` link can be both `nofollow` and `sponsored`; my enum cannot represent that. The shape becomes:

```typescript
link_type: "text" | "image" | "redirect" | "frame" | "canonical" | "alternate" | "rss" | "form" | string;
rel_attributes: {
  nofollow: boolean;
  ugc: boolean;
  sponsored: boolean;
};
is_redirect: boolean;
```

This costs nothing in complexity and preserves real evidence. [15]'s sponsored/UGC over-flagging guard works on `rel_attributes.sponsored` and `rel_attributes.ugc` directly.

**On alignment with [04]'s prep doctor — concede with a sharper framing.** I built an alias map keyed on CSV-export header strings (`"Backlink URL"`, `"Spam Score"`). Codex points at `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`, which has already landed and requires API field names (`url_from`, `url_to`, `anchor`, `domain_rating_source`, `is_dofollow`). If `csv-normalise` aliases `"Backlink URL"` to a different canonical than the doctor's `url_from`, we've created a phase-boundary mismatch where the doctor approves a bundle the normaliser rejects, or vice versa. The fix is mechanical: canonical names are the Ahrefs v3 API field names (so the doctor and the normaliser share the same required set); aliases include the CSV-export header strings users will actually have. The alias-map mechanism survives, just with the canonical names anchored on API truth. Add a regression test asserting the doctor's required-set and the normaliser's required-set don't drift — that's the right kind of test for this seam.

**On the fixture location — concede.** Repo-root `kit/fixtures/` was wrong. Skill kits live at `.claude/skills/<skill>/kit/`, and [13]/[16] will look under the skill's own kit. Move to `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`.

**Where I push back — fixture realism is still the principle, not the byproduct.** Codex's rebuttal frames fixture composition mostly as "doing two jobs: offline data plus seeded patterns," with the implication that we just need enough rows. That underplays it. The fixture is the calibration substrate: if the surge cluster's per-domain narrowness is wrong, [08]'s threshold intuition is wrong; if the context-fingerprint cluster's surrounding-text overlap is too obvious, [08]'s detector tunes loose; if the off-topic cluster's referring domains are not actually off-topic relative to the synthetic target's vocabulary, [10]/[11]'s topicality scoring gets calibrated against noise. The seeded distributions matter — we just calibrate them on `is_spam` plus DR plus traffic plus rel-attributes plus first-seen narrowness instead of on an invented SS number. The principle holds; the encoding changes.

**Where I extend Codex's `extra` framing.** Codex says preserve unknowns under `extra` keyed by source file and row type. Yes — and add the `manifest.unknown_headers` log so the alias map's staleness is visible without grepping every row's `extra`. Both mechanisms together: `extra` keeps the data, `unknown_headers` flags the drift.

**Net rebuttal.** Five contract corrections (`AnchorSummaryRow`, endpoint names, `is_spam` over numeric SS, `link_type` + `rel_attributes` split, alias-map canonical = API names) and one location move. The workflow shape from my independent position — single `csv-normalise`, alias map at the boundary, one canonical fixture, round-trip verification, `extra` escape hatch, `unknown_headers` log — survives intact. The fixture realism argument also survives, just expressed in `is_spam` plus supporting fields rather than in a single invented number. Synthesis should write the merged contract using the corrected shape; my position contributes the workflow scaffolding and the fixture-composition discipline, Codex contributes the API-truth and prep-doctor alignment.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: User flagged a coverage gap — the original seed enumerated anchors and referring-domains pulls but not the per-link Ahrefs Backlinks report. Position rewritten to add a fourth pull subroutine, extend `BacklinkPull` shape with a `links: BacklinkRow[]` array (Ahrefs SS, link_type, source_traffic, surrounding_text), extend the alias map with backlinks-export-specific columns, and extend the canonical fixture with `raw/backlinks.csv` and seeded SS distributions. Coordinates with new sub-issue [15] backlink-audit-link-grading.
- 2026-04-30: Claude rebuttal addendum written against Codex's independent position. Concedes five contract details (AnchorSummaryRow split, Ahrefs v3 endpoint names, `is_spam` boolean over numeric SS, `link_type` + `rel_attributes` split, alias-map canonical = API field names) and the fixture location. Defends the workflow shape (single `csv-normalise`, alias map at boundary, one canonical fixture, round-trip verification) and the fixture-realism principle reframed around `is_spam` plus supporting evidence rather than an invented numeric score.
