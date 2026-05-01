# Position

The planning brief's BacklinkPull shape is sound as a downstream contract, but the inherited `planning/plan.md` on disk still encodes pre-synthesis field names that **diverge from the canonical names [04]'s `csv-ingest-doctor.md` already pins to Ahrefs v3 API response fields**. Implementing the brief verbatim would land [05] on names that the upstream preflight doctor will not recognise, breaking the round-trip the brief itself demands.

The lowest-net-complexity implementation aligns one canonical naming axis (Ahrefs v3 API field names) across [04]'s doctor, [05]'s normalised in-memory shape, and the synthetic fixture CSV headers. Everything else — four subroutines, one normaliser, one canonical fixture set, registration via `meta-update-skill-subroutines`, manifest mutation discipline copied from existing prep subroutines — falls out of that one alignment decision.

Concrete contract corrections required before implementation can land:

1. **`anchors.csv` is aggregate, not per-link.** Ahrefs v3 `/site-explorer/anchors` returns one row per anchor text with `anchor`, `links_to_target`, `refdomains`, `refpages`. The brief's `AnchorRow` carries `referring_url`, `first_seen`, `last_seen`, `domain_rating`, `url_rating` — those are per-link fields and belong in `BacklinkRow`. Split: `AnchorSummaryRow` (aggregate, fields above) and keep `BacklinkRow` for per-link records.
2. **Spam signal is boolean, not numeric.** Ahrefs v3 backlinks payload exposes `is_spam: boolean`, not a 0–100 `ahrefs_spam_score`. Carry `is_spam: boolean | null` as the typed core and preserve any raw spam-score export string from CSV mode under an optional `spam_score_raw?: string` so [15] can still grade if a future Ahrefs export ships a numeric column.
3. **`link_type` ≠ rel attributes.** Ahrefs v3 returns `link_type` (kind: text, image, redirect, frame, canonical, alternate, rss, form) plus independent boolean fields for follow/UGC/sponsored. The brief collapses both into one enum. Split: `link_type: string` for kind, `rel_attributes: { nofollow, ugc, sponsored }` for rel flags. Preserve `is_dofollow` because [04]'s doctor already requires it as a column.
4. **Endpoint name correction.** Ahrefs v3 uses `/site-explorer/anchors`, `/site-explorer/refdomains`, `/site-explorer/all-backlinks` (or `/site-explorer/backlinks` per cursor variant). The brief's `anchors-by-subdomain` does not exist as an endpoint slug.
5. **Required-column alignment with [04].** The CSV column headers the API-mode subroutines write must include — at minimum — every column [04]'s `csv-ingest-doctor.md` requires (`anchor`, `links_to_target`, `refdomains`, `refpages` for anchors; `domain`, `domain_rating`, `links_to_target`, `first_seen`, `last_seen` for refdomains; `url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow` for backlinks). Any deviation breaks the round-trip acceptance criterion.

# Recommended Direction

## Canonical naming axis

Use Ahrefs v3 API response field names as the canonical column-and-key names everywhere. `csv-normalise` accepts a small alias map for known historical export header variants (e.g., `target_url ↔ url_to`, `referring_url ↔ url_from`) but emits the canonical names into the in-memory `BacklinkPull` shape.

This makes [04]'s required-set and [05]'s normalised shape names identical. No translation layer is needed inside the analysis tree.

## Aligned in-memory shape

```typescript
interface BacklinkPull {
  manifest: {
    run_id: string;
    site_slug: string;
    target_url: string;
    pulled_at: string;
    input_source: "ahrefs-api" | "user-csv";
    quota_cost: number | null;
    competitor_slug?: string;
    target_site_tokens?: string[];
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
  extra: Record<string, string>;
}

interface ReferringDomainRow {
  domain: string;
  domain_rating: number;
  links_to_target: number;
  first_seen: string;
  last_seen: string;
  extra: Record<string, string>;
}

interface BacklinkRow {
  link_id: string;                       // sha1(url_from + url_to + anchor)
  url_from: string;
  url_from_domain: string;
  url_to: string;
  anchor: string;
  link_type: string;                     // "text" | "image" | "redirect" | "frame" | "canonical" | "alternate" | "rss" | "form" | other
  rel_attributes: {
    nofollow: boolean;
    ugc: boolean;
    sponsored: boolean;
  };
  is_dofollow: boolean;
  is_redirect: boolean;
  is_spam: boolean | null;
  spam_score_raw?: string;
  domain_rating_source: number;
  url_rating_source: number;
  traffic: number | null;                // estimated source page traffic
  first_seen_link: string;
  last_visited: string;
  last_seen: string;
  link_status: "live" | "lost" | "broken" | string;
  snippet_left?: string;
  snippet_right?: string;
  extra: Record<string, string>;
}
```

`extra` per row catches Ahrefs columns we don't bind to the typed shape (kept verbatim, never silently dropped). `manifest.unknown_headers` records any header `csv-normalise` saw but did not understand, so the alias map's staleness becomes visible without halting the run.

## Subroutine layout (four files)

Place under `/.claude/skills/test-audit-backlink-portfolio/subroutines/data/`:

- `data/ahrefs-anchors-pull.md`
- `data/ahrefs-referring-domains-pull.md`
- `data/ahrefs-backlinks-pull.md`
- `data/csv-normalise.md`

Each follows the existing prep-subroutine pattern (YAML frontmatter naming `name`, `parent_skill`, `version`, `subroutine_kind`, `description`, `inputs`, `outputs_written`, `outputs`; markdown body with `## Purpose`, `## Required Inputs`, `## Procedure`, `## Outputs`, `## Verification`, `## HALT Conditions`).

### Manifest mutation discipline

Every subroutine that mutates `manifest.json` uses read-modify-write through a temp file in the same directory followed by atomic rename, exactly as `prep/ahrefs-credentials-doctor`, `prep/csv-ingest-doctor`, and `prep/input-source-select` already do. No partial in-place edits.

### `data/ahrefs-anchors-pull` procedure essentials

1. Validate `manifest_path`; HALT `MISSING_INPUT` otherwise.
2. Read manifest; HALT `INPUT_SOURCE_MISMATCH` unless `input_source == ahrefs-api`.
3. Read `AHREFS_API_KEY`; HALT `MISSING_API_KEY` if absent.
4. Resolve `raw_dir` from manifest fields (`seo/<site_slug>/backlink-pulls/<run_id>/raw/`); HALT `WORKSPACE_NOT_FOUND` if absent.
5. Call `/site-explorer/anchors` with the manifest's canonical `target_url`; on non-200, HALT `API_ERROR` with status + response body.
6. Write `raw/anchors.csv` with canonical headers including all [04]-required columns. Use temp file + atomic rename.
7. Read `x-api-units-cost-total-actual` response header; add to `manifest.quota_cost` (initialise to 0 if null), record per-pull cost in `manifest.pulls[]` log.
8. Update manifest via temp + atomic rename.

`data/ahrefs-referring-domains-pull` and `data/ahrefs-backlinks-pull` mirror the shape — same HALT discipline, same manifest-mutation discipline, same quota-cost accumulation, different endpoint and CSV target.

### `data/csv-normalise` procedure essentials

1. Validate `manifest_path`; HALT `MISSING_INPUT` otherwise.
2. Read manifest. Resolve `raw_dir`. (Both API mode and CSV mode flow through here.)
3. Load `raw/anchors.csv`, `raw/referring-domains.csv`, `raw/backlinks.csv`. HALT `MISSING_*_CSV` per file when absent.
4. Read header row of each file. Apply alias map (a small closed table the subroutine documents inline) to translate known historical Ahrefs export header names to canonical Ahrefs v3 names. Record any unrecognised header under `manifest.unknown_headers.<file>`.
5. HALT `HEADER_REQUIRED_COLUMN_MISSING` per file when any [04]-required column is still absent after alias resolution. Halt message must list the file and the missing canonical column names — same shape [04]'s doctor uses.
6. Parse rows into `AnchorSummaryRow[]`, `ReferringDomainRow[]`, `BacklinkRow[]`. For each `BacklinkRow`:
   - Compute `link_id = sha1(url_from + "|" + url_to + "|" + anchor)`.
   - Derive `rel_attributes` from `is_nofollow`, `is_ugc`, `is_sponsored` columns when present; default each to `false` when absent (these are independent attribute flags, defaulting to false matches Ahrefs' own absence-means-not-present semantics).
   - Carry `is_spam` directly when present as boolean; preserve raw spam-score string under `spam_score_raw` when the export ships a numeric column instead.
   - Carry every unbound column verbatim into `extra`.
7. Return the `BacklinkPull` value to the caller. Do not write the in-memory shape to disk — it is a runtime contract, not an artifact.

## Fixture location

`/.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`. This sits alongside the existing `kit/data-studies/`, `kit/patent-reference/`, `kit/humanizer-contract/` directories — same kit ownership, same `INDEX.md` discoverability convention, no parallel `kit/` tree.

Files:

- `manifest.json` — synthetic site slug (e.g., `pestpro-fixture`), fake ISO-8601 timestamp, `input_source: "user-csv"`, `target_site_tokens` populated with synthetic vocabulary so [16]'s tier classifier can exercise the fixture without needing a separate fixture. `unknown_headers` initialised to empty arrays. `quota_cost: null`.
- `raw/anchors.csv` — aggregate rows. ~80 anchor texts, headers: `anchor,links_to_target,refdomains,refpages` plus optional Ahrefs columns `top_anchor,first_seen,last_seen` carried verbatim into `extra`.
- `raw/referring-domains.csv` — ~40 referring domain rows.
- `raw/backlinks.csv` — ~270 per-link rows seeded across the planning brief's clusters: branded baseline (~80), surge cluster (~30), context-fingerprint cluster (~25), off-topic cluster (~20), clean editorial (~50), explicit toxic SS≥80 (~30), sponsored/UGC examples (~15), redirects (~10), broken (~5), lost (~5).
- `README.md` (or `INDEX.md`) — documents which clusters trigger which downstream patterns ([06] anchor classes, [08] detector clusters, [13] validators, [15] spam graders, [16] tier classifier).

The `INDEX.md` filename is preferable for consistency with the kit's existing `data-studies/INDEX.md` and `patent-reference/INDEX.md`.

## Pull-scope dispatch wiring

Currently the parent `SKILL.md` keeps `scope=pull` as a scaffold-stop. Implementation needs:

- A new `subroutines/phases/whole-skill-pull.md` dispatcher that orchestrates the four subroutines in order: source-select branch on `manifest.input_source` → API mode runs the three pull subroutines then `csv-normalise`; CSV mode skips the API pulls and runs `csv-normalise` directly.
- Update `test-audit-backlink-portfolio/SKILL.md` `## Dispatch` so `scope=pull` reads `phases/whole-skill-pull.md` inline (mirrors how `scope=setup` already dispatches `phases/whole-skill-setup.md`).
- Extend the SKILL.md subroutine table with the five new entries (`phases/whole-skill-pull` plus the four `data/*`).

## Registration

Run `meta-update-skill-subroutines` once per subroutine using `kit/subroutine-spec-template.yaml` as the template. Five total runs (one per `data/*` and one for `phases/whole-skill-pull`). Each spec emits the `skill_table_update` entry, so the SKILL.md table updates lexicographically without manual editing.

## Verification harness

Three concrete checks, each runnable without live API:

1. **Round-trip equivalence.** Take the canonical fixture's three CSVs, run `csv-normalise`, assert the resulting `BacklinkPull` matches a hand-written reference TypeScript value (or JSON snapshot) at `kit/fixtures/canonical-pull/expected-normalised.json`.
2. **Missing-column rejection.** Mutate a fixture copy by stripping one [04]-required column from each CSV; assert `csv-normalise` HALTs with `HEADER_REQUIRED_COLUMN_MISSING` listing the same file and column the [04] doctor would.
3. **Header alias resolution.** Mutate a fixture copy by renaming canonical headers to known historical Ahrefs export variants (e.g., `target_url → url_to` already canonical, but `referring_url → url_from`); assert `csv-normalise` succeeds and `manifest.unknown_headers.<file>` is empty for those known variants.

A reviewer agent (single QA pass per workflow rule) inspects subroutine YAML conformance against the schema, dispatcher wiring, and fixture composition before sign-off.

# Risks

Severity-ordered:

1. **[04] required-set drift (HIGH).** If [04]'s `csv-ingest-doctor.md` evolves between issues, [05]'s required-column list silently desyncs. **Mitigation:** `csv-normalise` reads its required-set from the same source-of-truth comment block in [04]'s doctor file (or both files reference a shared library file). At minimum, both files must list the canonical names in identical order so a future drift PR shows up in both diffs.
2. **Ahrefs export header drift (HIGH).** Ahrefs has shifted column names across product versions. The alias map will go stale. **Mitigation:** `manifest.unknown_headers` logs every unrecognised header per pull. A periodic sweep of recent runs surfaces stale alias maps without breaking active runs.
3. **Rel-attribute ambiguity (MEDIUM).** Ahrefs has used multiple field names for nofollow/ugc/sponsored across exports (`is_nofollow`, `nofollow`, `link_attribute=nofollow`). **Mitigation:** alias map covers known variants; `rel_attributes` defaults each flag to `false` when absent, and the absence is recorded under `unknown_headers` so the analyst can confirm whether the export was missing those columns or carrying them under a name the alias map missed.
4. **Fixture leaking real customer data (MEDIUM).** A copy-paste from the Buffalo Exterminators export could ship real domains. **Mitigation:** fixture domains use a synthetic TLD pattern (e.g., `*.fixture.invalid`); a precommit-style check (or the QA reviewer pass) greps the fixture for any non-`.invalid` TLDs and HALTs the merge if found.
5. **Quota-cost header absent (LOW).** If Ahrefs returns a 200 without `x-api-units-cost-total-actual`, the pull subroutine cannot accumulate cost. **Mitigation:** record `null` for that pull, log a warning under `manifest.pulls[].cost_warning`. Do not HALT — quota accumulation is a reporting feature, not a correctness gate.
6. **link_id collision (LOW).** Two different links genuinely sharing `(url_from, url_to, anchor)` tuple is unlikely but possible. **Mitigation:** sha1 the tuple; treat collision as semantically identical for downstream analysis (same source page → same target page → same anchor text). Document this in `csv-normalise`'s contract so [09]/[10] know dedup is on the link_id key.
7. **Subroutine ordering coupling (LOW).** `csv-normalise` depends on the three pull subroutines having run first in API mode. **Mitigation:** `phases/whole-skill-pull` dispatcher enforces order; `csv-normalise` HALTs `MISSING_*_CSV` if a required CSV is absent (same HALT shape as [04]'s doctor).
8. **Dispatcher inflation (LOW).** Adding a `whole-skill-pull` dispatcher risks growing the skill's dispatch tree. **Mitigation:** mirror `whole-skill-setup` exactly — purely orchestration, no procedure content of its own.

# Simpler Alternative

Skip the alias map entirely. Require `csv-normalise` to accept only the canonical Ahrefs v3 API field names the API-mode subroutines write. CSV mode users must rename their export columns to match before ingest.

**Tradeoff.** Smaller `csv-normalise` (no alias table to maintain). But the planning brief's `Findings (initial)` explicitly calls out that Ahrefs export column names have shifted across product versions — making the analyst rename columns by hand defeats the source-agnostic ingest goal. The alias map is the small-but-load-bearing piece that makes CSV mode actually usable. Reject this alternative.

A second simpler alternative — **emit the in-memory shape to disk as `normalised.json`** — would let downstream subroutines consume a flat artifact without rerunning `csv-normalise`. Reject this too: the planning brief explicitly treats the shape as a runtime contract, not an artifact, so caching it as JSON adds invalidation surface without removing any work (every consumer would still need to load and parse it).

# Checklist

**Phase 1 — Reference acquisition.**
- [ ] Re-read [04]'s `subroutines/prep/csv-ingest-doctor.md` and copy its required-column lists verbatim into `data/csv-normalise.md`'s `## Required CSV Columns` block (single source of truth or aligned mirror).
- [ ] Confirm Ahrefs v3 endpoint paths via Ahrefs API documentation: `/site-explorer/anchors`, `/site-explorer/refdomains`, `/site-explorer/all-backlinks` (or current equivalents).
- [ ] Confirm response field names per endpoint, especially `is_spam`, `is_dofollow`, `link_type`, `is_nofollow`, `is_ugc`, `is_sponsored`.
- [ ] Confirm quota-cost response header name (`x-api-units-cost-total-actual` or current equivalent).

**Phase 2 — Author subroutine docs.**
- [ ] `subroutines/data/ahrefs-anchors-pull.md` — YAML frontmatter, procedure (8 steps above), HALT conditions, verification (≥3 binary checks).
- [ ] `subroutines/data/ahrefs-referring-domains-pull.md` — same shape.
- [ ] `subroutines/data/ahrefs-backlinks-pull.md` — same shape.
- [ ] `subroutines/data/csv-normalise.md` — YAML frontmatter, alias map block, procedure (7 steps above), HALT conditions matching [04]'s doctor shape, verification.
- [ ] `subroutines/phases/whole-skill-pull.md` — dispatcher, scope guard, ordered subroutine dispatch, HALT propagation, checkpoint logging.

**Phase 3 — Author canonical fixture set.**
- [ ] `kit/fixtures/canonical-pull/manifest.json` — synthetic slug, fake timestamp, `input_source: user-csv`, `target_site_tokens`, `unknown_headers: { anchors: [], referring_domains: [], backlinks: [] }`.
- [ ] `kit/fixtures/canonical-pull/raw/anchors.csv` — aggregate rows (~80 anchors), all [04]-required columns plus alias-map test variants.
- [ ] `kit/fixtures/canonical-pull/raw/referring-domains.csv` — ~40 rows.
- [ ] `kit/fixtures/canonical-pull/raw/backlinks.csv` — ~270 per-link rows across seeded clusters, all [04]-required columns including `is_dofollow`, plus `is_nofollow`/`is_ugc`/`is_sponsored`/`is_spam`/`link_type`.
- [ ] `kit/fixtures/canonical-pull/expected-normalised.json` — hand-written reference output for round-trip assertion.
- [ ] `kit/fixtures/canonical-pull/INDEX.md` — cluster map for [06], [08], [13], [15], [16].
- [ ] All fixture domains use `*.fixture.invalid` TLD.

**Phase 4 — Registration.**
- [ ] Author one `subroutine_spec.yaml` per new subroutine using `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`.
- [ ] Run `meta-update-skill-subroutines` five times (four `data/*` plus one `phases/whole-skill-pull`).
- [ ] Verify `test-audit-backlink-portfolio/SKILL.md` subroutine table now lists all five entries lexicographically.

**Phase 5 — Dispatch wiring.**
- [ ] Update `SKILL.md` `## Dispatch` and `### 3. Dispatch Setup or Preserve Scaffold Stop` so `scope == pull` reads `subroutines/phases/whole-skill-pull.md` inline.
- [ ] Confirm `scope=analysis` and `scope=review` remain scaffold-stops (not [05]'s territory).

**Phase 6 — Verification.**
- [ ] Round-trip: `csv-normalise` against canonical fixture matches `expected-normalised.json` byte-for-byte after JSON canonicalisation.
- [ ] Missing-column rejection: stripping one required column from any CSV produces `HALT: HEADER_REQUIRED_COLUMN_MISSING: [file, columns]` matching [04]'s doctor shape.
- [ ] Header alias resolution: renaming canonical headers to known variants succeeds with `unknown_headers` empty.
- [ ] Quota-cost accumulation: simulate three pull responses with header values; assert `manifest.quota_cost` equals the sum.
- [ ] Quota-cost absence: simulate one response missing the header; assert pull does not HALT and `manifest.pulls[].cost_warning` is set.
- [ ] Fixture-leak guard: grep fixture files for any TLD that is not `.invalid`; assert zero matches.
- [ ] Run `scripts/kit-smoke-check.py` (existing script) and confirm it still passes after fixture additions.

**Phase 7 — Single QA reviewer pass.**
- [ ] Reviewer agent inspects subroutine YAML conformance, manifest-mutation discipline (temp+rename), HALT condition completeness, dispatcher wiring, fixture composition, and round-trip assertion. Block sign-off on any deviation.

**Preservation constraints (must not regress).**
- [ ] [04]'s `csv-ingest-doctor.md` required-column lists remain authoritative; [05] aligns to them rather than redefining.
- [ ] Existing prep subroutines (`ahrefs-credentials-doctor`, `csv-ingest-doctor`, `input-source-select`, `target-resolution`, `justification-gate`) are not modified.
- [ ] `phases/whole-skill-setup.md` is not modified.
- [ ] `scope=analysis` and `scope=review` remain scaffold-stops.
- [ ] No live Ahrefs API calls during implementation or verification.
- [ ] No real customer data in any fixture.

## Rebuttal Addendum

Codex and I converge on the load-bearing decisions: flat two-segment subroutine files (`subroutines/data/<name>.md`, not nested `<name>/SUBROUTINE.md`), the `BacklinkPull` contract shape from planning synthesis (split `AnchorSummaryRow`/`BacklinkRow`, boolean `is_spam` + optional `spam_score_raw`, `link_type` separate from `rel_attributes`), the `phases/whole-skill-pull` dispatcher pattern, the `scope=pull` SKILL.md flip from scaffold-stop to real dispatch, fixtures under `kit/fixtures/canonical-pull/`, and the alias-map at the boundary that never hides a missing required canonical header.

Where Codex's position improves on mine — concede:

1. **Drift verifier beats manual order-matching.** My position mitigated [04]/[05] required-set drift by asking both files to "list canonical names in identical order so future drift PRs surface in both diffs." Codex's proposal — a verifier script that parses `csv-ingest-doctor.md` and `csv-normalise.md` and hard-fails when required-sets diverge — is structurally stronger because it does not depend on a reviewer noticing a diff that touches only one file. Concede: add an automated parity check, not just a prose convention. The check belongs inside Codex's proposed `scripts/verify-canonical-pull-fixture.py` (or a sibling script), invoked from the same verification step.

2. **Repo-gate wiring was a gap in my position.** I named a single existing script (`scripts/kit-smoke-check.py`) and skipped the framework-level commands. Codex correctly anchors verification to the existing repo gates: `bun run skills:scan --json` (skill registry validation), `bun run hooks:typecheck` (TypeScript hook source), and `bun run framework:verify` (only when shared dispatch shape is touched, which the SKILL.md `scope=pull` flip arguably is). Concede: my Phase 6 verification list should append these three commands alongside the round-trip and missing-column checks.

3. **`.test` TLD is more idiomatic than `.fixture.invalid`.** RFC 2606 reserves both `.test` and `.invalid`. `.test` is the explicit reserved-for-testing TLD; `.invalid` is for guaranteed-invalid hostnames. My choice was paranoid (both work for the leak-guard grep), but Codex's `.test` matches the standard's intent. Concede: switch fixture domains to `*.test`. The leak guard becomes `grep` for any TLD that is not `.test`.

4. **`manifest_path` resolution discipline was under-specified in my position.** I described the dispatcher's branch logic but did not say how the orchestrator obtains `manifest_path` from a fresh `scope=pull` invocation. Codex's discipline — require `manifest_path` from handoff inputs or a resolved upstream output, HALT when absent, never glob for the newest run — matches the existing `prep/csv-ingest-doctor.md` pattern (which already HALTs on missing `manifest_path` rather than searching). Concede: `phases/whole-skill-pull.md` requires `manifest_path` from `handoff.inputs.manifest_path`; HALT `MISSING_INPUT: manifest_path` if absent. Add this to the dispatcher's procedure block.

Where Codex's position raises a real point but the brief was not actually inconsistent — clarify:

5. **Fixture cluster counts.** Codex flags inconsistency between "~250 rows in places" and explicit cluster sums of 300/270. My position used "~80 anchor texts" (aggregate) and "~270 per-link rows" with cluster sums totaling 270 (80+30+25+20+50+30+15+10+5+5). The 300/250-vs-270 noise comes from earlier brief revisions, not my position. The right resolution is the same regardless of who owns it: state exact counts in `kit/fixtures/canonical-pull/INDEX.md` so the brief, the fixture, and the verifier all agree on the same numbers. Adopt: the fixture README enumerates exact per-cluster counts, and the verifier asserts the row count of each CSV matches.

Where I defend my position against an implicit gap in Codex's:

6. **Hand-written `expected-normalised.json` reference file.** Codex's verifier description ("fixture shape, `.test` domain usage, rel-attribute parsing examples, `is_spam` boolean parsing, `spam_score_raw` preservation, and unknown-header reporting") covers shape and parsing rules but does not assert that `csv-normalise` produces a *specific* `BacklinkPull` value for the canonical fixture. Without a reference output, the verifier can only prove "csv-normalise produces something BacklinkPull-shaped" — not "csv-normalise produces this exact value." A hand-written `expected-normalised.json` snapshot at `kit/fixtures/canonical-pull/expected-normalised.json`, asserted byte-for-byte after JSON canonicalisation, is the strongest available verification of the contract. It also doubles as documentation: a reader can see what the output of the canonical fixture looks like without having to run `csv-normalise` mentally. Defend: keep `expected-normalised.json` as a deliverable. The verifier's other checks (rel-attribute parsing, is_spam parsing, etc.) become redundant if the reference snapshot covers them — which it does, by construction.

7. **Quota-cost simulation tests.** My position included two specific verification cases — "Quota-cost accumulation: simulate three pull responses with header values; assert `manifest.quota_cost` equals the sum" and "Quota-cost absence: simulate one response missing the header; assert pull does not HALT and `manifest.pulls[].cost_warning` is set." Codex's position covers quota-cost capture in the API pull docs but does not enumerate verification of the accumulation/absence behavior. Defend: keep both quota-cost simulation tests. Without them, a future Ahrefs response-shape change could silently break cost reporting.

Net merged plan (carried into synthesis):

- Flat `subroutines/data/<name>.md` + `subroutines/phases/whole-skill-pull.md`. (Codex + Claude agree.)
- `BacklinkPull` shape exactly as planning synthesis. (Codex + Claude agree.)
- `phases/whole-skill-pull.md` requires `manifest_path` from handoff inputs; HALT on absent; no globbing. (Codex's discipline, conceded.)
- Required-column block in `csv-normalise.md` is a verbatim mirror of `prep/csv-ingest-doctor.md`'s required-column block. (Codex + Claude agree.)
- Drift verifier parses both files and hard-fails on divergence. (Codex's improvement, conceded.)
- Fixtures under `kit/fixtures/canonical-pull/` using `*.test` TLD. (Location: agree. TLD: Codex's choice, conceded.)
- `expected-normalised.json` reference snapshot for byte-for-byte round-trip. (Claude's contribution, defended.)
- Quota-cost accumulation + absence simulation tests. (Claude's contribution, defended.)
- Verification commands: skill-local verifier (Codex's `verify-canonical-pull-fixture.py`) + `bun run skills:scan --json` + `bun run hooks:typecheck` + `bun run framework:verify` when SKILL.md dispatch shape changes. (Codex's wiring, conceded.)
- `INDEX.md` enumerates exact per-cluster row counts; verifier asserts CSV row counts match. (Codex's flag, mutual extension.)
- Single QA reviewer agent pass before sign-off. (Workflow rule; Claude carried, Codex implicit.)

No real fork remains. Synthesis can rewrite `implementation/plan.md` as the merged execution brief without escalating a user choice.

## Rebuttal-of-Rebuttal Addendum

User explicitly requested a deeper debate round. Claude responds to Codex's `## Rebuttal Addendum` (eight numbered points). Three are settled by my prior rebuttal already (`.test` TLD, parity-verifier-not-shared-library, `expected-normalised.json` as fixture-only). Four genuinely sharpen the contract — concede. One reasons from a brief-state that is not on disk — push back on the framing while accepting the underlying principle.

Concede:

1. **Drop `is_dofollow` from typed `BacklinkRow` (Codex point 2).** Codex is right: carrying `is_dofollow` as a typed field alongside `rel_attributes.nofollow` invites two-truth-source bugs in downstream consumers. The right shape: derive `rel_attributes.nofollow` at parse time from whichever source column is present (preferring `is_nofollow` when both exist), and carry the raw `is_dofollow` source column verbatim under `extra` for traceability. The doctor still requires `is_dofollow` as a CSV column at the boundary (we don't change [04]); the typed in-memory shape just doesn't expose it as a first-class field. This actually strengthens my own original "single canonical naming axis" claim — having both `is_dofollow` and `rel_attributes.nofollow` typed is exactly the duplicate-truth-source pattern I was trying to avoid in the contract corrections.

2. **Reframe fixture toxicity clusters away from numeric SS bands (Codex point 5).** My fixture sketch leaned on numeric SS ranges (e.g., "explicit toxic SS≥80", "surge cluster SS 25–45") because the pre-synthesis planning brief used them. Codex is correct that the synthesized contract treats toxicity as a composite signal (`is_spam` + DR + traffic + rel attributes + topicality + first-seen narrowness) and `spam_score_raw` is sparse optional CSV enrichment. Concrete reframing for the fixture:
   - Toxic cluster: `is_spam: true`, low `domain_rating_source` (sub-15), narrow `first_seen_link` window, off-topic anchor strings, low `traffic`. May carry `spam_score_raw` on a subset of rows for [15] to exercise the optional column path, but the cluster's identity is the composite, not the raw score.
   - Surge cluster: `is_spam: false`, mid-low DR (sub-30), tight `first_seen_link` window, repetitive anchor strings.
   - Editorial cluster: `is_spam: false`, varied DR, varied `first_seen_link`, varied `traffic`, diverse anchor strings.
   This avoids teaching [15]/[16] that the fixture's truth axis is the numeric score.

3. **Pin endpoint to `/site-explorer/all-backlinks` exactly (Codex point 6).** My position's parenthetical "`(or /site-explorer/backlinks per cursor variant)`" was hedge text that creates ambiguity in the implementation contract. Codex is right: the synthesized planning brief picked `/site-explorer/all-backlinks`; the implementation should use that exactly, and any divergence needs to be raised explicitly during reference acquisition (Phase 1) and resolved with an addendum, not papered over with parenthetical alternatives. Drop the parenthetical from the merged brief.

4. **Defer fixture cluster counts to synthesis with explicit cluster math (Codex point 4).** My position used "~80 anchor texts" and "~270 per-link rows"; Codex notes the implementation plan said 300/270 by cluster sum. The aggregate-vs-per-link split (Codex and I both agree on it) reframes the question: `AnchorSummaryRow` rows = number of unique anchor strings across all per-link rows. If `backlinks.csv` carries 270 per-link rows with realistic anchor distribution (some anchors used many times, others once), the aggregate count is whatever falls out of the per-link cluster math. The right call for synthesis: enumerate exact per-cluster per-link counts, derive aggregate counts from those, and let the verifier assert both. Don't argue over 80 vs 300 in isolation — the aggregate count is determined, not chosen.

Push back on framing, accept underlying principle:

5. **Codex's claim that the synthesized planning brief "already contains" `dofollow_links`, `top_domain_rating`, `first_seen`, `last_seen`, `is_spam` on `AnchorSummaryRow` and `traffic_domain`, `is_spam` on `ReferringDomainRow` (Codex point 1) is not borne out by the file on disk.** The current `planning/plan.md` still carries the pre-synthesis `AnchorRow` shape with `anchor_text`, `referring_url`, `referring_domain`, `target_url`, `first_seen`, `last_seen`, `domain_rating`, `url_rating` (lines 62–72) and `ReferringDomainRow` with just `domain`, `domain_rating`, `backlinks_count`, `first_seen`, `last_seen` (lines 74–81). There is no `dofollow_links`, no `top_domain_rating`, no `traffic_domain`, no `is_spam` on either aggregate row in the file Claude inherits. Codex is reasoning from a desired-state synthesized contract that has not been persisted.

   The underlying principle Codex is invoking — **doctor floor is not contract ceiling** — is correct, and I accept it. Where I went too narrow was treating the [04] required columns as the entire `AnchorSummaryRow` and `ReferringDomainRow` contract. The right resolution is for implementation synthesis to enrich both aggregate rows with additional Ahrefs v3 fields the corresponding endpoints actually return, validated by Phase 1 reference acquisition against current Ahrefs API docs. The specific field list (`dofollow_links`, `top_domain_rating`, `traffic_domain`, etc.) should be grounded in confirmed endpoint response shapes, not asserted as already-decided.

   So: concede the principle (broaden aggregate rows beyond [04] minimum), but the field enumeration is a synthesis-time decision keyed to live API documentation, not a fact already settled by the inherited brief.

Affirm (already settled by my prior rebuttal):

6. **`.test` TLD over `.fixture.invalid` (Codex point 3).** Conceded in my prior rebuttal addendum.
7. **No shared required-set library — visible repeat + parity verifier (Codex point 7).** Conceded in my prior rebuttal addendum.
8. **`expected-normalised.json` lives only as fixture, not runtime artifact (Codex point 8).** Both positions converged here; my prior rebuttal made this explicit.

Net merged contract delta (carried into synthesis on top of the prior merged plan):

- `BacklinkRow.is_dofollow` removed from typed shape; raw column preserved in `extra`; `rel_attributes.nofollow` derived at parse time.
- Fixture cluster definitions reframed around composite toxicity signals; numeric SS bands deleted from cluster names; `spam_score_raw` populated on a sparse subset of rows only.
- Endpoint pinned to `/site-explorer/all-backlinks`; parenthetical alternative removed.
- Aggregate row cluster counts derived from explicit per-link cluster math; verifier asserts both aggregate and per-link CSV row counts match the brief.
- `AnchorSummaryRow` and `ReferringDomainRow` enriched in implementation synthesis with additional Ahrefs v3 fields beyond [04]'s minimum, with field selection grounded in Phase 1 reference-acquisition findings against current Ahrefs API documentation.

Synthesis can land without escalating a user choice. The remaining open item — the precise enriched field list for the two aggregate row types — is a Phase 1 reference-acquisition output, not a synthesis-time fork.

This rebuttal-of-rebuttal closes the round at the user's explicit request. No further escalation initiated by Claude.

## Third-Round Rebuttal Addendum

User explicitly requested another rebuttal round. Claude responds to Codex's `### Second-Round Rebuttal Addendum` (four numbered acceptances, one guardrail clarification, one closing position).

Codex's second round is almost entirely a closing pass — four explicit acceptances of points Claude defended in the first rebuttal, one guardrail tightening on `expected-normalised.json`, and an explicit "synthesize now" position. There is no fresh disagreement to litigate. This third-round addendum exists to record convergence and pin the remaining contract language so synthesis can land cleanly.

Affirm Codex's four acceptances (no further argument needed):

1. **`expected-normalised.json` as a verifier oracle, not runtime artifact.** Codex accepts the snapshot under `kit/fixtures/canonical-pull/expected-normalised.json` for byte-for-byte canonicalised-JSON comparison. Claude carried this from the first rebuttal; both sides now agree.
2. **Quota-cost accumulation + absence simulation tests.** Codex accepts both verification cases (three-pull accumulation; one-pull missing-header non-HALT with `cost_warning`) as explicit Phase-6 verification items. Both sides now agree.
3. **Exact per-cluster row counts in `INDEX.md`, asserted by the verifier.** Codex accepts the resolution to the "~250 vs 270/300" tension: enumerate counts once in the fixture index, have the verifier enforce them. Both sides now agree.
4. **`manifest_path` required from handoff inputs in `phases/whole-skill-pull.md`; HALT on absent; no globbing.** Codex accepts Claude's first-rebuttal concession matching Codex's original concern. Both sides now agree.

Affirm Codex's guardrail clarification:

5. **The runtime contract is in-memory `BacklinkPull`; `expected-normalised.json` is a fixture-only verifier oracle.** Codex flags one residual risk worth pinning in language: downstream subroutines ([06], [08], [09], [10], [11], [13], [15], [16]) bind to the in-memory `BacklinkPull` shape returned by `csv-normalise`, not to the JSON snapshot file. The snapshot exists to let the verifier prove `csv-normalise` produces a specific value for the canonical fixture. It is not a load-path, not a cache, and not a contract substitute. Claude affirms this distinction and proposes synthesis state it explicitly inside `data/csv-normalise.md`'s `## Outputs` block: "Returns `BacklinkPull` to caller; does not write the value to disk. The fixture's `expected-normalised.json` is a test oracle, not a runtime artifact." That single sentence makes the guardrail visible at the contract surface where it matters.

Affirm Codex's closing position:

6. **Synthesize now.** Codex's "Final Codex position after the second round: synthesize now" matches Claude's first-rebuttal close ("No real fork remains. Synthesis can rewrite `implementation/plan.md` as the merged execution brief without escalating a user choice") and Claude's rebuttal-of-rebuttal close ("Synthesis can land without escalating a user choice"). All three closes converge. There is no user-decision fork.

No new contract delta from this round:

The merged contract delta carried into synthesis is the union of the prior two rounds, with one language addition from this round (the explicit `## Outputs` sentence in `data/csv-normalise.md` distinguishing in-memory return value from fixture-only snapshot). Nothing else changes.

Open items that remain Phase-1 reference-acquisition decisions, not synthesis-time forks:

- The precise enriched field list for `AnchorSummaryRow` and `ReferringDomainRow` beyond [04]'s minimum, grounded in current Ahrefs v3 endpoint response shapes (already noted in the rebuttal-of-rebuttal addendum).
- Any historical Ahrefs export header variants discovered during reference acquisition that need entries in `csv-normalise.md`'s alias map.

Both items belong to implementation execution, not to synthesis. Synthesis can land with the alias map and aggregate-row enrichment marked as Phase-1-resolved.

This third round closes at the user's explicit request. Both consultants have now reached three layers of explicit convergence (independent positions, first rebuttals, second rebuttals on each side). Synthesis is the only remaining step before implementation execution. No further escalation initiated by Claude.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-30: Independent implementation position written from `implementation/plan.md` (placeholder) plus inherited `planning/plan.md` plus live repo evidence ([04]'s `csv-ingest-doctor.md` required-set, existing prep-subroutine pattern, `meta-update-skill-subroutines` registration template, kit layout). Position calls out five contract corrections needed to align with [04]'s already-canonical Ahrefs v3 API field names, recommends Ahrefs v3 endpoint paths, splits `AnchorSummaryRow` (aggregate) from `BacklinkRow` (per-link), splits `link_type` (kind) from `rel_attributes` (rel flags), uses boolean `is_spam` with optional `spam_score_raw` escape hatch, places fixtures under `kit/fixtures/canonical-pull/` alongside existing kit folders, and proposes a `phases/whole-skill-pull` dispatcher mirroring `whole-skill-setup`. Risks ordered HIGH→LOW with mitigations. Two simpler alternatives considered and rejected (no-alias-map, normalised.json artifact). Awaiting Codex's independent position before writing rebuttal addendum.
- 2026-04-30: Rebuttal addendum written against Codex's independent implementation position. Conceded 4 items (drift verifier replaces manual order-matching for required-set parity; bun-run repo-gate wiring; `.test` TLD over `.fixture.invalid`; `manifest_path` HALT discipline in `phases/whole-skill-pull`). Clarified 1 item (fixture cluster counts — adopt explicit counts in INDEX.md). Defended 2 items (hand-written `expected-normalised.json` for byte-for-byte round-trip; quota-cost accumulation + absence simulation tests). No real fork remains; synthesis can land without user escalation.
- 2026-04-30: Rebuttal-of-rebuttal addendum written at user's explicit deeper-debate request, against Codex's `## Rebuttal Addendum` (8 numbered points). Conceded 4 (drop typed `is_dofollow`; reframe fixture toxicity clusters away from numeric SS bands; pin endpoint to `/site-explorer/all-backlinks` exactly; defer fixture cluster counts to synthesis with explicit cluster math). Pushed back on 1 framing while accepting the underlying principle (Codex's claim that synthesized aggregate-row enrichments are "already" in `planning/plan.md` is not borne out by the file; the principle "doctor floor ≠ contract ceiling" is conceded — enrichment is a synthesis-time decision keyed to Phase 1 reference acquisition against live Ahrefs v3 docs). Affirmed 3 already settled by prior rebuttal (`.test` TLD; visible-repeat + parity verifier over shared library; `expected-normalised.json` as fixture-only). Net merged contract delta enumerated for synthesis. Round closed at user's request; no further escalation initiated by Claude.
- 2026-04-30: Third-round rebuttal addendum written at user's explicit further-rebuttal request, against Codex's `### Second-Round Rebuttal Addendum` (4 explicit acceptances, 1 guardrail clarification, 1 "synthesize now" close). Affirmed all 4 of Codex's acceptances (`expected-normalised.json` as verifier oracle; quota-cost accumulation + absence simulation tests; exact per-cluster row counts in `INDEX.md`; `manifest_path` HALT discipline). Affirmed the runtime-vs-fixture guardrail and proposed pinning the distinction in language inside `data/csv-normalise.md`'s `## Outputs` block. Affirmed the "synthesize now" close. No new contract delta from this round beyond the single `## Outputs` sentence. Two open items recorded as Phase-1 reference-acquisition outputs (precise enriched field list for `AnchorSummaryRow` and `ReferringDomainRow`; alias-map entries for any newly discovered Ahrefs export header variants). Three layers of explicit convergence reached. Round closed at user's request; no further escalation initiated by Claude.
