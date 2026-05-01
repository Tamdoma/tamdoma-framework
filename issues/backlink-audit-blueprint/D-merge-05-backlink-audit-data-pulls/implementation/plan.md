# Implementation Plan — 05 backlink-audit-data-pulls

## Inherited Intent Snapshot

Inherited from `../planning/plan.md` after planning synthesis was approved.

**Requested change.** Implement the source-agnostic data ingest layer: four flat data subroutines (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, `data/csv-normalise`), a pull-phase orchestrator (`phases/whole-skill-pull`), a flip of `scope=pull` in `test-audit-backlink-portfolio/SKILL.md` from scaffold-stop to real dispatch, and a synthetic canonical fixture set under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`. Both API mode and CSV mode converge at `data/csv-normalise` and produce one in-memory `BacklinkPull` shape.

**Execution outcome sought.** A planner for [06], [08], [09], [10], [11], [13], [15], [16] can run the canonical fixture through `data/csv-normalise` from Direct Mode (not just from a one-off test harness) and operate on the in-memory shape without touching the API. The API path is wired but exercised offline. The [04] prep doctor and [05] normaliser share one required-set; no phase-boundary mismatch can sneak in.

**Why this implementation matters now.** Without [05], no later sub-issue can plan offline; everything either depends on a live Ahrefs run or stalls. The fixture is the calibration substrate that lets every downstream detector and grader be tuned and tested without spending API credit. Without the `phases/whole-skill-pull` orchestrator and the `scope=pull` flip, the blueprint's pull phase remains a scaffold-stop and the ingest pipeline is not actually reachable from Direct Mode.

**Constraints and exclusions.**
- API pulls write to `seo/<site-slug>/backlink-pulls/<run_id>/raw/` — same path the CSV mode reads from.
- `BacklinkPull` after `data/csv-normalise` is the only output contract; raw CSV reads are an internal detail.
- `data/csv-normalise` returns `BacklinkPull` to the caller; it does **not** write the value to disk. The fixture's `expected-normalised.json` is a verifier oracle, not a runtime artifact, and downstream subroutines bind to the in-memory `BacklinkPull`, not to the JSON snapshot.
- Fixtures are synthetic — no real Ahrefs data, no real customer data. Use `.test` TLD per RFC 2606 (matches the planning brief's `fixture-pestpro.test`).
- `data/csv-normalise`'s required-column block is a verbatim visible mirror of `prep/csv-ingest-doctor.md`'s required-column block; a parity verifier hard-fails on drift.
- Do not invent fields the Ahrefs v3 API does not return as core required fields (no numeric Spam Score on `BacklinkRow` core).
- Do not collapse Ahrefs's split between link kind (`link_type`) and rel attributes into a single enum.
- Do not expose `is_dofollow` as a typed first-class field on `BacklinkRow`. The boundary still requires the column (per [04]'s doctor); the normaliser derives `rel_attributes.nofollow` at parse time and preserves the raw column verbatim under `extra`.
- The pull endpoint for per-link records is exactly `/site-explorer/all-backlinks` (not `/site-explorer/backlinks`). Any divergence discovered during Phase 1 reference acquisition is raised explicitly, not papered over.
- `phases/whole-skill-pull` requires `manifest_path` from handoff inputs or a resolved upstream output; HALT `MISSING_INPUT: manifest_path` when absent. Never glob for the newest run.
- No live API spend during implementation.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Match existing skill-local conventions (flat `subroutines/<phase-or-kind>/<name>.md`, manifest mutation via temp file + atomic rename, HALT codes named in upper snake-case) rather than introducing new ones.

**Execution trigger.** Both implementation consultants converged across three rebuttal rounds. No fork remains. User approves before implementation runs.

## Implementation scope

**In scope.**

1. **Four flat data subroutine docs** under `.claude/skills/test-audit-backlink-portfolio/subroutines/data/`:
   - `ahrefs-anchors-pull.md`
   - `ahrefs-referring-domains-pull.md`
   - `ahrefs-backlinks-pull.md`
   - `csv-normalise.md`

   Frontmatter and section style match the existing `prep/csv-ingest-doctor.md` and other prep subroutines. Subroutine IDs are exactly two segments (`data/ahrefs-anchors-pull`, etc.). No nested `<name>/SUBROUTINE.md` folders.

2. **One pull-phase orchestrator** under `subroutines/phases/`:
   - `phases/whole-skill-pull.md`

   Mirrors `phases/whole-skill-setup.md`: pure orchestration, no procedural content of its own. Reads `manifest.input_source`, branches API mode vs CSV mode, dispatches the leaf subroutines in documented order. HALTs when `manifest_path` is absent from handoff inputs.

3. **`SKILL.md` dispatch update** for `test-audit-backlink-portfolio`:
   - `scope=pull` flips from scaffold-stop to inline dispatch of `phases/whole-skill-pull.md`.
   - Setup behavior preserved exactly.
   - `scope=analysis` and `scope=review` remain scaffold-stops.
   - Subroutine table extended with the five new entries.

4. **Canonical fixture set** under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`:
   - `manifest.json` with synthetic `.test` site slug and `target_site_tokens` for [16].
   - `raw/anchors.csv` (aggregate; exact per-cluster counts enumerated in `INDEX.md`).
   - `raw/referring-domains.csv` (one row per unique referring domain in `raw/backlinks.csv`).
   - `raw/backlinks.csv` (per-link; exact per-cluster counts enumerated in `INDEX.md`).
   - `expected-normalised.json` — hand-written reference output for byte-for-byte round-trip assertion. Test oracle only; not a runtime artifact.
   - `INDEX.md` — exact per-cluster row counts for both CSVs, plus a cluster-to-detector-pattern table mapping each cluster to which downstream pattern it trips ([06] anchor classes, [08] surge / context-fingerprint, [10]/[11] off-topic, [13] validators, [15] grader, [16] tier classifier).

5. **Subroutine registration** via `meta-update-skill-subroutines` for all five new subroutines (four `data/*` + one `phases/whole-skill-pull`).

6. **Skill-local verifier** at `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` (mirrors the existing `kit-smoke-check.py` skill-local pattern). Runs:
   - Required-set parity check: parse `prep/csv-ingest-doctor.md` and `data/csv-normalise.md`, hard-fail when their required-column lists for any of the three CSVs diverge.
   - Fixture row-count assertions matching `INDEX.md`'s declared per-cluster counts (both CSVs).
   - `.test` TLD leak guard (no non-`.test` TLDs anywhere in the fixture files).
   - Round-trip: run `data/csv-normalise` against the fixture; compare canonicalised JSON of the returned `BacklinkPull` against `expected-normalised.json` byte-for-byte.
   - Missing-column rejection: each of the three CSVs, with one [04]-required column stripped, produces `HALT: HEADER_REQUIRED_COLUMN_MISSING` matching the [04] doctor's HALT shape.
   - Header alias resolution: known historical Ahrefs export header variants resolve cleanly to canonical names with `manifest.unknown_headers` empty for those variants.
   - Rel-attribute parsing: `link_type="text"` + `is_nofollow=true` + `is_sponsored=true` round-trips to `rel_attributes.nofollow=true, rel_attributes.sponsored=true` without information loss.
   - `is_spam` boolean parse: string `"true"` / `"false"` / empty resolves to `boolean | null`, never raw string.
   - `spam_score_raw` preservation: present when source has it; absent when not.
   - Quota-cost accumulation: three simulated pull responses with header values accumulate to `manifest.quota_cost`.
   - Quota-cost absence: one simulated response missing `x-api-units-cost-total-actual` does not HALT; logs `manifest.pulls[].cost_warning` and contributes `null`.

7. **Repo-gate wiring** for verification (named exact commands):
   - Run the skill-local verifier above.
   - `bun run skills:scan --json` (skill registry validation after subroutine registration).
   - `bun run hooks:typecheck` (TypeScript hook source).
   - `bun run framework:verify` (because `SKILL.md` dispatch shape changes).

8. **Mandatory single QA reviewer-agent pass** before sign-off (per `implement-issue` skill standard).

**Out of scope.**

- Live Ahrefs API runs. Quota is gated behind [14] and explicit user opt-in.
- Implementation of [06] through [16] consumers — they bind to the contract shipped here.
- Updating `prep/csv-ingest-doctor.md` itself unless the parity check forces a coordinated change.
- A separate known-bad / known-good test corpus — that's [13].
- A separate in-memory contract for CSV uploads. CSV mode and API mode converge at `raw/*.csv` and produce the same `BacklinkPull`.
- Competitor pulls — that's [07].

## Non-goals

- Do not implement the consumers ([06] anchor classification, [08] patent detectors, [10]/[11] topicality, [15] grading, [16] tiering).
- Do not run live API pulls.
- Do not introduce a separate in-memory contract for CSV uploads.
- Do not write the in-memory `BacklinkPull` to disk as a runtime artifact.
- Do not introduce a shared required-set library; the parity check operates on visible verbatim blocks in the two markdown files.
- Do not flip `scope=analysis` or `scope=review`. They remain scaffold-stops until their own issues land.

## Deliverables

### `BacklinkPull` contract (verbatim from planning synthesis, with `is_dofollow` correction)

```typescript
interface BacklinkPull {
  manifest: {
    run_id: string;
    site_slug: string;
    target_url: string;
    pulled_at: string;            // ISO timestamp
    input_source: "ahrefs-api" | "user-csv";
    quota_cost: number | null;    // accumulates across the three API pulls; null in CSV mode
    competitor_slug?: string;
    target_site_tokens?: {          // optional vocabulary block for [16] toxicity tiering
      domain_tokens: string[];
      brand_tokens: string[];
      location_tokens: string[];
      service_tokens: string[];
      competitor_domain_tokens: string[];
      body_scrape_sentinels: string[];
      cluster_taxonomy: Record<string, string[]>;
    };
    unknown_headers: {
      anchors: string[];
      referring_domains: string[];
      backlinks: string[];
    };
    pulls?: Array<{               // present only in API mode; one entry per pull
      endpoint: string;
      cost: number | null;
      cost_warning?: string;
    }>;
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
  first_seen: string;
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
  traffic_domain: number | null;
  is_spam: boolean | null;
  extra: Record<string, string>;  // unknown columns from raw/referring-domains.csv
}

interface BacklinkRow {
  link_id: string;                // sha1(url_from + "|" + url_to + "|" + anchor)
  url_from: string;
  url_from_domain: string;
  url_to: string;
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
  is_spam: boolean | null;
  spam_score_raw?: string;
  domain_rating_source: number;
  url_rating_source: number;
  traffic: number | null;
  first_seen_link: string;
  last_visited: string;
  last_seen: string;
  link_status: "live" | "lost" | "broken" | string;
  snippet_left?: string;
  snippet_right?: string;
  extra: Record<string, string>;  // unknown columns from raw/backlinks.csv (includes raw is_dofollow)
}
```

**`is_dofollow` discipline.** [04]'s `csv-ingest-doctor.md` requires `is_dofollow` as a CSV column at the boundary. `data/csv-normalise` honours that requirement at the boundary but does not expose `is_dofollow` as a typed first-class field on `BacklinkRow`. At parse time:
- If `is_nofollow` (or its alias) is present in the source, `rel_attributes.nofollow` is set from it.
- Else if `is_dofollow` is present, `rel_attributes.nofollow = !is_dofollow`.
- The raw `is_dofollow` source column is preserved verbatim in the row's `extra` block under its source-file key.

This avoids the two-truth-source pattern (typed `is_dofollow` vs typed `rel_attributes.nofollow`) without weakening the doctor's required-column floor.

### `data/csv-normalise.md` shape

Required sections:
- YAML frontmatter (`name`, `parent_skill`, `version`, `subroutine_kind`, `description`, `inputs`, `outputs_written`, `outputs`).
- `## Purpose`.
- `## Required Inputs` (manifest_path, the three CSV paths resolved from the manifest's `raw_dir`).
- `## Required CSV Columns` — verbatim visible mirror of `prep/csv-ingest-doctor.md`'s required-column block, per CSV.
- `## Alias Map` — full `canonical_to_aliases` block from planning synthesis. Canonical names are Ahrefs v3 API field names.
- `## Procedure` — eight numbered steps (validate inputs → read manifest → load CSVs → resolve aliases → HALT on missing canonical → parse rows → derive `link_id` and `rel_attributes` → return `BacklinkPull`).
- `## Outputs` — must contain the explicit sentence: *"Returns `BacklinkPull` to the caller; does not write the value to disk. The fixture's `expected-normalised.json` is a test oracle, not a runtime artifact."*
- `## Verification` (≥3 binary checks).
- `## HALT Conditions` — `MISSING_INPUT`, `MISSING_ANCHORS_CSV`, `MISSING_REFERRING_DOMAINS_CSV`, `MISSING_BACKLINKS_CSV`, `HEADER_REQUIRED_COLUMN_MISSING` (with file + canonical column list).

### `data/ahrefs-*-pull.md` shape (three docs, same structure)

- YAML frontmatter.
- `## Purpose`.
- `## Required Inputs` (manifest_path, AHREFS_API_KEY env).
- `## Procedure` — eight numbered steps:
  1. Validate `manifest_path`; HALT `MISSING_INPUT` otherwise.
  2. Read manifest; HALT `INPUT_SOURCE_MISMATCH` unless `input_source == "ahrefs-api"`.
  3. Read `AHREFS_API_KEY`; HALT `MISSING_API_KEY` if absent.
  4. Resolve `raw_dir` from manifest fields; HALT `WORKSPACE_NOT_FOUND` if absent.
  5. Call the endpoint with the manifest's canonical `target_url`; on non-200, HALT `API_ERROR` with status + response body.
  6. Write the CSV with canonical headers (every [04]-required column present). Use temp file + atomic rename.
  7. Read response header `x-api-units-cost-total-actual`; add to `manifest.quota_cost` (initialise to 0 if null); record per-pull cost in `manifest.pulls[]`. When the header is absent, record `null` for the pull and set `manifest.pulls[<i>].cost_warning`. Do not HALT on absent header.
  8. Update manifest via temp + atomic rename.
- `## Outputs` (file path written, manifest fields mutated).
- `## Verification` (≥3 binary checks).
- `## HALT Conditions`.

Endpoints (pinned, no parenthetical alternatives):
- `data/ahrefs-anchors-pull` → `/site-explorer/anchors` (with `mode` parameter).
- `data/ahrefs-referring-domains-pull` → `/site-explorer/refdomains`.
- `data/ahrefs-backlinks-pull` → `/site-explorer/all-backlinks`.

### `phases/whole-skill-pull.md` shape

- YAML frontmatter.
- `## Purpose`.
- `## Required Inputs` — `manifest_path` from `handoff.inputs.manifest_path`. HALT `MISSING_INPUT: manifest_path` if absent. Do not glob for newest run.
- `## Procedure`:
  1. Resolve `manifest_path`. HALT on absent.
  2. Read `manifest.input_source`.
  3. **API mode** (`input_source == "ahrefs-api"`): dispatch `data/ahrefs-anchors-pull` → `data/ahrefs-referring-domains-pull` → `data/ahrefs-backlinks-pull` → `data/csv-normalise`. Propagate any HALT from leaf subroutines.
  4. **CSV mode** (`input_source == "user-csv"`): dispatch `data/csv-normalise` only. ([04]'s `prep/csv-ingest-doctor` has already validated the bundle in setup.)
  5. Return the `BacklinkPull` produced by `data/csv-normalise` to the caller.
- `## Outputs` — `BacklinkPull` returned to caller.
- `## HALT Conditions` — `MISSING_INPUT: manifest_path`, plus propagation from leaves.

### `SKILL.md` dispatch update

In `test-audit-backlink-portfolio/SKILL.md`:
- `## Dispatch` section: `scope=pull` reads `subroutines/phases/whole-skill-pull.md` inline (mirrors the existing `scope=setup` reading `phases/whole-skill-setup.md`).
- Subroutine table: extend with `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, `data/csv-normalise`, `phases/whole-skill-pull` (lexicographic order; `meta-update-skill-subroutines` writes these automatically).
- `scope=analysis` and `scope=review` remain scaffold-stops. Setup behavior unchanged.

### Fixture composition

`.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`:

- `manifest.json`:
  - `site_slug: "fixture-pestpro.test"`
  - `target_url: "https://fixture-pestpro.test/"`
  - `pulled_at: "2026-04-29T12:00:00Z"`
  - `input_source: "user-csv"`
  - `quota_cost: null`
  - `target_site_tokens` structured block with `domain_tokens`, `brand_tokens`, `location_tokens`, `service_tokens`, `competitor_domain_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy`, matching `prep/target-resolution.md`.
  - `unknown_headers: { anchors: [], referring_domains: [], backlinks: [] }`

- `raw/backlinks.csv` (per-link; cluster definitions reframed around composite toxicity, no numeric SS bands):
  - 80 branded baseline: `is_spam=false`, dofollow, varied DR, varied traffic 100–50000.
  - 30 exact-match: `is_spam=false`, dofollow, varied DR, varied traffic.
  - 25 naked URL: `is_spam=false`, dofollow, varied DR, varied traffic 50–10000.
  - 20 generic: `is_spam=false`, mixed nofollow.
  - 50 surge cluster: `is_spam=false`, mid-low DR (sub-30), tight `first_seen_link` window (2026-03-15 / 2026-03-22), low traffic, repetitive anchor strings, dofollow.
  - 30 context-fingerprint: `is_spam=false`, dofollow, low traffic, crafted `snippet_left`/`snippet_right` with rare-word overlap.
  - 15 off-topic: `is_spam=false`, dofollow on low DR sources (sub-15), low traffic, refdomain off-topic relative to `target_site_tokens`.
  - 10 explicit toxic: `is_spam=true`, low DR (sub-10), narrow `first_seen_link`, off-topic anchors, low traffic.
  - 5 sponsored examples: `is_spam=false`, `link_type="text"`, `rel_attributes.sponsored=true`.
  - 5 UGC examples: `is_spam=false`, `link_type="text"`, `rel_attributes.ugc=true`.
  - **Total: 270 per-link rows.** A sparse subset (~20 rows) carries `spam_score_raw` populated to exercise the optional CSV-enrichment path; the cluster's identity is the composite signal, not the raw score.

- `raw/anchors.csv` (aggregate): one row per unique anchor string across `raw/backlinks.csv`, with `links_to_target`, `refdomains`, `refpages`, `dofollow_links`, `top_domain_rating`, `first_seen`, `last_seen`, `is_spam` derived from the underlying per-link cluster math. Exact aggregate row count is whatever falls out of the per-link distribution; `INDEX.md` enumerates it precisely and the verifier asserts it.

- `raw/referring-domains.csv` (aggregate): one row per unique referring domain in `raw/backlinks.csv`. Exact row count enumerated in `INDEX.md` and verified.

- `expected-normalised.json`: hand-written reference output of `data/csv-normalise` over the fixture, in canonicalised JSON form. The verifier compares byte-for-byte after canonicalisation. Used as a test oracle only; downstream subroutines bind to the in-memory `BacklinkPull`, never to this file.

- `INDEX.md`:
  - Exact per-cluster per-link counts for `raw/backlinks.csv` (sums to 270).
  - Exact aggregate row count for `raw/anchors.csv` and `raw/referring-domains.csv` derived from the per-link math.
  - Cluster-to-detector-pattern table (which cluster trips which downstream pattern in [06], [08], [10]/[11], [13], [15], [16]).
  - All synthetic domains use `.test` TLD per RFC 2606.

## Risks

Severity-ordered:

1. **Required-set drift between [04] and [05] (HIGH).** If `prep/csv-ingest-doctor.md` evolves between issues, `data/csv-normalise.md`'s required-set silently desyncs. **Mitigation:** the skill-local verifier parses both markdown files and hard-fails when required-sets diverge for any of the three CSVs. The check is mechanical, not a prose convention. When the required-set legitimately changes, both files are touched in the same slice and the verifier confirms parity.

2. **Ahrefs export header drift (HIGH).** The alias map will go stale as Ahrefs ships new product versions. **Mitigation:** `manifest.unknown_headers` logs every unrecognised header per pull. A periodic sweep of recent runs surfaces stale alias maps without breaking active runs. New aliases land in `data/csv-normalise.md`'s `## Alias Map` section as a normal contract update.

3. **Pull phase unreachable from Direct Mode (HIGH).** If implementation only ships subroutines without flipping `scope=pull`, the blueprint's pull phase remains a scaffold-stop and the issue's stated outcome is not actually met. **Mitigation:** `phases/whole-skill-pull.md` and the `SKILL.md` dispatch flip are first-class deliverables, not optional. The repo-gate `bun run skills:scan --json` validates the dispatch table after the change.

4. **Aggregate-row enrichment fields not yet pinned (MEDIUM).** Planning synthesis enriched `AnchorSummaryRow` and `ReferringDomainRow` beyond [04]'s minimum (e.g., `dofollow_links`, `top_domain_rating`, `traffic_domain`, `is_spam`). Field selection must match what Ahrefs v3 endpoints actually return. **Mitigation:** Phase 1 (Reference acquisition) confirms the endpoint response shape against current Ahrefs v3 docs and pins the field list before authoring `data/csv-normalise.md`. If a planned field is not returned, raise it as an addendum rather than inventing the field.

5. **Rel-attribute parsing ambiguity (MEDIUM).** Ahrefs has used multiple field names across exports (`is_nofollow` vs `nofollow` vs `link_attribute=nofollow`). **Mitigation:** alias map covers known variants. When neither `is_nofollow` nor `is_dofollow` is present, default `rel_attributes.nofollow=false` and log the source's missing column under `manifest.unknown_headers` so the analyst can audit. The verifier's rel-attribute test exercises the explicit-`is_nofollow` path and the derived-from-`is_dofollow` path.

6. **Fixture leaking real customer data (MEDIUM).** A copy-paste from a real export could ship real domains. **Mitigation:** `.test` TLD leak guard in the verifier; fictitious referring-domain names; QA reviewer pass also greps for known real domains.

7. **`expected-normalised.json` becoming a runtime artifact (LOW–MEDIUM).** Future maintainers might be tempted to load the JSON snapshot at runtime instead of running `data/csv-normalise`. **Mitigation:** the explicit `## Outputs` sentence in `data/csv-normalise.md` (*"does not write the value to disk … test oracle, not a runtime artifact"*); the snapshot lives only under `kit/fixtures/canonical-pull/` and has no `outputs_written` entry in any subroutine's frontmatter.

8. **Quota-cost header absent (LOW).** Ahrefs may omit `x-api-units-cost-total-actual` on rate-limit or error responses. **Mitigation:** record `null` for that pull's contribution and log to `manifest.pulls[].cost_warning`. Do not HALT — quota accumulation is a reporting feature, not a correctness gate. Verifier's quota-cost-absence test exercises this path.

9. **`link_id` collision (LOW).** Two records sharing `(url_from, url_to, anchor)` is unlikely. **Mitigation:** `sha1(url_from + "|" + url_to + "|" + anchor)`; treat collisions as semantically identical for downstream analysis (same source page → same target page → same anchor text). Document this in `data/csv-normalise.md`'s contract.

10. **Subroutine ordering coupling (LOW).** API mode requires the three pulls before `data/csv-normalise`. **Mitigation:** `phases/whole-skill-pull.md` enforces order; `data/csv-normalise` HALTs `MISSING_*_CSV` if a required CSV is absent.

## Ordered execution structure

**Phase 1 — Reference acquisition.**
1. Re-read `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`. Capture required-set per CSV verbatim.
2. Capture Ahrefs v3 endpoint schemas for `/site-explorer/anchors`, `/site-explorer/refdomains`, `/site-explorer/all-backlinks` (field names, types, mode parameters).
3. Confirm aggregate-row enrichment fields (`dofollow_links`, `top_domain_rating`, `traffic_domain`, `is_spam` on aggregate rows, etc.) are returned by the corresponding endpoints. If any planned field is not returned, add an addendum and adjust the contract before Phase 2.
4. Capture Ahrefs response header `x-api-units-cost-total-actual` shape.
5. Read existing Buffalo anchor export at `.spec/workspaces/seo/deliverables/` for canonical column shape ground-truth.
6. Re-read existing prep subroutines (`ahrefs-credentials-doctor`, `csv-ingest-doctor`, `input-source-select`, `target-resolution`, `justification-gate`) and `phases/whole-skill-setup.md` to capture frontmatter shape, manifest-mutation discipline (temp file + atomic rename), and HALT-naming conventions.

**Phase 2 — Author leaf subroutine docs.**
7. Author `subroutines/data/ahrefs-anchors-pull.md`.
8. Author `subroutines/data/ahrefs-referring-domains-pull.md`.
9. Author `subroutines/data/ahrefs-backlinks-pull.md`.
10. Author `subroutines/data/csv-normalise.md`. Include the required-column block as a verbatim visible mirror of `prep/csv-ingest-doctor.md`. Include the full `BacklinkPull` shape, the alias map, the rel-attribute parsing rule (`is_nofollow` preferred, `is_dofollow` derived, raw `is_dofollow` preserved in `extra`), the unknown-header handling, the `link_id` derivation, and the explicit `## Outputs` sentence pinning the runtime-vs-fixture distinction.

**Phase 3 — Author orchestrator.**
11. Author `subroutines/phases/whole-skill-pull.md` mirroring `phases/whole-skill-setup.md`'s structure. Require `manifest_path` from handoff inputs; HALT on absent; do not glob.

**Phase 4 — Author fixture set.**
12. Write `kit/fixtures/canonical-pull/manifest.json` with `target_site_tokens` and `unknown_headers` initialised to empty arrays.
13. Generate `raw/backlinks.csv` (270 per-link rows across the ten clusters above; toxicity encoded via composite signals, not numeric SS bands; sparse subset carries `spam_score_raw`).
14. Derive `raw/anchors.csv` (aggregate, one row per unique anchor in `raw/backlinks.csv`).
15. Derive `raw/referring-domains.csv` (aggregate, one row per unique referring domain in `raw/backlinks.csv`).
16. Hand-write `expected-normalised.json` matching what `data/csv-normalise` will return for the fixture (canonicalised JSON form).
17. Write `kit/fixtures/canonical-pull/INDEX.md` with exact per-cluster row counts, the aggregate row counts, the cluster-to-detector-pattern table, and the `.test` TLD note.

**Phase 5 — `SKILL.md` dispatch update.**
18. Update `test-audit-backlink-portfolio/SKILL.md` `## Dispatch` so `scope=pull` reads `subroutines/phases/whole-skill-pull.md` inline.
19. Confirm setup behavior unchanged; confirm `scope=analysis` and `scope=review` remain scaffold-stops.

**Phase 6 — Registration.**
20. Author one `subroutine_spec.yaml` per new subroutine using `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`.
21. Run `meta-update-skill-subroutines` five times (four `data/*` + `phases/whole-skill-pull`).
22. Verify the SKILL.md subroutine table reflects the new entries lexicographically.

**Phase 7 — Skill-local verifier.**
23. Author `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` with the eleven checks enumerated under "Skill-local verifier" in `## Implementation scope`.

**Phase 8 — Verification.**
24. Run the skill-local verifier; confirm all eleven checks pass.
25. Run `bun run skills:scan --json`; confirm registry validates after subroutine registration.
26. Run `bun run hooks:typecheck`; confirm clean.
27. Run `bun run framework:verify`; confirm clean (this is required because `SKILL.md` dispatch shape changed).

**Phase 9 — QA reviewer pass.**
28. Mandatory single QA reviewer-agent pass before sign-off (per `implement-issue` skill standard). Reviewer inspects subroutine YAML conformance, manifest-mutation discipline (temp + atomic rename), HALT condition completeness, dispatcher wiring, fixture composition, `INDEX.md` cluster counts, `.test` TLD leak guard, and round-trip assertion.

## Review Addendum

- Last review date: 2026-04-30
- Checked by agent: Claude (check-issue)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: C-ready-05-backlink-audit-data-pulls; check-issue advances to D-merge.
- Summary: Independent check-issue review confirms Codex's QA work. All five subroutines, the orchestrator, the SKILL.md `scope=pull` flip, the fixture set, the `expected-normalised.json` oracle, and the skill-local verifier ship correctly. The skill-local verifier passes all nine assertions. `bun run hooks:typecheck` is clean. `bun run skills:scan --json` reports `test-audit-backlink-portfolio: COMPLIANT` with zero scanner findings for the skill itself. `bun run framework:verify` exits non-zero solely because of the pre-existing missing `issues/skill-shape-migration/README.md` tracker (residue of issue 08 cleanup); this failure exists in main without [05]'s changes and is not [05]'s responsibility. The `target_site_tokens` shape that Codex's QA pass corrected matches `prep/target-resolution.md`'s actual upstream output (structured block, not flat `string[]`) — the synthesis brief's `string[]` was a synthesis-time error, and Codex's structured form is the correct contract. No issue-owned work remains.

### Fix Checklist
- [x] Implementation contract is complete. (No new fixes required.)
  - [x] Five subroutines registered (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, `data/csv-normalise`, `phases/whole-skill-pull`); all IDs are exactly two segments.
  - [x] `SKILL.md` `scope=pull` flipped to dispatch `phases/whole-skill-pull` inline; setup behaviour preserved; analysis and review remain scaffold-stops.
  - [x] `data/csv-normalise.md` `## Required CSV Columns` block matches `prep/csv-ingest-doctor.md` verbatim for all three CSVs; required-set parity is asserted by the verifier (`assert_required_parity`).
  - [x] `data/csv-normalise.md` `## Outputs` contains the explicit *"does not write the value to disk … test oracle, not a runtime artifact"* sentence.
  - [x] `BacklinkRow` has no typed `is_dofollow` field; raw column is preserved in `extra`; `rel_attributes.nofollow` is derived per the documented rule. Verifier `assert_contract_examples` enforces this.
  - [x] Endpoint for per-link records is exactly `/site-explorer/all-backlinks` in `data/ahrefs-backlinks-pull.md`.
  - [x] `phases/whole-skill-pull.md` HALTs `MISSING_INPUT: manifest_path` from `handoff.inputs.manifest_path`; no globbing.
  - [x] Manifest mutations use temp file + atomic rename, matching existing prep subroutines.
  - [x] Fixture under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`. 270 backlink rows in 10 clusters (80+30+25+20+50+30+15+10+5+5), 32 aggregate anchor rows, 270 referring-domain rows. `INDEX.md` enumerates exact counts; verifier asserts them.
  - [x] All synthetic domains use `.test` TLD; verifier `assert_test_tld_only` passes.
  - [x] `expected-normalised.json` round-trip passes byte-for-byte after canonicalisation; verifier `assert_round_trip` passes.
  - [x] Quota-cost accumulation and absence simulation tests pass; verifier `assert_quota_simulation` passes.
  - [x] Header alias resolution and missing-column rejection tests pass; verifier `assert_alias_resolution` and `assert_missing_column_rejection` pass.
  - [x] `target_site_tokens` structured shape matches `prep/target-resolution.md`'s output (verified by reading the upstream subroutine on disk); verifier `assert_target_site_tokens_shape` enforces it.
- [x] Repo gates verified.
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` → `canonical pull fixture verification passed`.
  - [x] `bun run hooks:typecheck` → exit 0.
  - [x] `bun run skills:scan --json` → `test-audit-backlink-portfolio: COMPLIANT` with all five shape checks `ok`.
  - [x] `bun run framework:verify` → exits non-zero, but the only failures are `T-LIVE` and `T-LIVE-CLI` traced to the missing `issues/skill-shape-migration/README.md` tracker (pre-existing in main; not [05]'s responsibility). Documented as not blocking.

## Regression checklist

- [x] `prep/csv-ingest-doctor.md` required-set unchanged or updated in this slice with parity verifier still passing.
- [x] `BacklinkPull` shape matches the planning brief verbatim (`AnchorSummaryRow` + `ReferringDomainRow` + `BacklinkRow`, `is_spam` boolean core, `spam_score_raw` optional, `link_type` + `rel_attributes` split, `extra` per source file, `manifest.unknown_headers` per source file).
- [x] No typed `is_dofollow` field on `BacklinkRow`; raw column preserved in `extra`; `rel_attributes.nofollow` derived per the documented rule.
- [x] All five subroutines (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, `data/csv-normalise`, `phases/whole-skill-pull`) registered under `test-audit-backlink-portfolio`.
- [x] All subroutine IDs are exactly two segments (`data/<name>`, `phases/<name>`); no nested `<name>/SUBROUTINE.md` paths.
- [x] `SKILL.md` `scope=pull` flipped from scaffold-stop to inline dispatch; setup behavior unchanged; `scope=analysis` and `scope=review` remain scaffold-stops.
- [x] Fixture under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`, not repo-root `kit/`.
- [x] No real Ahrefs data, no real customer data, in fixtures.
- [x] All synthetic domains use `.test` TLD (verifier leak guard passes).
- [x] `INDEX.md` enumerates exact per-cluster row counts; verifier asserts both per-link and aggregate counts.
- [x] `expected-normalised.json` exists under `kit/fixtures/canonical-pull/`; round-trip verifier compares byte-for-byte after canonicalisation.
- [x] `data/csv-normalise.md` `## Outputs` block contains the explicit *"does not write the value to disk … test oracle, not a runtime artifact"* sentence.
- [x] Quota cost is read from `x-api-units-cost-total-actual`, not estimated. Accumulation and absence paths both verified.
- [x] Endpoint for per-link records is `/site-explorer/all-backlinks` exactly (no parenthetical alternatives).
- [x] `phases/whole-skill-pull` HALTs `MISSING_INPUT: manifest_path` when absent; does not glob for newest run.
- [x] Manifest mutations use temp file + atomic rename, matching existing prep subroutines.
- [x] No live API run was performed during implementation or verification.
- [x] Issue-owned verification is clean: `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` passes, `bun run hooks:typecheck` passes, and `bun run skills:scan --json` reports zero findings for `test-audit-backlink-portfolio`; full repo gates remain blocked by the unrelated missing tracker file.
- [x] No downstream sub-issue's contract assumptions are violated (cross-check against [15]'s `analysis/ahrefs-spam-signals` brief and [16]'s 4-tier classifier brief).

## Rollout notes

- This sub-issue ships only contracts, fixtures, and dispatch wiring. No live runtime is exercised.
- First live API run is gated behind [14] and explicit user opt-in. Implementation does not change that gate.
- Downstream sub-issues ([06], [08], [09], [10], [11], [13], [15], [16]) start consuming the in-memory `BacklinkPull` shape after this lands. Any post-merge contract change requires a coordinated update across consumers.
- `scope=analysis` and `scope=review` remain scaffold-stops; their own issues will flip them later using the same orchestrator pattern.

## Done means

1. Five subroutine docs exist (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, `data/csv-normalise`, `phases/whole-skill-pull`) under `.claude/skills/test-audit-backlink-portfolio/subroutines/` and are registered.
2. `test-audit-backlink-portfolio/SKILL.md` `scope=pull` dispatches `phases/whole-skill-pull.md` inline; setup unchanged; analysis/review remain scaffold-stops.
3. The fixture set exists under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` with the documented cluster composition, `expected-normalised.json` reference, and `INDEX.md` cluster table with exact counts.
4. The skill-local verifier (`scripts/verify-canonical-pull-fixture.py`) passes all eleven checks: required-set parity, fixture row counts, `.test` leak guard, byte-for-byte round-trip, missing-column rejection, alias resolution, rel-attribute parsing, `is_spam` boolean parse, `spam_score_raw` preservation, quota-cost accumulation, quota-cost absence.
5. Issue-owned verification is clean: `bun run hooks:typecheck` passes, `bun run skills:scan --json` reports zero findings for `test-audit-backlink-portfolio`, and the full repo-gate failure is documented as the unrelated missing `issues/skill-shape-migration/README.md` tracker.
6. Mandatory single QA reviewer-agent pass completed.
7. No live API run was needed.
8. A planner for [06]/[08]/[09]/[10]/[11]/[13]/[15]/[16] can run the canonical fixture through `data/csv-normalise` from Direct Mode and develop offline against the in-memory `BacklinkPull`.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding.
- 2026-04-30: Inherited-intent snapshot and execution scaffolding seeded from the finalized planning brief after planning synthesis was approved. Implementation phase begins.
- 2026-04-30: Both implementation consultants wrote independent positions. Codex grounded path-and-reachability corrections (flat `data/<name>.md`, `phases/whole-skill-pull.md`, `scope=pull` dispatch flip) plus contract floor anchored on [04]'s required-set. Claude grounded the canonical naming axis (Ahrefs v3 API names), the full `BacklinkPull` shape, the alias-map mechanism, the fixture-as-calibration-substrate principle, and the runtime-vs-fixture distinction (`expected-normalised.json` as oracle).
- 2026-04-30: First rebuttal round. Claude conceded four items (drift verifier replaces prose convention; bun-run repo-gate wiring; `.test` TLD over `.fixture.invalid`; `manifest_path` HALT discipline in `phases/whole-skill-pull`); clarified one (fixture cluster counts in `INDEX.md`); defended two (`expected-normalised.json` for byte-for-byte round-trip; quota-cost accumulation + absence simulation tests). Codex's rebuttal raised eight points anchored on contract preservation against the synthesized planning brief.
- 2026-04-30: Second rebuttal round at user's explicit deeper-debate request. Claude conceded four further items (drop typed `is_dofollow`; reframe fixture toxicity around composite signals not numeric SS bands; pin endpoint to `/site-explorer/all-backlinks` exactly; defer aggregate-row enrichment field selection to Phase 1 reference acquisition). Codex's second-round addendum accepted all four of Claude's defended verification additions and added one guardrail (runtime contract is in-memory `BacklinkPull`; `expected-normalised.json` is a fixture-only oracle).
- 2026-04-30: Third rebuttal round at user's explicit further-rebuttal request. Claude affirmed all four of Codex's acceptances and the runtime-vs-fixture guardrail, proposing the explicit `## Outputs` sentence inside `data/csv-normalise.md`. Both consultants converged on "synthesize now."
- 2026-04-30: Implementation synthesis completed. `plan.md` rewritten as the merged execution brief. No fork remains. Phase advances toward `I-ready` upon user approval.
- 2026-04-30: Codex QA review pass. The combined `is_nofollow=true` + `is_sponsored=true` verifier case was added and `verify-canonical-pull-fixture.py` still passed. Review remains blocked on `target_site_tokens` shape drift against current [04]/[16] contracts; repo gates also remain blocked by the unrelated missing `issues/skill-shape-migration/README.md` tracker.
- 2026-04-30: Codex repaired the QA blocker by preserving the structured `target_site_tokens` manifest block in `data/csv-normalise.md`, `kit/fixtures/canonical-pull/manifest.json`, and `expected-normalised.json`. The verifier now asserts the structured token shape and passes.
- 2026-04-30: Codex second QA review pass. The repaired `target_site_tokens` block was checked against `prep/target-resolution.md`, [16]'s structured manifest example, the fixture manifest, the normalised oracle, and the verifier. No issue-owned findings remain. `bun run skills:scan --json` still exits 1 only because the unrelated `issues/skill-shape-migration/README.md` tracker is missing; `test-audit-backlink-portfolio` has zero scanner findings.
- 2026-04-30: Independent check-issue review by Claude. Inspected SKILL.md diff, all four data subroutines, `phases/whole-skill-pull.md`, `data/csv-normalise.md` against `prep/csv-ingest-doctor.md` for required-set parity, `target_site_tokens` shape against `prep/target-resolution.md`'s upstream output, fixture row counts against `INDEX.md`, and the `expected-normalised.json` oracle. Ran the skill-local verifier (passed), `bun run hooks:typecheck` (exit 0), `bun run skills:scan --json` (`test-audit-backlink-portfolio: COMPLIANT`), and `bun run framework:verify` (failures traced to the pre-existing missing `issues/skill-shape-migration/README.md` tracker, not [05]'s changes). Confirmed `target_site_tokens` structured shape is correct against `prep/target-resolution.md`; the synthesis brief's `string[]` was a synthesis-time error which Codex correctly fixed during implementation QA. No issue-owned findings. Issue advances `C-ready -> D-merge` in both checkouts.
