# Seeded Issue

## User Intent Snapshot

Two observable defects were found across the `services-office-cleaning-*.json` content batch:

1. Disclaimer text rendered verbatim as a jobsite card heading in the Recent Jobsites grid.
2. Every city-page H1 and breadcrumb label was prefixed with "Services " — e.g. "Services Office Cleaning Merrick NY" instead of "Office Cleaning Merrick NY".

Both defects were fixed in the active codebase but the root causes live in the content-generation pipeline, not the fixes.

**Update 2026-07-02:** the disclaimer defect is confirmed LIVE IN PRODUCTION on a second, previously unscoped batch — the `service-area` commercial-cleaning umbrella pages (operator screenshot: `https://longisland-officecleaning.com/services/commercial-cleaning/floral-park-ny/` renders the disclaimer as jobsite card 03). The workaround filter was only ever applied to the `[svc]/[geoSlug].astro` template; the sibling `commercial-cleaning/[geoSlug].astro` template has no filter, so the same generation defect renders unmitigated there.

## Observed Symptom

**Schema defect (jobsite disclaimer):** `recentJobsites.paragraphs` in `service-area-combo` JSON files is a flat array that mixes narrative jobsite paragraphs with a trailing privacy disclaimer sentence: `"(Anchor-client names are released only with written tenant permission.)"`. The page template (`[svc]/[geoSlug].astro`) maps every array entry into a jobsite card, so the disclaimer is rendered as card 02 with a truncated disclaimer string as the visible card heading. Observed in 13 files across the batch.

**Schema defect, second batch (LIVE, unmitigated):** the same defect exists in `website/src/data/service-area/commercial-cleaning-*.json` — **14 of 67 files** carry a trailing parenthetical disclaimer as the last `recentJobsites.paragraphs` entry (several wording variants, all beginning `"(City-specific anchor-client names…"`). The rendering template for this batch, `website/src/pages/services/commercial-cleaning/[geoSlug].astro` (line ~55), maps every paragraph to a card with **no filter workaround**, so the disclaimer renders as a visible numbered card with a truncated ALL-CAPS heading — e.g. "(CITY-SPECIFIC ANCHOR-CLIENT NAMES ARE RELEASED ONLY WITH WRITTEN T…" as card 03 on `/services/commercial-cleaning/floral-park-ny/`. Affected files: albertson, brentwood, carle-place, dix-hills, floral-park, glenwood-landing, islip, lake-success, massapequa, oceanside, rockville-centre, syosset, west-babylon, woodbury.

**Heading-prefix defect:** `hero.headingLine1` in every `services-office-cleaning-<city>.json` file carried a "Services " prefix — e.g. `"Services Office Cleaning Merrick NY"`. The breadcrumb `label` field in the same files also used the prefixed string. Affected 55 `headingLine1` fields and 69 breadcrumb `label` fields across all city-level combo pages in the batch.

## Expected Behavior

**Schema:** `recentJobsites.paragraphs` should contain only narrative jobsite descriptions. Disclaimer or privacy notices should live in a dedicated sibling field (e.g. `recentJobsites.disclaimer`) so the template can render them separately or omit them from the card grid without brittle paragraph-content inspection.

**Heading:** `hero.headingLine1` should contain the bare heading string — `"Office Cleaning Merrick NY"` — without a service-slug prefix. The eyebrow field already carries the categorical label; the H1 must not duplicate it.

## Violated Intent

The `service-area-combo` content schema is a typed, per-field contract. Each field name is a semantic type assertion: `recentJobsites.paragraphs` asserts "jobsite narrative paragraphs", `hero.headingLine1` asserts "page H1 text". Both defects violate those assertions by allowing the content-generation template to pollute typed fields with out-of-band content — a disclaimer string in `paragraphs` and a category prefix in `headingLine1`.

## Why This Is Systemic

Both defects trace to the same generation pass: a bulk content-generation template that produced all `services-office-cleaning-*.json` files in one sweep. That template had two bugs:

1. It appended a privacy disclaimer paragraph to `recentJobsites.paragraphs` rather than to a distinct schema field.
2. It prepended the service slug to `headingLine1` rather than writing the bare city-level heading.

Because every generated file was produced by the same template in the same pass, both errors propagated identically across the entire batch. The page template then faithfully rendered what it received. The schema has no validation gate that would catch either defect before render — no `recentJobsites.paragraphs` disclaimer-exclusion rule and no `headingLine1` prefix-format constraint exist in any schema or generation checklist.

The second-batch discovery hardens the systemic claim in two ways:

1. **The defect class spans generation passes.** The `service-area` commercial-cleaning batch is a distinct content batch (different directory, different template, wording variants of the disclaimer) yet reproduces the identical field-pollution pattern — the generation approach, not one template instance, injects disclaimers into `paragraphs`.
2. **Symptom-level workarounds don't propagate.** The `(`-prefix filter was patched into `[svc]/[geoSlug].astro` only; the sibling `commercial-cleaning/[geoSlug].astro` renders the same section shape and was missed. Any per-template workaround must be manually replicated across every current and future template that maps `recentJobsites.paragraphs` to cards — exactly the maintenance trap the schema fix (dedicated `disclaimer` field) avoids.

Additionally, the `startsWith('(')` heuristic is demonstrably brittle: `commercial-cleaning-port-washington-ny.json` contains a legitimate narrative paragraph beginning `"(516) 517-4741 reaches a live person…"` (currently in `whyUs`, so unaffected today) — the same copy pattern inside `recentJobsites.paragraphs` would be silently dropped by the filter. Content inspection cannot distinguish disclaimers from copy; only a schema field can.

## Broken Systemic Contract

The content-generation pipeline for `service-area-combo` files must guarantee:

1. **Field-type purity**: each JSON field contains only content that matches its semantic type. `recentJobsites.paragraphs` is a narrative array; non-narrative content requires a separate field.
2. **Heading hygiene**: `hero.headingLine1` must be the bare, display-ready H1 string — no slug prefix, no category prefix, no generated boilerplate prefix that is already provided by a separate field (eyebrow, breadcrumb, or title).

Neither guarantee was enforced at generation time or validated before files were committed.

## Scope Of The Problem

- All `website/src/data/service-area-combo/services-office-cleaning-*.json` files (69 in the current batch).
- All `website/src/data/service-area/commercial-cleaning-*.json` files (67 in the batch; 14 carry the disclaimer defect and render it LIVE).
- The page template `website/src/pages/services/[svc]/[geoSlug].astro` (already patched to filter disclaimer paragraphs, but the patch is a symptom workaround, not a schema fix).
- The page template `website/src/pages/services/commercial-cleaning/[geoSlug].astro` (NO workaround — disclaimer currently renders as a jobsite card in production).
- Any future content-generation run that uses the same template or the same generation agent without an updated checklist.

## Recommended Direction

Two independent schema-level fixes, plus one generation-checklist entry:

**Fix A — Disclaimer field isolation:** Add a `recentJobsites.disclaimer` (optional string) field to BOTH content schemas (`service-area-combo` and `service-area`). Move the disclaimer sentence from `paragraphs` into `disclaimer` in all affected files (13 in `service-area-combo` + 14 in `service-area`). Update BOTH templates (`[svc]/[geoSlug].astro` and `commercial-cleaning/[geoSlug].astro`) to render `disclaimer` as a footnote below the card grid rather than as a card entry. Remove the `(` filter workaround from `[svc]/[geoSlug].astro` once the schema fix is in place. Do not port the `(`-filter workaround to the commercial-cleaning template as the fix — it false-positives on legitimate paragraphs beginning with a phone number (`"(516) …"`).

**Fix B — Heading-prefix constraint:** Add a lint or validation step to the generation checklist that asserts `hero.headingLine1` does not start with a known service slug, category name, or the word "Services". Alternatively, add a JSON Schema `pattern` constraint to the `service-area-combo` schema that rejects `headingLine1` values matching `/^(Services|Office|Carpet|Floor|Window|Post-construction|Disinfecting)\s+\w+\s+(Cleaning|Care)\s+\w+/i` in favor of the bare city-heading pattern.

**Checklist entry:** The generation agent checklist for `service-area-combo` files must include: (1) "Does `recentJobsites.paragraphs` contain any disclaimer, privacy notice, or parenthetical sentence? If yes, move it to `recentJobsites.disclaimer`." (2) "Does `hero.headingLine1` start with a service category name or slug? If yes, strip the prefix — the eyebrow carries it."

### Issue Series Breakdown

```yaml
series_slug: combo-page-generation-schema
phases:
  - phase_folder: 01-schema-field-fixes
    parallelization_claim:
      files_disjoint: Fix A touches recentJobsites schema + 13 data files; Fix B touches headingLine1 validation only — no file overlap
      runtime_independent: Both fixes are data/schema changes with no shared runtime dependency
      acceptance_independent: Disclaimer-field acceptance does not depend on heading-prefix acceptance; each is verifiable independently
    leaves:
      - leaf_slug: disclaimer-field-isolation
        leaf_file: 01p-disclaimer-field-isolation.md
        summary: Move recentJobsites disclaimer text from paragraphs array to a dedicated disclaimer field
        scope: service-area-combo AND service-area JSON schemas + 27 affected data files (13 combo + 14 commercial-cleaning) + both page templates ([svc]/[geoSlug].astro, commercial-cleaning/[geoSlug].astro) footnote render
        observed_symptom: Disclaimer sentence rendered as a jobsite card heading in the Recent Jobsites grid; LIVE in production on commercial-cleaning umbrella pages (no workaround filter there)
        expected_behavior: Disclaimer is absent from the card grid; rendered separately as a footnote or omitted
        recommended_direction: Add recentJobsites.disclaimer field; move disclaimer text in both batches; update both template renders; remove workaround filter from [svc] template; never rely on startsWith("(") content inspection (false-positives on "(516) …" phone copy)
        acceptance_criteria: No page in either batch renders a card whose heading begins with "(" or contains "anchor-client"
        constraints_and_exclusions: Do not remove the disclaimer text from the site; do not change the narrative paragraphs
      - leaf_slug: headingline1-prefix-constraint
        leaf_file: 02p-headingline1-prefix-constraint.md
        summary: Add a validation constraint preventing service-slug prefixes in hero.headingLine1
        scope: service-area-combo JSON schema pattern constraint or generation checklist rule
        observed_symptom: headingLine1 prefixed with "Services " across 55 city pages, producing malformed H1s
        expected_behavior: headingLine1 contains the bare display-ready heading string with no category prefix
        recommended_direction: Add JSON Schema pattern or lint rule asserting headingLine1 does not begin with a service category name
        acceptance_criteria: Generating a new services-office-cleaning-*.json file with a prefixed headingLine1 fails schema validation
        constraints_and_exclusions: Do not alter eyebrow, breadcrumb, or title fields; do not change the already-corrected 55 data files
  - phase_folder: 02-generation-checklist-update
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    is_integration_phase: true
    leaves:
      - leaf_slug: generation-checklist-entry
        leaf_file: 03s-generation-checklist-entry.md
        summary: Add checklist entries to the service-area-combo generation guide covering both defects
        scope: Content-generation checklist or agent instruction document for service-area-combo batch runs
        observed_symptom: No pre-commit checklist caught either defect before the batch was committed
        expected_behavior: Future generation passes self-audit for disclaimer-in-paragraphs and service-prefix-in-headingLine1
        recommended_direction: Append two named checklist items to the generation guide; reference the schema constraints from phase 01
        acceptance_criteria: A generation agent running the updated checklist does not produce either defect class in a new batch
        constraints_and_exclusions: Do not rewrite the full generation guide; add only the two targeted checklist entries
```

## Acceptance Criteria

- No `recentJobsites.paragraphs` entry in any `service-area-combo` OR `service-area` file begins with `(` or contains disclaimer-class text.
- No LIVE page under `/services/commercial-cleaning/<geo>/` renders a jobsite card containing anchor-client disclaimer text (verify the 14 affected geos after deploy).
- No `hero.headingLine1` in any `service-area-combo` file begins with a service category name or slug.
- The page template no longer requires a paragraph-content inspection workaround to avoid rendering disclaimers.
- A schema validation gate or lint rule rejects both defect classes on the next generation pass.

## Constraints And Exclusions

- The active workaround in `[svc]/[geoSlug].astro` (filter paragraphs starting with `(`) stays in place until the schema fix lands; removing it before the data fix would expose the disclaimer again.
- Do not alter the narrative content in `recentJobsites.paragraphs` or the corrected `headingLine1` values.
- The county-hub files (`services-office-cleaning-nassau-county.json`, `services-office-cleaning-suffolk-county.json`) are excluded — they do not follow the same city-page schema pattern.

## Sanitized Evidence Summary

During a content-data audit, a batch of city-level `service-area-combo` JSON files was found to contain two generation-template defects. In the first, the last entry of `recentJobsites.paragraphs` was a parenthetical privacy disclaimer rather than a jobsite narrative; the page template's array-to-card mapping rendered the disclaimer as a visible card heading. In the second, `hero.headingLine1` carried a service-category prefix that duplicated the eyebrow field and produced malformed H1 text on every city page in the batch. Both defects were introduced in the same bulk-generation pass and propagated uniformly because no schema validation or generation checklist entry existed to catch them. A later operator report (2026-07-02) confirmed the disclaimer defect also exists in a second, independently generated batch (`service-area` commercial-cleaning umbrella pages, 14 of 67 files) whose rendering template carries no workaround filter, so the disclaimer is visible as a jobsite card on the live production site — demonstrating that the defect class spans generation passes and that per-template symptom filters do not propagate to sibling templates.

## Grounding Anchors

- `D:/Code/Mike/Above N Beyond Office Cleaning/issues/config.yaml`
- `D:/Code/Mike/Above N Beyond Office Cleaning/.claude/docs/reference-index.md` (partial: skills index only; content-generation conventions not indexed)
- `D:/Code/Mike/Above N Beyond Office Cleaning/website/src/data/service-area-combo/services-office-cleaning-merrick-ny.json`
- `D:/Code/Mike/Above N Beyond Office Cleaning/website/src/pages/services/[svc]/[geoSlug].astro`
- `D:/Code/Mike/Above N Beyond Office Cleaning/website/src/data/service-area/commercial-cleaning-floral-park-ny.json` (second batch; disclaimer at `recentJobsites.paragraphs[2]`)
- `D:/Code/Mike/Above N Beyond Office Cleaning/website/src/pages/services/commercial-cleaning/[geoSlug].astro` (no workaround filter; renders disclaimer live)

## Doc/Code Tensions

None observed. The reference index covers framework infrastructure; content-data generation conventions for `service-area-combo` files are not indexed. No doc claimed a contract that the live surface violated or confirmed.
