# Planning Plan — 05 backlink-audit-data-pulls

## User Intent Snapshot

**Requested change.** Implement the source-agnostic data ingest layer so every downstream subroutine reads one canonical in-memory shape, regardless of whether the data came from the Ahrefs API or a user-supplied CSV. Ship a fixture set under the skill's own kit so later sub-issues have offline material to build against.

**Outcome sought.** API mode produces `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv` from Ahrefs v3 endpoints. CSV mode validates and normalises user-supplied files into the same in-memory shape. Both paths converge at `data/csv-normalise`. A canonical synthetic fixture set lets [06] through [13] and [15]/[16] run offline.

**Why this matters now.** Without a source-agnostic ingest layer, every analysis subroutine in [06], [08], [09], [10], [11], [15], [16] has to detect mode and dispatch. Without fixtures, no later sub-issue can plan offline; everything either depends on a live Ahrefs run or stalls.

**Constraints and exclusions.**
- API pulls write to `seo/<site-slug>/backlink-pulls/<timestamp>/raw/` — same path the CSV mode reads from.
- The in-memory `BacklinkPull` shape after `csv-normalise` is the contract; downstream subroutines bind to that shape, not to file format.
- Fixtures are synthetic — no real Ahrefs data ships in the kit. The fixtures must include known-pattern profiles (surge cluster, off-topic anchors, repetitive context, baseline) so [13]'s validators have something to test against.
- `csv-normalise`'s required-column set must equal the [04] prep doctor's required-column set so the phase boundary at `csv-ingest-doctor.md` does not drift.
- No live API spend during planning. Implementation runs against fixtures.

**Decision trigger.** Both consultants converged through the rebuttal round on the `BacklinkPull` shape, the alias-map mechanism, the fixture composition, and the boundary alignment with [04]. User approves before I-draft.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Scope

In scope (four subroutines plus a fixture set):

- `subroutines/data/ahrefs-anchors-pull` — API mode. Calls Ahrefs v3 `GET /site-explorer/anchors` with `mode=subdomains` (configurable). Writes `raw/anchors.csv` (aggregate by anchor text). Updates `manifest.json` with timestamp, target, quota cost from the response header `x-api-units-cost-total-actual`.
- `subroutines/data/ahrefs-referring-domains-pull` — API mode. Calls `GET /site-explorer/refdomains`. Writes `raw/referring-domains.csv`. Companion pull for source-quality and brand-share analyses.
- `subroutines/data/ahrefs-backlinks-pull` — API mode. Calls `GET /site-explorer/all-backlinks` (per-link records). Writes `raw/backlinks.csv`. Captures every per-link field including `is_spam`, link kind, rel attributes, `traffic` to source page, and `snippet_left`/`snippet_right` when available. This is the data substrate [15]'s `analysis/ahrefs-spam-signals` consumes.
- `subroutines/data/csv-normalise` — Both modes. Reads `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`, validates against the alias-resolved required-set, produces canonical in-memory `BacklinkPull`.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` — synthetic canonical pull set: one anchors.csv plus one referring-domains.csv plus one backlinks.csv with seeded patterns.

Out of scope:

- Competitor pulls (those are [07]).
- Anchor classification ([06]).
- Patent detectors ([08]).
- Validators and known-bad/known-good test corpus ([13]) — fixtures here are happy-path canonical; [13] adds test corpus.
- Live API runs (gated behind [14] and explicit user opt-in).

## Non-goals

- Do not pull live Ahrefs data during planning or implementation.
- Do not embed real customer data in fixtures.
- Do not normalise away ambiguity. If a CSV column has both `url_from` and `Referring Page URL` in different Ahrefs export versions, `csv-normalise` must resolve aliases to the canonical API field name and emit a clear error when no canonical column can be resolved.
- Do not invent fields the Ahrefs v3 API does not return as core required fields (specifically: do not require a numeric Spam Score on `BacklinkRow`).
- Do not collapse Ahrefs's split between link kind and rel attributes into a single enum.

## Deliverables

**`BacklinkPull` shape** (the contract every downstream subroutine binds to):

```typescript
interface BacklinkPull {
  manifest: {
    run_id: string;
    site_slug: string;
    target_url: string;
    pulled_at: string;            // ISO timestamp
    input_source: "ahrefs-api" | "user-csv";
    quota_cost: number | null;    // accumulates across all three API pulls; null in CSV mode
    competitor_slug?: string;     // present only in competitor pulls
    target_site_tokens?: string[]; // optional vocabulary block for [16] toxicity tiering
    unknown_headers: {
      anchors: string[];
      referring_domains: string[];
      backlinks: string[];
    };
  };
  anchors: AnchorSummaryRow[];
  referring_domains: ReferringDomainRow[];
  links: BacklinkRow[];
}

interface AnchorSummaryRow {
  anchor: string;
  links_to_target: number;
  refdomains: number;
  refpages: number;
  dofollow_links: number;
  top_domain_rating: number;
  first_seen: string;             // ISO date
  last_seen: string;
  is_spam: boolean | null;
  extra: Record<string, string>;  // unknown columns from raw/anchors.csv
}

interface ReferringDomainRow {
  domain: string;
  domain_rating: number;
  links_to_target: number;
  first_seen: string;
  last_seen: string;
  traffic_domain: number | null;  // estimated organic traffic to the referring domain
  is_spam: boolean | null;
  extra: Record<string, string>;  // unknown columns from raw/referring-domains.csv
}

interface BacklinkRow {
  link_id: string;                // hash of (url_from + url_to + anchor)
  url_from: string;               // referring page URL
  url_from_domain: string;
  url_to: string;                 // target URL
  anchor: string;
  link_type:                      // Ahrefs link kind, NOT a rel-attribute mash-up
    | "text"
    | "image"
    | "redirect"
    | "frame"
    | "canonical"
    | "alternate"
    | "rss"
    | "form"
    | string;
  rel_attributes: {
    nofollow: boolean;
    ugc: boolean;
    sponsored: boolean;
  };
  is_redirect: boolean;
  is_spam: boolean | null;        // core API-backed spam signal
  spam_score_raw?: string;        // optional CSV-export enrichment when product UI exposes a numeric SS
  domain_rating_source: number;   // referring domain DR
  url_rating_source: number;      // referring URL UR
  traffic: number | null;         // estimated monthly organic traffic to source page
  first_seen_link: string;
  last_visited: string;
  last_seen: string;
  link_status: "live" | "lost" | "broken" | string;
  snippet_left?: string;          // anchor surrounding text, left side
  snippet_right?: string;         // anchor surrounding text, right side
  extra: Record<string, string>;  // unknown columns from raw/backlinks.csv
}
```

The `extra` field is the per-row escape hatch for unknown columns and is keyed by source file (each row type carries its own `extra`). The `manifest.unknown_headers` block records which headers were unknown per file, so future maintainers can extend the alias map without grepping individual rows.

**Column-name alias map** (lives in `csv-normalise/SUBROUTINE.md`). Canonical names are Ahrefs v3 API field names — identical to the required-set in `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`. Aliases include the CSV-export header strings users will actually have:

```yaml
canonical_to_aliases:
  # anchors.csv (aggregate by anchor)
  anchor: [Anchor, "Anchor Text"]
  links_to_target: ["Backlinks", "Links to target"]
  refdomains: ["Referring Domains", "Ref. domains"]
  refpages: ["Referring Pages", "Ref. pages"]
  dofollow_links: ["Dofollow Backlinks", "Dofollow links"]
  top_domain_rating: ["Top DR", "Top Domain Rating"]
  first_seen: ["First Seen"]
  last_seen: ["Last Seen", "Last Check"]
  is_spam: ["Is Spam", "Spam"]

  # referring-domains.csv (aggregate by referring domain)
  domain: [Domain, "Referring Domain"]
  domain_rating: [DR, "Domain Rating"]
  traffic_domain: ["Domain Traffic", "Domain organic traffic"]

  # backlinks.csv (per-link)
  url_from: ["Backlink URL", "Referring Page URL", "Source URL", URL]
  url_from_domain: ["Source Domain", "Referring Domain", Domain]
  url_to: ["Target URL", Target]
  link_type: ["Link Type", Type, "Type Of Link"]
  is_nofollow: ["Nofollow", "Is Nofollow"]
  is_ugc: ["UGC", "Is UGC"]
  is_sponsored: ["Sponsored", "Is Sponsored"]
  is_redirect: ["Redirect", "Is Redirect"]
  is_dofollow: [Dofollow, "Is Dofollow"]    # presence of this column resolves rel.nofollow inversely
  domain_rating_source: ["Source DR", "Referring DR"]
  url_rating_source: [UR, "URL Rating", "Source UR"]
  traffic: ["Page Traffic", Traffic, "Source Traffic"]
  first_seen_link: ["First Seen", "First Seen Link"]
  last_visited: ["Last Check", "Last Visited"]
  last_seen: ["Last Seen"]
  link_status: ["Status", "Link Status"]
  snippet_left: ["Anchor Surrounding (left)", "Snippet Left"]
  snippet_right: ["Anchor Surrounding (right)", "Snippet Right"]
  spam_score_raw: ["Spam Score", SS, "Spam Score (0-100)"]   # OPTIONAL; preserved only when present
```

On read: scan headers, resolve any matching alias to its canonical name, hard-fail on any truly missing canonical column from the required-set, preserve unknowns under the row's `extra` and append the header to `manifest.unknown_headers[<source-file>]`.

**Fixture set** (`.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`):

```
manifest.json
  site_slug: "fixture-pestpro.test"
  target_url: "https://fixture-pestpro.test/"
  pulled_at: "2026-04-29T12:00:00Z"
  input_source: "user-csv"
  quota_cost: null
  target_site_tokens: ["pest", "pro", "exterminator", "control", "bed", "bug", "rodent"]   # for [16]

raw/anchors.csv  (~250 aggregate rows)
  - 80 branded ("Pest Pro", "PestPro", "PestPro pest control", varied top_domain_rating 20-70, is_spam=false)
  - 30 exact-match service ("pest control", "exterminator", "bed bug treatment", varied top_domain_rating 30-50, is_spam=false)
  - 25 naked URL ("pestpro.test", "https://pestpro.test/", varied top_domain_rating 25-65, is_spam=false)
  - 20 generic ("click here", "read more", "this article")
  - 50 surge cluster (anchors with first_seen all within 2026-03-15 / 2026-03-22; per-anchor refdomains low and top_domain_rating < 30; varied anchor text; is_spam=false but supporting evidence is the surge signal)
  - 30 context-fingerprint cluster (rare-word permutations like "pest control services New York City reliable")
  - 15 off-topic cluster (anchors whose primary refdomains are off-topic relative to target_site_tokens)
  - 50 clean editorial (varied first_seen, varied top_domain_rating, anchors that read like real citations)

raw/referring-domains.csv
  Corresponding rows for each unique referring_domain that appears in raw/backlinks.csv.
  - branded baseline domains: domain_rating varied, is_spam=false, traffic_domain 100-500000
  - surge-cluster domains: domain_rating < 30, is_spam=false, traffic_domain < 1000
  - off-topic-cluster domains: domain_rating < 15, is_spam=false but topicality off, traffic_domain < 200
  - explicit-spam domains: domain_rating < 10, is_spam=true, traffic_domain < 50
  - sponsored/UGC examples: typical publisher domain_rating, is_spam=false

raw/backlinks.csv  (~250 per-link rows)
  Each anchor cluster has corresponding link rows. Toxicity is encoded via the union of
  is_spam, domain_rating_source, traffic, and rel_attributes — NOT via an invented numeric SS:
  - 80 branded baseline links: is_spam=false, dofollow, traffic 100-50000
  - 30 exact-match links: is_spam=false, dofollow, traffic varied
  - 25 naked URL links: is_spam=false, dofollow, traffic 50-10000
  - 20 generic links: is_spam=false, mixed nofollow
  - 50 surge cluster links: is_spam=false, dofollow on domain_rating_source<30, traffic<500, narrow first_seen_link window
  - 30 context-fingerprint links: is_spam=false, dofollow, traffic<100, crafted snippet_left/snippet_right with rare-word overlap
  - 15 off-topic links: is_spam=false, dofollow on domain_rating_source<15, traffic<50, refdomain off-topic
  - 10 explicit toxic links: is_spam=true, dofollow on domain_rating_source<10
  - 5 sponsored examples: is_spam=false, link_type="text", rel_attributes.sponsored=true (testing [15] does not over-flag legitimate sponsored)
  - 5 UGC examples: is_spam=false, link_type="text", rel_attributes.ugc=true (same)
  - A subset of links carry spam_score_raw populated (string), to verify [05] preserves it as optional enrichment
```

`.claude/skills/test-audit-backlink-portfolio/kit/fixtures/README.md` enumerates the clusters and which detector pattern each one is meant to trip, including [15]'s grading expectations and [16]'s 4-tier classifier expectations.

**Subroutine order in API mode:**

```
backlink-pull phase start
  -> data/ahrefs-anchors-pull            (writes raw/anchors.csv)
  -> data/ahrefs-referring-domains-pull  (writes raw/referring-domains.csv)
  -> data/ahrefs-backlinks-pull          (writes raw/backlinks.csv)
  -> data/csv-normalise                  (reads the three CSVs, produces BacklinkPull)
backlink-pull phase end
```

**Subroutine order in CSV mode:**

```
prep/csv-ingest-doctor                   (validates the user-supplied bundle in [04])
  -> raw/anchors.csv, raw/referring-domains.csv, raw/backlinks.csv
backlink-pull phase start
  -> data/csv-normalise                  (reads the validated CSVs, produces BacklinkPull)
backlink-pull phase end
```

Identical downstream from `csv-normalise` onward.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md` (already-landed [04] required-column set).
- The existing Buffalo run's anchor export at `.spec/workspaces/seo/deliverables/` (capture canonical column shape from a real export).
- Ahrefs v3 API documentation for `/site-explorer/anchors`, `/site-explorer/refdomains`, `/site-explorer/all-backlinks` (field names, `is_spam` shape, `link_type` enum, response header `x-api-units-cost-total-actual`).

## Findings

- Ahrefs v3's `/site-explorer/anchors` is an aggregate endpoint keyed on anchor text; per-link source URLs do not exist on this surface. Per-link evidence is exclusively on `/site-explorer/all-backlinks`.
- Ahrefs v3 exposes `is_spam` as a boolean across anchor, referring-domain, and backlink surfaces. There is no guaranteed numeric Spam Score field on the API. The product UI exposes a numeric SS that some CSV exports include, but it cannot be a core required field.
- Ahrefs splits link kind (`link_type`) from rel attributes (`is_nofollow`, `is_ugc`, `is_sponsored`, `is_redirect`). A single text link can carry multiple rel attributes simultaneously. Modeling these as one enum erases evidence.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md` already requires API-named columns (`url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow` for `backlinks.csv`). `csv-normalise`'s canonical names must match.
- Skill kits live at `.claude/skills/<skill>/kit/` by convention. Repo-root `kit/` is not the canonical location.
- Quota cost should be read from the Ahrefs response header `x-api-units-cost-total-actual` rather than estimated from a per-endpoint constant.
- Ahrefs export column names have shifted across product versions, so an alias map at the boundary is necessary even though canonical names are anchored on API field names.
- A ~250-row anchor fixture with ~250 per-link rows is enough to seed every detector pattern in [08], [10], [11], [15], [16] without making fixture review painful.

## Judge synthesis

Both consultants entered with the same workflow shape and converged on the same contract through the rebuttal round. The merge is mostly mechanical: the workflow scaffolding came from Claude's independent position; the contract details came from Codex's grounding in Ahrefs v3 docs and the [04] prep doctor.

- **Workflow shape — Claude's framing is preserved.** One `csv-normalise` subroutine reading three CSVs and emitting one `BacklinkPull`; an alias map at the boundary; one canonical fixture profile that touches every detector pattern at low intensity; round-trip verification (API-written CSV → `csv-normalise` → well-formed `BacklinkPull`); `extra` per-row escape hatch; `manifest.unknown_headers` log for alias-map staleness. Codex's rebuttal explicitly kept these.
- **Row contract — Codex's correction wins.** `AnchorRow` was relabeled `AnchorSummaryRow`, dropped per-link fields, gained the aggregate fields the Ahrefs anchors endpoint actually returns. Per-link source/target URLs live on `BacklinkRow` only. Claude's rebuttal conceded.
- **Spam representation — merged.** Core field is `is_spam: boolean | null` (the Ahrefs v3 API truth). Optional `spam_score_raw?: string` preserves the numeric SS for CSV-export users whose product UI exposes it. Fixture toxicity is encoded via the union of `is_spam`, `domain_rating_source`, `traffic`, and `rel_attributes` — not via an invented 0-100 number. [15]'s grader and [16]'s tiering both gain a richer signal.
- **Link kind vs rel attributes — Codex's correction wins.** `link_type` is the kind enum (`text`/`image`/`redirect`/...); `rel_attributes: { nofollow, ugc, sponsored }` is the independent attribute block; `is_redirect` stays on the row. A text link can be both nofollow and sponsored without information loss.
- **Alias-map canonical — merged.** Canonical names are the Ahrefs v3 API field names (so `csv-normalise`'s required-set equals [04]'s `csv-ingest-doctor.md` required-set). Aliases include the CSV-export header strings users will actually have. A regression test asserts the doctor's required-set and the normaliser's required-set don't drift.
- **Endpoint names — Codex's correction wins.** `/site-explorer/anchors` (with `mode` parameter), `/site-explorer/refdomains`, `/site-explorer/all-backlinks`. The `anchors-by-subdomain` name from the seed does not exist on Ahrefs v3.
- **Fixture location — Codex's correction wins.** `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`. Repo-root `kit/` was off-convention.
- **Fixture realism principle — Claude's framing is preserved, encoding updated.** The fixture is the calibration substrate for [08]/[10]/[11]/[15]/[16]. The seeded distributions matter; what changes is that toxicity is encoded via `is_spam` plus DR/traffic/rel-attributes plus first-seen narrowness, not via a numeric SS band.
- **Quota accounting — Codex's correction wins.** Pull subroutines record `x-api-units-cost-total-actual` from the Ahrefs response header rather than a hard-coded estimate.

No fork remains unresolved. The merged plan is what both consultants would write together if they re-drafted the brief from scratch.

## Decision

Approve the merged contract as the planning decision. Implementation slice should:

1. Write four subroutine docs (`ahrefs-anchors-pull`, `ahrefs-referring-domains-pull`, `ahrefs-backlinks-pull`, `csv-normalise`).
2. Anchor `csv-normalise`'s required-set on Ahrefs v3 API field names, identical to [04]'s `csv-ingest-doctor.md`.
3. Build the fixture under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` with the cluster composition above and toxicity encoded via `is_spam` + supporting evidence.
4. Add a regression test asserting `csv-ingest-doctor` and `csv-normalise` required-sets do not drift.
5. Add round-trip verification: API-written CSV → `csv-normalise` → well-formed `BacklinkPull`.

User approves before I-draft.

## Detailed checklist

**Workstream A — Reference acquisition.**
- [ ] Read existing Buffalo anchor export. Capture column set, column types, header names verbatim.
- [ ] Capture Ahrefs v3 `/site-explorer/anchors` field schema (anchor, links_to_target, refdomains, refpages, dofollow_links, top_domain_rating, first_seen, last_seen, is_spam, mode parameter values).
- [ ] Capture Ahrefs v3 `/site-explorer/refdomains` field schema (domain, domain_rating, links_to_target, first_seen, last_seen, traffic_domain, is_spam).
- [ ] Capture Ahrefs v3 `/site-explorer/all-backlinks` field schema (url_from, url_to, anchor, link_type enum, is_nofollow, is_ugc, is_sponsored, is_redirect, is_spam, domain_rating_source, url_rating_source, traffic, first_seen_link, last_visited, last_seen, snippet_left, snippet_right).
- [ ] Capture Ahrefs response header conventions for quota cost (`x-api-units-cost-total-actual`).
- [ ] Re-read `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md` and capture its required-column sets verbatim per CSV.

**Workstream B — Author subroutines.**
- [ ] `subroutines/data/ahrefs-anchors-pull/SUBROUTINE.md` — endpoint `/site-explorer/anchors`, mode parameter, auth, output path `raw/anchors.csv`, quota cost recording from `x-api-units-cost-total-actual`.
- [ ] `subroutines/data/ahrefs-referring-domains-pull/SUBROUTINE.md` — endpoint `/site-explorer/refdomains`, output path `raw/referring-domains.csv`, quota cost recording.
- [ ] `subroutines/data/ahrefs-backlinks-pull/SUBROUTINE.md` — endpoint `/site-explorer/all-backlinks`, per-link fields including `is_spam`, `link_type`, rel-attribute booleans, `traffic`, `snippet_left`, `snippet_right`. Output path `raw/backlinks.csv`. Quota cost recording.
- [ ] `subroutines/data/csv-normalise/SUBROUTINE.md` — alias map canonical = Ahrefs v3 API field names; required-set identical to [04] doctor; full `BacklinkPull` shape with `AnchorSummaryRow`, `ReferringDomainRow`, `BacklinkRow`; per-row `extra` keyed by source file; `manifest.unknown_headers` block per source file; rel-attribute parsing rule (when only `is_dofollow` is present, derive `rel_attributes.nofollow = !is_dofollow`).

**Workstream C — Author fixtures.**
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json` — synthetic site slug `.test` TLD, fake timestamp, optional `target_site_tokens` block for [16].
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/anchors.csv` — ~250 aggregate rows split into the eight clusters above.
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/referring-domains.csv` — corresponding aggregate rows, varied DR and traffic_domain, is_spam encoded honestly.
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/backlinks.csv` — ~250 per-link rows with the link-cluster composition above, toxicity encoded via is_spam + DR + traffic + rel_attributes, a subset carrying optional spam_score_raw.
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/README.md` — cluster enumeration, which detector pattern each one trips, including [15]'s grading expectations and [16]'s 4-tier classifier expectations.

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register all four under `test-audit-backlink-portfolio`.

**Workstream E — Verification.**
- [ ] Round-trip: API-mode-written CSVs → `csv-normalise` → `BacklinkPull` with `anchors`, `referring_domains`, `links` populated.
- [ ] CSV mode: fixture CSVs → `csv-normalise` → `BacklinkPull` matches expected shape.
- [ ] Required-set parity: `csv-ingest-doctor` required-columns and `csv-normalise` required-columns are identical (regression test).
- [ ] Missing canonical column → hard-fail with a message naming the source file and missing column.
- [ ] Unknown header → preserved in row's `extra[<source-file>]` and appended to `manifest.unknown_headers[<source-file>]`.
- [ ] Rel-attribute parsing: `link_type="text"` + `is_nofollow=true` + `is_sponsored=true` round-trips to `rel_attributes.nofollow=true, rel_attributes.sponsored=true` without information loss.
- [ ] `is_spam` parses as boolean-or-null, not string.
- [ ] `spam_score_raw` is preserved verbatim when present and absent when not.
- [ ] Fixture grep'd for known real domains. None present.
- [ ] Quota cost recorded in `manifest.json` after each API pull and accumulates across the three.

**Sign-off prerequisites**
- [ ] Both consultants agree the merged `BacklinkPull` shape, the alias map with API-anchored canonicals, the fixture composition, and the [04] required-set parity.
- [ ] User approves before I-draft.

## Acceptance criteria

This sub-issue lands when:

1. Four subroutines exist under `subroutines/data/` and are registered.
2. The `BacklinkPull` shape (with `AnchorSummaryRow[]`, `ReferringDomainRow[]`, `BacklinkRow[]`, including `is_spam`, split `link_type` + `rel_attributes`, optional `spam_score_raw`) is documented in `csv-normalise`'s contract.
3. `csv-normalise`'s required-set equals `csv-ingest-doctor`'s required-set, asserted by a regression test.
4. `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` exists with seeded patterns enumerated in the kit's README; toxicity is encoded via `is_spam` + DR + traffic + rel attributes, not via an invented numeric SS.
5. API pulls and CSV ingest converge at `csv-normalise` and produce identical downstream shapes.
6. Quota cost is recorded per API pull from the `x-api-units-cost-total-actual` header and accumulates across the three.
7. No live API run was needed during planning or implementation.
8. Per-link records preserve `is_spam`, `link_type`, `rel_attributes`, `traffic`, `snippet_left`, `snippet_right` so [15] and [16] can consume them.
9. Round-trip verification (API-written CSV → `csv-normalise` → well-formed `BacklinkPull`) passes for all three CSVs.
10. Unknown headers are preserved in row-level `extra` and surfaced in `manifest.unknown_headers` per source file.

## Done means

A planner for [06], [08], [09], [10], [11], [13], [15], [16] can `csv-normalise` the canonical fixture and operate on the in-memory shape without touching the API. The API path is wired but exercised offline. The [04] prep doctor and [05] normaliser share one required-set; no phase-boundary mismatch can sneak in. The first live run is gated behind [14] and explicit user opt-in.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: User flagged a coverage gap — the original seed did not enumerate the per-link Ahrefs Backlinks report. Added a fourth pull subroutine `data/ahrefs-backlinks-pull`, extended `BacklinkPull` shape with a `links` array. Coordinates with new sub-issue [15] which consumes the per-link records.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. The canonical fixture composition also serves as substrate for [16]'s 4-tier classifier. Added optional `target_site_tokens` field on `manifest.json`. No change to `BacklinkPull` shape itself.
- 2026-04-30: Both consultants wrote independent planning positions. Codex grounded contract details in Ahrefs v3 docs and [04]'s already-landed `csv-ingest-doctor.md`. Claude grounded workflow shape in source-agnostic convergence and fixture-as-calibration-substrate.
- 2026-04-30: Rebuttal round completed. Claude conceded five contract corrections (AnchorSummaryRow split, Ahrefs v3 endpoint names, `is_spam` boolean over numeric SS, `link_type` + `rel_attributes` split, alias-map canonical = API field names) and the fixture location. Codex kept Claude's workflow scaffolding (single normaliser, alias map at boundary, one canonical fixture, round-trip verification, `extra` + `unknown_headers` log).
- 2026-04-30: Synthesis pass merged both positions. No unresolved forks. Plan rewritten to: name Ahrefs v3 endpoints; split row contract into `AnchorSummaryRow` (aggregate) + `ReferringDomainRow` (aggregate) + `BacklinkRow` (per-link); encode spam as `is_spam: boolean | null` core + optional `spam_score_raw?: string`; split `link_type` from `rel_attributes`; align alias-map canonical with [04] doctor's required-set with a drift regression test; move fixture to `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`; reframe fixture toxicity around `is_spam` + DR + traffic + rel attributes; record quota cost from `x-api-units-cost-total-actual` response header. Phase advances to `P-synth`. User approves before I-draft.
