# Planning Plan — 05 backlink-audit-data-pulls

## User Intent Snapshot

**Requested change.** Implement the source-agnostic data ingest layer so every downstream subroutine reads one canonical in-memory shape, regardless of whether the data came from the Ahrefs API or a user-supplied CSV. Ship a fixture set under `kit/fixtures/` so later sub-issues have offline material to build against.

**Outcome sought.** API mode produces `raw/anchors.csv` and `raw/referring-domains.csv` from Ahrefs. CSV mode validates and normalises user-supplied files into the same in-memory shape. Both paths converge at `data/csv-normalise`. A canonical synthetic fixture set lets [06] through [13] run offline.

**Why this matters now.** Without a source-agnostic ingest layer, every analysis subroutine in [06], [08], [09], [10], [11] has to detect mode and dispatch. Without fixtures, no later sub-issue can plan offline; everything either depends on a live Ahrefs run or stalls.

**Constraints and exclusions.**
- API pulls write to `seo/<site-slug>/backlink-pulls/<timestamp>/raw/` — same path the CSV mode reads from.
- The in-memory shape after `csv-normalise` is the contract; downstream subroutines bind to that shape, not to file format.
- Fixtures are synthetic — no real Ahrefs data ships in the kit. The fixtures must include known-pattern profiles (surge cluster, off-topic anchors, repetitive context, baseline) so [13]'s validators have something to test against.
- No live API spend during planning. Implementation runs against fixtures.

**Decision trigger.** Both consultants agree the in-memory shape, the API pull endpoint contract, the CSV normalisation rules, and the fixture set composition. User approves before I-draft.

## Scope

In scope (four subroutines plus a fixture set):

- `subroutines/data/ahrefs-anchors-pull` — API mode. Calls Ahrefs anchors-by-subdomain endpoint, writes `raw/anchors.csv`, updates `manifest.json` with timestamp, target, quota cost.
- `subroutines/data/ahrefs-referring-domains-pull` — API mode. Companion pull for source-quality and brand-share analyses.
- `subroutines/data/ahrefs-backlinks-pull` — API mode. Calls the Ahrefs **Backlinks** endpoint (per-link records). Writes `raw/backlinks.csv`. Captures every per-link field including Ahrefs Spam Score (SS), link type (dofollow/nofollow/UGC/sponsored/redirect), traffic to source page, and surrounding text snippet when available. This is the data substrate [15]'s `analysis/ahrefs-spam-signals` consumes.
- `subroutines/data/csv-normalise` — Both modes. Reads `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`, validates, produces canonical in-memory shape.
- `kit/fixtures/` — synthetic canonical pull set: one anchors.csv plus one referring-domains.csv plus one backlinks.csv with seeded patterns.

Out of scope:

- Competitor pulls (those are [07]).
- Anchor classification ([06]).
- Patent detectors ([08]).
- Validators and test corpus ([13]) — fixtures here are happy-path canonical; [13] adds known-bad/known-good test corpus.

## Non-goals

- Do not pull live Ahrefs data during planning.
- Do not embed real customer data in fixtures.
- Do not normalise away ambiguity. If a CSV column has both `target_url` and `target` in different Ahrefs export versions, `csv-normalise` must recognise both and emit a clear error if neither is present, not silently pick one.

## Deliverables

**In-memory shape** (after `csv-normalise`):

```typescript
interface BacklinkPull {
  manifest: {
    run_id: string;
    site_slug: string;
    target_url: string;
    pulled_at: string;
    input_source: "ahrefs-api" | "user-csv";
    quota_cost?: number;
    competitor_slug?: string;  // present only in competitor pulls
  };
  anchors: AnchorRow[];
  referring_domains: ReferringDomainRow[];
  links: BacklinkRow[];               // per-link records from Ahrefs Backlinks report
}

interface AnchorRow {
  anchor_text: string;
  referring_url: string;
  referring_domain: string;
  target_url: string;
  first_seen: string;       // ISO date
  last_seen: string;
  domain_rating: number;    // Ahrefs DR
  url_rating: number;       // Ahrefs UR
  // ...other Ahrefs fields preserved verbatim
}

interface ReferringDomainRow {
  domain: string;
  domain_rating: number;
  backlinks_count: number;
  first_seen: string;
  last_seen: string;
  // ...
}

interface BacklinkRow {
  link_id: string;                     // stable identifier (referring_url + target_url + anchor_text hash)
  source_url: string;                  // referring page URL
  source_domain: string;
  target_url: string;
  anchor_text: string;
  link_type: "dofollow" | "nofollow" | "ugc" | "sponsored" | "redirect";
  ahrefs_spam_score: number | null;    // Ahrefs SS, 0-100; null when not reported
  domain_rating: number;               // referring domain DR
  url_rating: number;                  // referring URL UR
  source_traffic: number | null;       // estimated monthly organic traffic to source page
  first_seen: string;
  last_seen: string;
  link_status: "live" | "lost" | "broken" | string;
  surrounding_text?: string;           // 5-token-or-similar snippet; optional, depends on Ahrefs export
  extra: Record<string, string>;
}
```

**Fixture set** (`kit/fixtures/canonical-pull/`):

- `manifest.json` — fixture target slug, fake timestamp.
- `raw/anchors.csv` — ~200 rows with seeded patterns:
  - branded cluster (clean baseline distribution)
  - surge cluster (50 anchors with first_seen within 7-day window, all from sub-DR-30 domains)
  - context-fingerprint cluster (30 anchors with near-clone surrounding text)
  - off-topic cluster (15 anchors on a domain unrelated to the target's service set)
  - clean editorial cluster (well-cited, varied DR, varied first_seen)
- `raw/referring-domains.csv` — corresponding referring-domain rows.
- `raw/backlinks.csv` — ~250 per-link rows. Each cluster from anchors.csv has corresponding link rows, plus seeded Ahrefs SS distributions:
  - clean editorial: SS 0-5, dofollow, varied source_traffic.
  - branded baseline: SS 0-10, mostly dofollow, some nofollow.
  - surge cluster: SS 25-45, dofollow on sub-DR-30 sources.
  - context-fingerprint cluster: SS 35-65, mixed link types.
  - off-topic cluster: SS 50-80, dofollow on sub-DR-15 sources (high toxicity).
  - explicit toxic links: SS 80-100, scattered across cluster sources for [15]'s graders to flag.
  - sponsored/UGC examples: SS 0-15, link_type explicitly sponsored or ugc — testing that [15] does not over-flag legitimate sponsored content.

**Subroutine contracts:**

- `data/ahrefs-anchors-pull` — calls Ahrefs `anchors-by-subdomain` (or whatever the seed's mandated endpoint is), writes CSV equivalent to existing Ahrefs export shape.
- `data/ahrefs-referring-domains-pull` — companion pull.
- `data/ahrefs-backlinks-pull` — calls the Ahrefs Backlinks endpoint (per-link records). Writes `raw/backlinks.csv`. Captures every per-link field the API exposes including SS and link_type. Quota cost recorded in manifest.
- `data/csv-normalise` — reads CSVs (from API mode or user-supplied CSV mode), produces `BacklinkPull` shape with all three arrays populated.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- The existing Buffalo run's anchor export at `.spec/workspaces/seo/deliverables/` (capture canonical column shape).
- Ahrefs API documentation (planner verifies the `anchors-by-subdomain` endpoint and quota cost shape).

## Findings (initial)

- Ahrefs export column names and order have shifted across product versions. `csv-normalise` must validate by column name, not column index, and must accept the union of common naming variants.
- The Buffalo Exterminators export is the most authoritative on-disk reference for the canonical column set. Use it as the schema source.
- A 200-row fixture is enough to seed every detector pattern in [08] and to give [13]'s validators substrate, without being so large that diff review becomes painful.

## Decision framing

Three real decisions:

1. **One pull subroutine or two?** The seed says two: anchors and referring-domains. Recommend keeping the split — they query different Ahrefs endpoints and consumers (analysis subroutines) need them independently. Combining would force every consumer to demand both pulls.

2. **Fixture composition.** The seed describes "synthetic profiles with seeded patterns" in [13]'s scope, but we need a smaller canonical happy-path fixture here for the analysis subroutines to plan against. Recommend the canonical fixture is one realistic profile that touches every detector pattern at low intensity. The known-bad / known-good test corpus is [13]'s territory.

3. **CSV mode dispatch fan-out.** Should `csv-normalise` be one subroutine or two (one per CSV)? Recommend one subroutine that reads both CSVs and emits the unified `BacklinkPull` shape. Two subroutines would force every consumer to invoke both, which is the wrong shape for the analysis tree.

## Detailed checklist

**Workstream A — Reference acquisition.**
- [ ] Read existing Buffalo anchor export. Capture column set, column types, header names verbatim.
- [ ] Confirm Ahrefs `anchors-by-subdomain` endpoint contract via Ahrefs API docs (or the closest available equivalent).
- [ ] Confirm Ahrefs referring-domains endpoint contract.

**Workstream B — Author subroutines.**
- [ ] `subroutines/data/ahrefs-anchors-pull/SUBROUTINE.md` — endpoint, auth, output path, quota cost reporting.
- [ ] `subroutines/data/ahrefs-referring-domains-pull/SUBROUTINE.md` — same shape, different endpoint.
- [ ] `subroutines/data/ahrefs-backlinks-pull/SUBROUTINE.md` — Ahrefs Backlinks endpoint, per-link fields including SS and link_type.
- [ ] `subroutines/data/csv-normalise/SUBROUTINE.md` — header validation, column name aliasing, in-memory shape contract for all three arrays.

**Workstream C — Author fixtures.**
- [ ] `kit/fixtures/canonical-pull/manifest.json` — synthetic site slug, fake timestamp.
- [ ] `kit/fixtures/canonical-pull/raw/anchors.csv` — ~200 rows with seeded clusters.
- [ ] `kit/fixtures/canonical-pull/raw/referring-domains.csv` — corresponding rows.
- [ ] `kit/fixtures/canonical-pull/raw/backlinks.csv` — ~250 per-link rows with seeded Ahrefs SS distribution and link_type variation.
- [ ] Document fixture composition in `kit/fixtures/README.md` so [08], [13], and [15] know which clusters trigger which patterns.

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register all four under `test-audit-backlink-portfolio`.

**Workstream E — Verification.**
- [ ] `csv-normalise` produces the `BacklinkPull` shape from the canonical fixture with `anchors`, `referring_domains`, AND `links` arrays populated.
- [ ] `csv-normalise` rejects a CSV with missing required headers.
- [ ] `ahrefs-anchors-pull` writes a CSV that `csv-normalise` accepts (round-trip).
- [ ] `ahrefs-backlinks-pull` writes a CSV that `csv-normalise` accepts (round-trip), preserving SS and link_type values.
- [ ] No real customer data in fixtures.
- [ ] Quota cost is recorded in `manifest.json` after each API pull (anchors + referring-domains + backlinks accumulate).

## Acceptance criteria

This sub-issue lands when:

1. Four subroutines exist under `subroutines/data/` and are registered.
2. The `BacklinkPull` in-memory shape (with `anchors`, `referring_domains`, `links`) is documented in `csv-normalise`'s contract.
3. `kit/fixtures/canonical-pull/` exists with seeded patterns (anchors.csv, referring-domains.csv, backlinks.csv) enumerated in `kit/fixtures/README.md`.
4. API pulls and CSV ingest converge at `csv-normalise` and produce identical downstream shapes including the `links` array.
5. Quota cost is recorded per API pull and accumulates across the three pull subroutines.
6. No live API run was needed during planning or implementation.
7. Per-link records preserve Ahrefs SS, link_type, source_traffic, and surrounding_text (when available) so [15]'s `analysis/ahrefs-spam-signals` can consume them.

## Done means

A planner for [06], [08], [09], [10], [11], [13] can `csv-normalise` the canonical fixture and operate on the in-memory shape without touching the API. The API path is wired but exercised offline for now. The first live run is gated behind [14] and explicit user opt-in.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: User flagged a coverage gap — the original seed did not enumerate the per-link Ahrefs Backlinks report. Added a fourth pull subroutine `data/ahrefs-backlinks-pull`, extended `BacklinkPull` shape with a `links: BacklinkRow[]` array including Ahrefs SS, link_type, source_traffic, and surrounding_text. Extended fixture composition with `raw/backlinks.csv`. Coordinates with new sub-issue [15] which consumes the per-link records.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. The canonical fixture composition now also serves as substrate for [16]'s 4-tier classifier. The seeded clusters already exercise Tier 1 (exact-match keyword anchors), Tier 2 (programmatic concatenations: domain+keyword and brand+keyword+location), Tier 3 (direct spam: vendor blurbs, body-content scrapes, competitor-domain anchors), and Tier 0 (clean editorial, branded, naked URL, generic). The fixture's `manifest.json` should optionally include a sample `target_site_tokens` block (synthetic pestpro vocabulary) that [16]'s subroutine reads when running against the fixture. Add this as a kit/fixtures/canonical-pull/manifest.json field during [05]'s I-draft. No change required to the BacklinkPull shape itself — [16] consumes the same in-memory shape [15] consumes.
