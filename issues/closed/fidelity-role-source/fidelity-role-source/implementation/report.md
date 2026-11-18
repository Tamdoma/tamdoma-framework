# Report: fidelity-role-source

Serial-solo implement (plan: 1 wave, 1 unit). Base `7f223c53515b5c6fa9a3f1530c0864e7220264e1` (unchanged at implement end); committed head `7f5369f9d90e5a0b9575d2bfc0b8bce57f10fc82`. Refreshes: pre-unit and post-commit, both already on `origin/main` tip — no rebase moves.

## Changed files

- `7f5369f9d9` — `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`: deleted the 12-role `SECTION_SHAPE_ROLES` copy; `require`s `SECTION_SHAPE_BY_ROLE` from `section-shape-contract.ts` by a `__dirname`-relative path (D1). Membership test is now `!Object.hasOwn(SECTION_SHAPE_BY_ROLE, role)`; the dead `role === 'unknown'` clause went with the copy.
- `7f5369f9d9` — `.claude/hooks/scripts/scan-section-shape-alignment.ts`: `validateContract` keeps the existence check, drops the `SECTION_SHAPE_VOCABULARY.length === 13` branch; dropped the now-unused import and the "wrong 13-role vocabulary" header wording (D2).
- `881d689083` — `.claude/hooks/tests/fidelity-role-source.test.ts` (new, plan-pass commit before product code): 3 cases per plan D3.

## Proofs

- Criterion 1 — `bun test --isolate ./.claude/hooks/tests/fidelity-role-source.test.ts` on `7f5369f9d9`: 3 pass 0 fail (`check impl-criterion-1: 0`, log `implementation/check-impl-criterion-1-1795002814611-4127819.log`). `hero` exits 0 from a foreign cwd; `not-a-contract-role` and `toString` exit non-zero with `COMPONENT_SHAPE_UNDECLARED` naming the role.
- Criterion 2 — on `7f5369f9d9`:
  - `bun run sections:scan`: COMPLIANT, `fixtures=6 violations=0 legacy_findings=1 scanner_errors=0` (`check impl-sections-scan: 0`).
  - `bunx biome lint .claude/hooks/scripts/scan-section-shape-alignment.ts`: `Checked 1 file`, `Found 1 warning`, `Found 2 infos`, 0 errors — base diagnostics only (`check impl-biome: 0`).
  - `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts`: 21 pass 0 fail, recorded fidelity replay + `fidelity-gate.md` hash intact (`check impl-internal-gate: 0`).
- `akrogon verify` on `7f5369f9d9`: **green**, receipt `b9634558-cb64-486b-ba67-53fbdd336011` (covers `checks.cheap` = `framework:verify:cheap`, including `lint`, `sections:scan`, `hooks:selftest`).

## Commands sized minutes+

`akrogon verify` — wall time ~9 min (cheap stage only; `merge_checks` left for the merge turn). Everything else seconds.

## Env / grants

No `Missing:` lines; `grants: []`, no paid or model launches — no count lines.

## Known limitations / unverified criteria

None. Both criteria proven on the committed head. The fix reaches client sites through their next framework update (design release note).
