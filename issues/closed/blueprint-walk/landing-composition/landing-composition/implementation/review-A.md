# Review A — landing-composition

Base reviewed: `d1dcc899d` (merge-base with origin/main). Head reviewed: `4606bbb71`. Diff: 61 files, +3659/-62 (the leaf's own tree only; the rebase pulled main's unrelated commits out of the range).

## Verdict: nits

## Evidence

- `check lc-final-tests: 0 implementation/check-lc-final-tests-1792298496826-2346176.log` — 105 tests across `landing-composition.test.ts` + `composition-spine.test.ts`, all seven done-criteria green on this head.
- `check lc-capture12: 0` — the live three-stage capture; `recordings/landing/` committed with `meta.consumed_copy_recording: client-voice-spine/landing/happy`.
- `akrogon verify` green on the committed head (`check-cheap-1792298529680-2346868.log`).

## Checked

1. **offerRoutes / reserve-offer parity**: `offerRoutes` emits the verbatim arrays; `buildEntry` consumes them; the sitemap swap (thank-you ↔ privacy) preserved. Reservation fixture green.
2. **family-membership census mode**: flag exclusivity by sorted key comparison; stems→routes via `CENSUS_ROUTE_SEGMENT` + `offerRoutes`; SECONDARY from `legalPages`; census errors propagate.
3. **check-candidate-bindings census mode**: `--landing-census`/`--offer-slug` required together, ia positional must be `-`; `censusSections` pairs first-N `##` blocks with census names, trailing blocks under stem, fewer blocks falls back to stem.
4. **Contract variants**: planner/validator/extraction-prep `when.blueprint` bare names — consistent with `enter-blueprint` writing state verbatim and recorded handoffs. Website variants keep the only resolvable keys.
5. **Blueprint split**: `composition-maps-prep`/`composition-maps`/`composition-maps-finalize` matches the website topology (`route:` on prep/finalize, `parallelizable: true` on batch); gate rows repointed (PCC-LAND-012 to prep, PCC-LAND-013/026 + IPW/SCA-LAND-001 to finalize); Phase 3d prose, inputs (census replaces `landing-page-variants.md`), outputs (`_composition-notes.md` at root) consistent.
6. **Recording**: prep/compose/finalize dirs carry draft-report, handoff, session, transcript, captures, output; finalize draft binds `landing_copy_path`+`offer_slug`; notes show Gates 0/12/13 YES.
7. **AREA.md**: `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` name none of the touched paths. No broken index pointers.

## Nits

- **N1 — Gate 11 landing path underspecified.** `composition-validator.md` Gate 11 step 1 resolves page files "under `landing_copy_path` as the census names it" but landing copy has no `manifest.yaml` and no `<!-- section: -->` markers, so steps 1–2's procedure does not apply verbatim. The captured run navigated it (notes map 9 census sections to 9 declared sources explicitly), but the doc does not record that resolution; a future agent reads an underspecified path. Deferred: no consequence today beyond the doc gap the recording partially covers.
- **N2 — Subroutine catalogs not updated.** `design-create-compositions/SKILL.md`'s catalog still lists `ia_path, content_path` as `prep/page-planner` key inputs and `dev-build-astro/SKILL.md`'s catalog lists `writer_content_path` for `compute-content-batch-assignments`; the landing path's `landing_copy_path`/`offer_slug` appear only inside the subroutine docs. Catalog rows are summaries, not contracts, and both files received landing-path edits elsewhere, so this reads as a completeness nit.
- **N3 — `legalPages` suffix matching.** `family-membership.ts` routes a legal stem by `endsWith('/' + segment)` over `offerRoutes`; a legal file with a suffix collision (`policy` vs `privacy-policy`) or a new legal name would pick the first matching route, and a legal name absent from `CENSUS_ROUTE_SEGMENT` throws. `readLandingCensus` hardcodes `variantPages: []`, so no census today produces a colliding name; the throw-on-unknown behavior is the safe side.

## Test-Change trailers

Not B; trailer audit not this seat's job.

## Fixes

None.
