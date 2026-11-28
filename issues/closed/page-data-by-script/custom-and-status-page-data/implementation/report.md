# Implementation report — custom-and-status-page-data

Serial-solo run (one unit per wave), slot A implemented. Working tree clean,
verify green on `bb186d5873`.

## Files touched

- `.claude/skills/_shared/scripts/status-kind.js` (new) — the route→kind map;
  plain CJS, no imports/fs/env; `statusKindForRoute` maps `/thank-you` and
  `/form-error`, returns `null` otherwise.
- `generate-status-pages.mjs` — imports the module; the shared `thank-you` /
  `form-error` emission targets resolve `kind` through `statusKindForRoute`.
- `extract-template-family.ts` — CLI gains `--kind secondary|status` (exclusive
  with `--composition`; `--kind status` requires `--meta-lookup`; the pair-free
  combination reports `INVALID_INPUT`). `composition-v1` compositions take the
  custom path: top-level `sections[]`, `pageType: 'CUSTOM'`, `images[].alt`.
  `mergeGalleryPhotos` rewrites `photos[i]` to `{heading, caption, src, alt,
  width, height, candidates}` taking image fields from the folded `images[i]`
  positionally; `GALLERY_IMAGE_COUNT` on count mismatch.
- `lib/page-data/derive.ts` — `customAlt` fold context; group-structure
  detection excludes `Label:`-led children (office rows with linked values);
  unbound H3+ headings fold into scalar props (`claimableText`); only
  pre-headline props (`eyebrow`, `subhead`, `subheadline`) take the first
  free unit when no collection is bound.
- `lib/page-data/images.ts` — `FoldContext.customAlt` (custom slots read
  `images[].alt`; `by_page` stays template-only).
- `lib/page-data/item-grammar.ts` — `tv-appearances` H3 branch
  (`{heading, linkText, href}`); `OFFICE_LABELS` gains `google-rating`→`rating`.
- `lib/page-data/writer-units.ts` — `WriterSection.rawLines` for verbatim
  body extraction (secondary).
- `lib/page-data/status.ts` (new) — `deriveStatusPage` writes the fixed
  archetype `{meta, hero{title,lead?}, block?, home, homeHref}`
  (`ORPHAN_CONTENT` on a third section, `STATUS_META_MISSING`,
  `STATUS_FIELD_MISSING`, `STATUS_ROUTE_UNMAPPED`); `deriveSecondaryPage`
  writes `{slug, route, pageType:'CUSTOM', meta?, content}` with section
  markers stripped.
- `test/buffalo-pages.test.ts` — 25 criterion cases, all green.
- `test/buffalo-snapshot/README.md` — this leaf's fixture edits documented.
- `test/extract-template-family-fixtures/pass-three-families/expected/
  src/data/locations/harrison.json` — regenerated (template gallery photos
  carry merged image fields, K2 page-agnostic merge).
- `package.json` — `test:extract-template-family` adds `buffalo-pages.test.ts`.

## Deviations from plan

1. `statusKindForRoute` requires the leading slash (N1).
2. Golden `harrison.json` regenerated — the gallery merge applies to template
   photos too (N5); `plumbing`/`electrical`/`restaurants` goldens unchanged.
3. Secondary pages write `pageType: 'CUSTOM'` for live parity (N6).
4. `mergeGalleryPhotos` compares against declared `images[]` count (N4).
5. `groupStructures` excludes `Label:`-led children (N2) — fixes a false
   `GROUP_WITHOUT_PROP` on the `locations` custom page.
6. `claimableText` now includes unbound H3+ headings (N3) — scalar-only
   sections keep mid-level headings.
7. Lead-type scalar fix narrowed to pre-headline props only (N3) — preserves
   the golden `body`+link behavior in `pass-three-families` `cta`.

## check.fix pass (2026-11-24)

One Fix handed from B; repaired inline, serial.

- **F1 (homepage misfit anchor)** — `COLLECTION_MIXED_UNITS` reported the
  first mixing list line (`homepage.md:33`); brief C1 and design M5 lock
  the services-grid heading line 29 (`## What we treat`).
  - Commit `6a7b9ac12` — oracle correction: `expected-outcomes.yaml`
    `file_line` 33 → 29 and the README misfit line (two `Test-Change`
    trailers citing C1/M5). Shown red on the head:
    `check-f1-red-1795553096237-2114630.log` (expected 29, received 33).
  - Commit `a71c8f101` — `derive.ts` anchors the section's H1/H2 heading
    (fallback: first heading item, then first non-group unit). Green:
    `check-f1-green-1795553102500-2114801.log`; full suite 26 pass
    `check-f1-suite-1795553106115-2115568.log`; family suite 28 pass +
    60 fixture PASS `check-f1-family-1795553122440-2116356.log`.
  - `plan.md` D10 corrected; implementation note N7 recorded.

Rebased base `8333709851` (no move). `akrogon verify` green on
`a71c8f101` — run `b8…` (see `implementation/verify.md`).
Prior reviewed head `df7defe67`; handed-off head `a71c8f101`.
