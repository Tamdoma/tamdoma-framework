# Review B: compositions-rules

Base: b23ddb3f47b001d2c06ac81f0d07d27f6e97c992
Head: 499e431a (22 files, +823/-47)

## Verdict: nits

## Done-criteria check

1. `contracts.md` + `template-composition.md` express framing as `propsSource` projection (`unit-spec-v1`/`service-area-framing`/page-type variant); Gate 9.4 validates the binding, resolves it against `canonical_section_props`, rejects literals via `CANONICAL_FRAMING_LITERAL`. Met.
2. Step 4.6 states ends-on-CTA and one-geo-surface; Gate 10 enforces both on custom and template. Met.
3. Gate 11 fails written sections with no referencing composition section (`content_path` + manifest + `<!-- section: id -->` markers); Gate 6.1 is `HALT: BACKGROUND_PARITY`. Met.
4. Each new rule has failing and passing fixtures; existing composition tests pass. Met — verified by running both harnesses.

## Verification evidence

- `node verify-canonical-section-coherence-fixtures.js` → PASS (12 fixtures incl. new framing-literal/unresolved negatives).
- `node verify-composition-rules-fixtures.js` → PASS (6 fixtures, each negative halts on its code).
- `bun run hooks:parity` → 36/36; `bun run contracts:verify` → ok (pre-existing warnings only); `sections:scan`/`skills:scan` compliant.
- No AREA.md files in the diff; area-path check vacuous.
- Diff inspected in full: docs match plan D1–D8; hydration steps removed from both build subroutines; `unit_specs_path` correctly retained as validator input; blueprint reference stays valid; no stale hydration text remains.

## Nits

- N1: `verify-composition-rules-fixtures.js` treats a page with no covering composition (or a slug absent from `writtenSections`) as zero written sections and passes. Doc Gate 11 halts on an unresolvable page file; that documented halt path is unexercised by any fixture.
- N2: `propsSource` shape validation on non-service-area-grid components (doc Gate 9.4: shape-only + `UNKNOWN_CANONICAL_PROJECTION`) has no fixture coverage in either harness.

Both are proof-aid fidelity gaps consistent with the repo's fixture-boundary convention (agent-mediated contract checks); the documented rules are correct and every fixtured rule has pass/fail coverage. Neither is a defect in the contract surface.

## Recorded limitations (not findings)

- `dev-build-astro` does not resolve `propsSource` at build time — consumer-side resolution belongs to the astro-prep-and-extraction leaf; documented in plan and reports.
- `section-shape-contract.md:53` still claims literal writer-owned framing props are legal — stale after this leaf, but the file is excluded (slot-and-hero-fields leaf). Flagged for the merge/review record.
