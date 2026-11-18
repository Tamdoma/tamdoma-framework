# Fidelity role source (#642)

## Question

1. How does the mockup fidelity gate stop rejecting roles the contract declares?
   - 1a (recommended) Delete `SECTION_SHAPE_ROLES`; `require` `section-shape-contract.ts` by a `__dirname` path; test with `Object.hasOwn(SECTION_SHAPE_BY_ROLE, role)`; delete the scanner's length-13 pin.
   - 1b Use `loadSectionShapeContract` (babel). Cost: `@babel/parser` is absent in client repos.
   - 1c Add `hero` to the copy. Cost: the copy drifts again.

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · `verify-mockup-fidelity.js` `SECTION_SHAPE_ROLES` has 12 roles; contract has 13 with `hero` (A,B,C,D,E) · live client blocker.
- better-than-training · `section-contract.js` requires `@babel/parser` and `@babel/traverse`; `LESSONS.md` bare-consumer line (2026-09-29) (C,D) · rules out 1b.
- better-than-training · `scan-section-shape-alignment.ts` pins `SECTION_SHAPE_VOCABULARY.length === 13` (B) · second copy of the count.
- measured · O1 in slots/final-shape.md.

## Taken

A's pick under full autopilot, not operator words: 1a, as final-shape P4. Rejected 1b, 1c. Recorded only: `section-shape-contract.md` field drift, `kit/contracts.md` role list.

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- contract loads by require from a cwd outside the repo, with own-key membership (leaf fidelity-role-source): command `bun -e "const c=require('<root>/.claude/skills/_shared/schemas/section-shape-contract.ts'); ..."` run from the scratchpad; identity door A local shell (t1xr); target framework main checkout; version d96cde15e4 (file unchanged at 7923277b28); date 2026-11-18; result 13 roles ending `hero`; `Object.hasOwn(SECTION_SHAPE_BY_ROLE,'hero')` true, `'toString'` false; exit 0; cleanup none, read only; limits loads the module only; does not run the gate.
- section shape scanner passes at head (leaf fidelity-role-source): command `bun run sections:scan`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result exit 0, `fixtures=6 violations=0 scanner_errors=0`; cleanup none; limits head only.
- gate reproduces #642 on a hero fixture (leaf fidelity-role-source): command `bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js <site> --mockup-path <mockup.html> --component-library-path <lib> --strict` (slot C); identity slot C local shell (t270); target scratch fixture; version d96cde15e4; date 2026-11-18; result exit 1 `COMPONENT_SHAPE_UNDECLARED ... unresolved consumes_shape "hero"`; cleanup scratch fixture; limits one role.
- recorded fidelity gate replay and lint pass at head (leaf fidelity-role-source): command `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts; bunx biome lint .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js .claude/hooks/scripts/scan-section-shape-alignment.ts`; identity door A local shell (t1xr); target framework main checkout; version 9797fd04e6; date 2026-11-18; result 21 pass 0 fail; lint exit 0 with 1 warning and 2 infos, no error; cleanup none; limits head only.
