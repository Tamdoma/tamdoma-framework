# Brief: slot-and-hero-fields

## What
Require every declared component slot and per-page-type hero fields, with fixtures.

## Why
Report component-slot-coverage and intake A91. `.claude/skills/_shared/schemas/section-shape-contract.ts:123-131` requires only `heading` for the hero, so eyebrow and subheadline silently dropped; no per-page-type hero field rule exists in dev-build-astro.

## Done-criteria
1. `section-shape-contract.ts` hero `required_fields` includes eyebrow and subheadline, and every section shape lists all slots the component declares.
2. A per-page-type required hero field table lives in `.claude/skills/dev-build-astro/kit/contracts.md` and `subroutines/finalize/content-extraction-finalize.md` gates on it.
3. Fixture under `dev-build-astro/scripts/test/section-required-fields/` fails when a required slot is empty and passes when filled; the `composition-coverage` gate in `verification-gates.json` consumes the updated contract.
4. Existing gate tests pass.
