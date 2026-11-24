# Writer framing plus canonical items

## Question

Q6 How does a section take writer framing and canonical route tiles? (a) one authority per prop: writer binds heading and intro, a canonical projection binds the collection, a script builds the office-scoped list without the page itself; (b) a new `routesSource` key; (c) the writer copies the links.

### Carries

Seed decision #818. Signposts 1a, 3a, 5a. K1 forks/page-data-design.md (typed-prop schema; model-facing compositions guidance changes only in a paid leaf). Merge Q6; rebuttals B 8, C 6.

## Findings

- Rule 13 (`design-create-compositions/kit/contracts.md`) and `content-authority.js` `normalizeContentAuthority` forbid writer sources with `dataSource` (A, B, C).
- `propsSource`, `canonical_section_props`, `service-area-framing` appear in no `dev-build-astro` file (A check, B F18).
- `location-family-routes` is agent-built in `shared-data-prepass.md`, includes the page itself, flattens office groups (B, C).
- Composition recordings quote `propsSource` text (`fixtures/composition-spine/recordings/finalize`, `landing/finalize`, `fixtures/apply-change-routes/recordings/compositions`) (B).

## Taken

A's pick under full autopilot, 2026-11-22: Q6a.

Reason: the writer page is copy's one home and the page plan is the route list's one home (signpost 1a); one executable binding kind in K1's schema (3a). The script side is free and waits on K1's derivation leaf; the contract text and the `propsSource` removal change model-facing guidance and go in one paid leaf, ordered before K1's `page-data-spine-rerecord` where both re-record composition stages.

Rejected: Q6b (a fourth source key duplicating `dataSource`), Q6c (stored copy against 1a).

Binding mechanisms: the list is built by script from the stamped page plan (`tree_parent`, `office`), scoped to the page's office, without the page itself; Rule 18 one geo surface counts the projection; removals in the paid leaf: Rule 13's section exclusion, `propsSource`, `canonical_section_props`, `service-area-framing`, Rule 16, the agent projection step in `shared-data-prepass.md`.

Dissent: none standing.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md CP1 to CP3 and leaves-review-C.md canonical-list-binding 1, composition-contract-by-prop 1, 2):
- The list is the `geo_area` routes of the page's office, without the page's own town (for a `geo_service` page, its `tree_parent` town) (C, B).
- `write-content/kit/templates.md` and `write-content/subroutines/prep/extract-unit-specs.md` also name the removed keys; writer guidance is model-facing, so its recordings join the paid set (B CP2, C 2).
- `normalizeContentAuthority` callers: `check-candidate-bindings.js`, `verify-composition-coverage.js`, `extract-template-family.ts`, `check-extracted-entries.js` (B CP3, C 1).
- The removal criterion reads live skill and script text, not transcripts (B CP1).

Correction 2 2026-11-22 (A's, after ../slots/final-shape-C.md framing-plus-items): `verify-composition-rules-fixtures.js` is also a `normalizeContentAuthority` caller. In `client-voice-spine` the removed keys appear only in raw prompt transcripts, so whether writer prep recordings join the paid set is checked by the leaf before its grant is proposed.
