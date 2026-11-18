# Design: fidelity-role-source

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/fidelity-role-source.md, `## Taken` (A's pick under full autopilot), final-shape P4 with check corrections K5:

Delete `SECTION_SHAPE_ROLES` from `verify-mockup-fidelity.js`; `require` `section-shape-contract.ts` by a `__dirname`-relative path and test membership with `Object.hasOwn(SECTION_SHAPE_BY_ROLE, role)` (B,C,D; O1). No babel reader: `section-contract.js` needs `@babel/parser`, which client site repos lack (C,D). Delete the `SECTION_SHAPE_VOCABULARY.length === 13` assertion in `scan-section-shape-alignment.ts` (B). Drop the now-unused `SECTION_SHAPE_VOCABULARY` import and the "13-role" header wording so `bun run lint` stays green (C). Do not edit `fidelity-gate.md`: its text hash is pinned by a model recording (D).

Reason: signpost 2a (delete the copy; the contract is the one source and the gate itself still catches an undeclared role). Foreclosed: adding `hero` to the copy (drifts again); the babel reader (fails in client repos); dropping the membership check (nothing else checks a client's component map at build time).

Membership uses `Object.hasOwn`, never `in`: `'toString' in SECTION_SHAPE_BY_ROLE` is true (D).

Exclusions, recorded only: `section-shape-contract.md` field drift (C); `design-create-compositions/kit/contracts.md` role list (D); `template-composition.md` role list, a stale copy of `template-atoms.js` `CANONICAL_ATOM_ROLES` missing `hero` (D).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: one good case and one broken case through the real script from a foreign cwd; no test that pins the role count or names.

## Leaf architecture

- Owned: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and the leaf's new test in `.claude/hooks/tests/`, which `hooks:selftest` already runs by folder (D,E). `internal-gate-function.test.ts` and `wireframe-readers-move.test.ts` already spawn this verifier there.
- Interface used: `section-shape-contract.ts` exports `SECTION_SHAPE_BY_ROLE` (own keys are the 13 roles). The script is CommonJS run by `bun` (`fidelity-gate.md` invokes it with `bun`); a Bun `require` of a `.ts` file has precedent in `check-extracted-entries.js`.
- Consumers: `dev-build-astro` fidelity gate (`fidelity-gate.md`, not edited); `internal-gate-function.test.ts` runs `verify-mockup-fidelity.js` over committed fidelity fixtures and the recorded project copy, and checks the `fidelity-gate.md` hash (C).
- Release: the fix reaches a client only through its next framework update.
