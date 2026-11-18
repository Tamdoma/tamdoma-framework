# Brief: fidelity-role-source

## What

`verify-mockup-fidelity.js` stops keeping its own `SECTION_SHAPE_ROLES` list. It loads `.claude/skills/_shared/schemas/section-shape-contract.ts` with `require` by a path built from the script's own `__dirname`, and tests each `consumes_shape` role with `Object.hasOwn(SECTION_SHAPE_BY_ROLE, role)`. In `scan-section-shape-alignment.ts` the `SECTION_SHAPE_VOCABULARY.length === 13` check is removed, with the import it alone used and the "13-role" wording in the header comment. (A,B,C,D)

## Why

#642: the gate's list has 12 roles and the contract has 13. A client component map that declares `consumes_shape: ["hero"]` fails the gate with `COMPONENT_SHAPE_UNDECLARED ... unresolved consumes_shape "hero"`, which blocks live client builds. The scanner's count is a second copy of the same size. The contract file has no imports, so `require` works in a client repo that has no framework packages; the babel reader `loadSectionShapeContract` does not, because it needs `@babel/parser`.

## Done-criteria

1. Run with its working folder outside the repo, the gate exits 0 on a complete valid scratch site whose component map declares `consumes_shape: ["hero"]`, and the same site with only that role changed to an undeclared one exits non-zero with `COMPONENT_SHAPE_UNDECLARED` naming the role. Proof: the leaf's own test in `.claude/hooks/tests/`, which spawns `bun <repo>/.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` with `cwd` in a temp folder. (A,B,C,D,E)
2. The section scanner and lint stay green and the recorded fidelity gate run still matches. Proof: `bun run sections:scan` exits 0, `bunx biome lint .claude/hooks/scripts/scan-section-shape-alignment.ts` reports no diagnostic beyond its base (1 warning, 2 infos, 0 errors; biome does not lint the `.js` gate), `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts` passes unchanged. (B,C,D)
