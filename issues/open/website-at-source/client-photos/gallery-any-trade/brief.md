# Brief: gallery-any-trade

## What

The gallery trigger is per row: `comp-section-client-gallery` is required for every PLB/SAB site with a SERVICE page and reads no `industry`; `comp-section-service-area-grid` keeps the four trades. Changed together: `design-create-components/scripts/verify-local-business-coverage.ts` (per-row evaluation, the shared `has(industry)` precondition removed), `kit/contracts.md` table, `subroutines/analysis/gap-analysis.md` Step 3.7 early exit, the `industry` input text in `design-create-components/SKILL.md`, and `write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c, whose one precondition sentence for gallery and grid is split per section so the writer emits `client-gallery` framing for every PLB/SAB site. (B) The gallery's feed is `images[]`, as Buffalo verified: `mediaSource` is deleted from `libraries/canonical-sections/client-gallery.md`, the compositions contract, `composition-validator.md` (path-safety scan and `CANONICAL_MEDIA_MANIFEST_EMPTY`), `composition-slot-audit.md` path-safety finding, `_shared/schemas/section-shape-contract.md`, `verify-canonical-section-coherence-fixtures.js`, and the `client-gallery` `allows_absent_when` text in `section-shape-contract.ts`, which reads "absent when the pool holds no client photo".

## Why

#838: the gallery was limited to plumbing, hvac, electrical and roofing, so a pest control site had none until the operator asked. Its documented feed has no writer; Buffalo fed it with `images[]`.

## Done-criteria

These are the door's criteria: seed decision #838 has no `Done when:` clause.

1. The coverage verifier requires `comp-section-client-gallery` for a PLB site in a trade outside the old list (pest control) and for a site with no `industry`, and still requires the service-area grid only for the four trades. Proof: own test, failing before the change. (C)
2. Unit-spec extraction Step 2.6c tells the writer to frame the client gallery for every PLB/SAB site. Proof: model-choice form, the reviewing seat reads the step (it is prose only). (B,C)
3. No live contract, validator, schema or kit fixture reads `mediaSource`, and a client-gallery section fed by `images[]` passes composition validation. Proof: own test of the coherence verifier on an `images[]` gallery; `bun run contracts:verify` passes. (B,C)
