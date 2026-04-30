# Planning Plan — 04 backlink-audit-input-prep

## User Intent Snapshot

**Requested change.** Wire the orchestrator's input-source selection step and the source-specific preflight doctors so the blueprint can run cleanly in either API mode (default) or CSV mode.

**Outcome sought.** The orchestrator asks at the very start of preflight whether to use the Ahrefs API or a user-supplied CSV. The choice is recorded in `manifest.json`. In API mode, a credential-and-quota dry run runs immediately; on success, the live pull proceeds without re-prompting. In CSV mode, the orchestrator verifies the expected files have been dropped into the raw folder. Target URL is collected and normalised in either path.

**Why this matters now.** The seed's preflight phase is the first checkpoint in the blueprint. Without the source-selection question and the source-specific doctors, every downstream subroutine has to make assumptions about its input shape. [05] (data pulls), [07] (competitor pass), and the rest of the analysis tree all depend on `manifest.json` carrying the mode flag honestly.

**Constraints and exclusions.**
- API is the default. The orchestrator's prompt must not silently default to CSV.
- The credential-and-quota dry run is mandatory in API mode. It cannot be skipped on caller convenience.
- CSV mode does not pre-emptively check competitor folders here. Competitor presence is checked by [07]'s CSV-mode dispatch when competitor data is needed.
- Subroutines registered through `meta-update-skill-subroutines`, not by hand.

**Decision trigger.** Both consultants agree the four subroutines, the orchestrator-question shape, the manifest.json schema for the mode flag, and the failure semantics for each doctor. User approves before I-draft.

## Scope

In scope (five subroutines):

- `subroutines/prep/input-source-select` — orchestrator question, default API, records choice in manifest.json.
- `subroutines/prep/ahrefs-credentials-doctor` — API mode only. Validates API key, reads remaining quota against a cheap endpoint, blocks the phase on insufficient quota.
- `subroutines/prep/csv-ingest-doctor` — CSV mode only. Verifies presence of `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv` at `seo/<site-slug>/backlink-pulls/<timestamp>/`. Validates header shape against the canonical Ahrefs export schema.
- `subroutines/prep/target-resolution` — collects and normalises target URL or domain. Mode-agnostic. Also writes the `target_site_tokens` block (per-target vocabulary for [16] toxicity tiering).
- `subroutines/prep/justification-gate` — warn-and-record gate. Asks the orchestrator whether the target qualifies for disavow analysis under the current expert criteria (manual action / known PBN-or-paid-link history / coordinated negative-SEO surge signal). Records `disavow_justification: { status, evidence }` in manifest.json. Non-blocking: an unjustified state still proceeds, but downstream renderers and the disavow builder surface the unjustified status as an explicit caveat banner.

Out of scope:

- The actual data pulls ([05]).
- Competitor folder verification ([07]).
- The phase wiring inside the blueprint markdown ([14]).

## Non-goals

- Do not perform a real Ahrefs anchors pull during the credentials doctor. The dry run uses a cheap endpoint (e.g. user-info or quota balance), not anchors.
- Do not validate Ahrefs CSV row content here. Header-shape validation only; row content gets normalised in [05] by `data/csv-normalise`.
- Do not encode the orchestrator question as "API/CSV" only — phrase it so a future third source (BigQuery? user-uploaded JSON?) can be added without rewriting the question.

## Deliverables

Five subroutine folders under `subroutines/prep/`, each with a `SUBROUTINE.md` defining inputs, outputs, side effects, and failure modes. Registered via `meta-update-skill-subroutines`.

`manifest.json` schema (composed across the five subroutines):

```json
{
  "run_id": "2026-04-29T...",
  "site_slug": "example.com",
  "input_source": "ahrefs-api" | "user-csv",
  "target_url": "https://example.com/",
  "target_resolved_at": "2026-04-29T...",
  "preflight_doctor_status": "ok" | "blocked",
  "preflight_doctor_notes": "...",
  "toxicity_window_days": 90,
  "target_site_tokens": {
    "domain_tokens": [],
    "brand_tokens": [],
    "location_tokens": [],
    "service_tokens": [],
    "competitor_domain_tokens": [],
    "body_scrape_sentinels": [],
    "cluster_taxonomy": {}
  },
  "disavow_justification": {
    "status": "justified" | "unjustified-with-override" | "unevaluated",
    "evidence": "manual-action" | "known-pbn-history" | "coordinated-negative-seo-surge" | "none",
    "notes": "...",
    "recorded_at": "2026-04-29T..."
  }
}
```

Default values:
- `toxicity_window_days`: 90 (matches the user's quarterly-cadence audit rhythm).
- `target_site_tokens`: required to be populated by `target-resolution`; an empty block blocks [16] downstream.
- `disavow_justification.status`: `unevaluated` until `justification-gate` runs.

Failure semantics:

- `ahrefs-credentials-doctor` blocks on: missing API key, API key invalid (auth fail), quota below configurable minimum (raised to account for backlinks pull).
- `csv-ingest-doctor` blocks on: missing `raw/anchors.csv`, missing `raw/referring-domains.csv`, missing `raw/backlinks.csv`, header mismatch on any.
- `target-resolution` blocks on: empty target, malformed URL, conflicting target/site_slug, missing `target_site_tokens` block (required for [16] toxicity tiering).
- `justification-gate` does NOT block. Records the analyst's verdict and evidence; phase continues either way. Caveat banner downstream signals unjustified state.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-technical-seo/subroutines/` (reference subroutine layout, especially `seo-spider-preflight`).
- `.claude/skills/meta-update-skill-subroutines/` (registration contract).

## Findings (initial)

- The seed mandates API is the default. The orchestrator prompt phrasing should make that obvious without being condescending: "Pull through Ahrefs API (default) or ingest user-supplied CSVs?" with a clear keystroke for default.
- `target-resolution` mirrors `seo-spider-preflight` per the seed. Reusing that structure avoids reinvention.
- The credentials doctor needs a configurable minimum quota. The seed does not pin a number; recommend the doctor reads it from the blueprint's constraints block (which [01] left empty) or from a sensible default in `SKILL.md`.

## Decision framing

Three real decisions:

1. **Where does the mode flag live in manifest.json?** Recommend `input_source` as a string with two enumerated values for now (`ahrefs-api`, `user-csv`). String is more extensible than boolean. Every downstream subroutine reads this key.

2. **What is the minimum quota threshold for the credentials doctor?** Recommend reading it from the blueprint's constraints block, with a fallback default in the subroutine. Do not hardcode in the doctor.

3. **Does CSV mode require competitor folders to be present at preflight?** Recommend no — preflight only verifies target CSVs. Competitor CSV presence is [07]'s problem, because the analysis pipeline can run without competitor data (the run just lacks a competitor benchmark section). Forcing competitor CSVs at preflight blocks legitimate runs that want to skip competitor analysis.

## Detailed checklist

**Workstream A — Read references.**
- [ ] Read `seo-spider-preflight/SUBROUTINE.md` to capture the target-resolution shape.
- [ ] Read `meta-update-skill-subroutines/SKILL.md` to capture registration inputs.

**Workstream B — Author subroutines.**
- [ ] `subroutines/prep/input-source-select/SUBROUTINE.md` — orchestrator question, default API, writes input_source to manifest.json.
- [ ] `subroutines/prep/ahrefs-credentials-doctor/SUBROUTINE.md` — API-mode-only. API key validation, quota dry run, configurable minimum (raised to cover anchors + referring-domains + backlinks pulls).
- [ ] `subroutines/prep/csv-ingest-doctor/SUBROUTINE.md` — CSV-mode-only. Presence + header validation across anchors.csv, referring-domains.csv, backlinks.csv. Does not touch competitor folders.
- [ ] `subroutines/prep/target-resolution/SUBROUTINE.md` — mode-agnostic. URL normalisation. Mirrors seo-spider-preflight. Also collects and writes the `target_site_tokens` block (domain/brand/location/service vocabulary, competitor-domain tokens, body-scrape sentinels, cluster taxonomy) plus `toxicity_window_days` (default 90).
- [ ] `subroutines/prep/justification-gate/SUBROUTINE.md` — non-blocking gate. Orchestrator question with three Yes-criteria (manual action / known PBN-or-paid-link history / coordinated negative-SEO surge signal). Records `disavow_justification` block. Phase continues either way.

**Workstream C — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register all four under `test-audit-backlink-portfolio`.
- [ ] Verify subroutines are listed in `SKILL.md` and discoverable.

**Workstream D — Verification.**
- [ ] Manifest.json schema is documented in each subroutine's contract.
- [ ] API mode runs `input-source-select` then `ahrefs-credentials-doctor` then `target-resolution` then `justification-gate`.
- [ ] CSV mode runs `input-source-select` then `csv-ingest-doctor` then `target-resolution` then `justification-gate`.
- [ ] Each doctor's failure mode is documented and emits a structured block reason in manifest.json.
- [ ] `target-resolution` writes a populated `target_site_tokens` block; an empty block blocks [16] downstream (verified at [16]'s entry).
- [ ] `toxicity_window_days` defaults to 90 and can be overridden per-target in the manifest before phase start.
- [ ] `justification-gate` records `disavow_justification` and does NOT block, even when status is `unjustified-with-override`.
- [ ] Caveat-banner contract: when `disavow_justification.status != "justified"`, [12]'s renderers show an explicit banner; [11]'s disavow file headers carry a comment indicating unjustified-with-override status.

## Acceptance criteria

This sub-issue lands when:

1. Five subroutines exist under `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/`.
2. All five are registered through `meta-update-skill-subroutines`.
3. The orchestrator question is API-defaulted and explicitly phrased.
4. `manifest.json` carries `input_source` as a string with two enumerated values.
5. The credentials doctor blocks on missing key, invalid key, or quota below minimum (with the minimum raised to cover the third backlinks pull).
6. The CSV doctor blocks on missing target CSVs (anchors, referring-domains, backlinks) or header mismatch.
7. CSV doctor does not check competitor folders. That is [07]'s job.
8. `target-resolution` writes the `target_site_tokens` block and `toxicity_window_days` (default 90).
9. `justification-gate` records the analyst's verdict in `disavow_justification` and does NOT block.
10. Manifest schema documented as the canonical preflight contract; downstream subroutines bind to it.

## Done means

The blueprint can run preflight from "user invokes blueprint" to "phase clears". On API mode, the credentials doctor either clears or blocks with a structured reason. On CSV mode, the ingest doctor either clears or blocks. In both modes, the target URL is normalised and recorded. Every downstream subroutine reads `input_source` and dispatches accordingly.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. `csv-ingest-doctor` must also validate `raw/backlinks.csv` presence and headers in CSV mode (third file alongside anchors.csv and referring-domains.csv). The credentials doctor's quota minimum must account for the additional Ahrefs Backlinks pull (more expensive endpoint than anchors-by-subdomain). Update the subroutine contracts during this sub-issue's I-draft, not retroactively.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and from the user-provided methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`). Three additions: (1) New subroutine `subroutines/prep/justification-gate` — non-blocking, records `disavow_justification: { status, evidence, notes, recorded_at }` in manifest.json. Status enum: `justified` / `unjustified-with-override` / `unevaluated`. Phase continues either way; downstream renderers and the disavow file surface unjustified status as an explicit caveat banner. (2) Manifest schema gains `toxicity_window_days` (default 90, matches user's quarterly-cadence audit rhythm). Per-target manifest may override. (3) Manifest schema gains `target_site_tokens` block carrying domain_tokens, brand_tokens, location_tokens, service_tokens, competitor_domain_tokens, body_scrape_sentinels, and cluster_taxonomy. `target-resolution` is back-edited to collect and write this block. The block is required for [16]'s toxicity-tiering subroutine; an empty block blocks [16] (the analyst must author per-target vocabulary before the toxicity classifier runs).
