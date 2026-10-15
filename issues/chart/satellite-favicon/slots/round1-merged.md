# Merged round-1 notes: satellite-favicon (A, B, C)

Sources: [round1-B](round1-B.md), [round1-C](round1-C.md), A's own inspection. origin/main d09a6f323, 2026-10-13.

## Findings
- M1. Favicon is the logo asset (`render-page.ts:491`). No favicon field in the render context (`templates/context.ts:24`). Preview (`site-dist.ts:784`) and dist (`site-dist.ts:822-840`) paths both need a new asset slot. (A,B,C)
- M2. Rendered sites bootstrap with `svg_only: true` (`site-dist.ts:727-741`), which writes no image manifest (`run-bootstrap.mjs:1-4`, `:18-26`). Mark evidence that lives only in the manifest never runs for rendered sites. The bootstrap cache list (`site-dist.ts:466`, `:503`) must include the new file. (A,B,C)
- M3. Logos get variety from seeded picks, not uniqueness: 8 families x 4 compositions x 2 temperaments (`generate-logo.mjs:8-17`), drawn per site in that site's colours and first letter. Two sites can share a shape in different colours, so a byte check almost never fires. (A,B,C)
- M4. `pick` is `values[hashInt(seed) % values.length]` (`hash.mjs:11-13`). Growing a picked list reshuffles existing sites on their next regeneration. Assign-once precedent: `variant-assignment.json` (`variant-assignment.ts:209-232`). (C)
- M5. The audit has a byte-hash halt (`PHOTO_HASH_SHARED`, `audit-core.ts:960-969`) and numeric pairwise metrics (`:1542-1557`). Payload and comparison schemas are closed (`per-site-comparison-payload.schema.json:6-21`, `network-comparison.schema.json:27-34`), so a new field or metric needs paired schema changes. (A,B,C)
- M6. Pairwise checks are skipped below `network_comparison_min_sites`, default 2 (`audit-core.ts:614-629`). (C; A checked the default)
- M7. Renderers are frozen bundles kept per build unless explicitly upgraded (`render-sites.ts:145-157`, `freeze-renderer.ts:74-78`). Source edits alone don't change existing networks. (B)
- M8. Reference fix: commit `901adf18` in Tamdoma/robert-b-payne is an X-Robots-Tag deploy fix, but the favicon code exists in that revision, added by `6f0b4a40` (2026-08-02) and `bea3f707` (2026-08-06). It has 6 container shapes, a mark hash of `family|accent|monogram` that ignores colour, and a `favicon_mark_distinctness` metric. It writes `06-images/favicon.svg` alongside the other SVGs, but the audit reads mark evidence only from the manifest (`audit-core.ts:504-506` there), so its evidence path misses this repo's svg_only route. It expects payload 2.0.0 (this repo emits 3.1.0) and has no collision resolution, so with a fixed first letter it has only 8 possible marks. The asset generator is reusable, the evidence path is not. (B; A verified the files at that ref. A's and C's earlier "no favicon code" claims were wrong, so round1-C section 2 is superseded.)
- M9. Google Search favicon formats: BMP, GIF, ICO, PNG, JPEG, PPM, TIFF. SVG is not listed. Square, at least 8x8, over 48x48 recommended. https://developers.google.com/search/docs/appearance/favicon-in-search, updated 2026-08-28. (B; A verified 2026-10-13)
- M10. Outside: Shodan and Censys index favicons by file hash (B S1, C S1). A practitioner footprint guide lists repeated favicons and logo patterns as network footprints (B S2). No source says Google uses a recoloured-mark rule. Q1 is a product rule. (B,C)

## Q1 merged
All three recommend "same underlying mark, ignoring colour and SVG bytes" (A,B,C). The audit checks that the favicon actually linked by the HTML matches its recorded mark, and missing or inconsistent evidence fails rather than passes (B). That also covers C's byte-backstop hole (C).

## Q2 merged
All three recommend that existing sites keep their recorded marks, newcomers get unused marks, and the run halts when the catalog runs out (A,B). C left exhaustion open (C X3). Record the assignment once per site, so library growth does not reshuffle anyone (C, M4).

## New questions for the operator
- Q3. Migration: which existing sites get a separate favicon, and when (new renders only, explicit renderer upgrades, or all active v2 networks)? Recorded 0.3.0 networks stay excluded: they take only shutdown commands (`runbook.md:91`). (B Q3, C Q9, B rebuttal F3)
- Q4. Pre-existing duplicates and catalog exhaustion: may a repair change a live site's mark, and does exhaustion halt or ask for new artwork? (B Q4, C Q5)
- Q5. Must the favicon match its own site's logo (same family), or may it vary independently? Tying them caps the catalog at about 8 per first letter (M8). (B Q5, C Q7)
- Q6. Format: SVG only as today, or also a PNG/ICO so Google Search can show it (M9)? (C Q6, B S3)

Implementer details, not operator questions: where the mark record lives on the svg_only path (B Q6, C Q3), and verdict shape, halt or pairwise (C Q8). Both follow from shared-contracts 2a and get settled in the design.

## Rebuttal outcomes
- B F1, F2, F3 and C X1, X2, X3, X5 applied above.
- C X4 (who prevents a collision: allocation at generation or audit-detect then human reseed) is answered by Q2. Recording and allocating unused marks requires network-level input at generation, and the audit stays as the check. Recorded in the Q2 options.
- Q7 dropped: CHART.md:4 already scopes distinctness to one network (B F2).
