# Review A: fidelity-role-source

Base `7f223c53515b5c6fa9a3f1530c0864e7220264e1`, reviewed head `7f5369f9d90e5a0b9575d2bfc0b8bce57f10fc82` (2 commits: test `881d689083` + fix `7f5369f9d9`).

## Diff judgment

- D1 applied exactly: `SECTION_SHAPE_ROLES` deleted, `SECTION_SHAPE_BY_ROLE` required by `path.resolve(__dirname, ...)` against the import-free contract, membership via `Object.hasOwn`. The removed `role === 'unknown'` clause was dead (`hasOwn` rejects it); non-string entries in `consumes_shape` still reject (`hasOwn` coerces, no throw). Precedent `check-extracted-entries.js:81` holds for `.ts` `require`.
- D2 applied exactly: count branch gone, existence check kept, unused import dropped, "13-role" header wording removed.
- No stray edits; diff is 3 files, +99/−11, matching plan Unit 1's owned paths.
- Design exclusions honored: `fidelity-gate.md` byte-identical (recording hash lane green); stale doc role lists untouched.

## Evidence

- `check impl-criterion-1: 0` — 3/3 pass: `hero` exit 0 from foreign cwd, `not-a-contract-role` and `toString` non-zero naming the role.
- `check impl-sections-scan: 0` — COMPLIANT, `fixtures=6 violations=0 legacy_findings=1 scanner_errors=0`.
- `check impl-biome: 0` — 1 warning, 2 infos, 0 errors = base diagnostics.
- `check impl-internal-gate: 0` — 21 pass incl. recorded fidelity replay and gate-text hash.
- `akrogon verify` green on head, receipt `b9634558-cb64-486b-ba67-53fbdd336011`.
- Plan red evidence: `criterion-1-red` (hero rejected at base) and `criterion-1-red-in-flip` (`in` admits `toString`) — both recorded with kept logs.

## Docs

`fidelity-gate.md`, `component-library-analysis.md`, `whole-skill-default.md` name the script path and invocation only — unchanged facts. No `AREA.md` in the diff; no doc claims about the role list. No documented behavior changed.

## Findings

No Fix. No Nit worth a lesson line: the test pins contract sourcing at the real boundary (spawned process, foreign cwd), assertions are on fixed strings (`COMPONENT_SHAPE_UNDECLARED`, quoted role), and no model-choice proxy exists.

## Verdict

ready
