# Implementation report: blueprint-identity-progression

Serial-solo run (plan D5): one unit, no workers.

## Base and head

- Base before work: `4ebf0a257` (AKROGON_BASE at planning)
- Refreshed onto `a61f027e0` (origin/main) before the first unit; rebase moved the test commit `662d53d48` → `6ededdd21`.
- Head: `41c9d14f8`

## Changed files and reasons

- `6ededdd21` `test(blueprint-identity-progression)` — `.claude/hooks/tests/phase-advance-decisions.test.ts`: 13 `blueprint-identity:` cases proving criteria 1–4, `ws*` helpers parameterized by workspace, `phaseHandoff` gained `omitBlueprint`/`rawBlueprint`. `Test-Change` trailer carried.
- `41c9d14f8` `fix(blueprint-identity-progression)` — the product change:
  - `.claude/workflow/scripts/advance-phase.ts`: `blueprintPhaseRecords` admits only `typeof handoff.blueprint === 'string' && sameBlueprintIdentity(...)` (D1); both supersede compares in `recordSuperseded` and `recordSupersededByRerun`, live and attempt scans, compare by identity (D2).
  - `.claude/hooks/infrastructure/residue-triage.ts`: `hardBreakReplaced`'s replacement compare reads `blueprintsMatch`, preserving absence-equality, refusing one-sided absence and non-strings, using `sameBlueprintIdentity` for two strings (D3).

## Commands and proofs

| Command | Result | Head | Evidence |
|---|---|---|---|
| `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` (base run at planning) | 8 then 9 blueprint-identity fails on base, all 101 existing green | base | `check base2: 1 implementation/check-base2-1793228153455-1993503.log` |
| Violation runs at planning (edit → run → revert) | each target case red for its violation | base | `check v-select-any`, `v-sup-any`, `v-sup-absent`, `v-residue-drop`, `v-residue-defined`, `v-crash` logs in `implementation/` |
| `bun run hooks:typecheck` | clean | `41c9d14f8` | terminal output |
| `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` | 109 pass, 0 fail — all four criteria green | `41c9d14f8` | `check criterion-proof: 0 implementation/check-criterion-proof-1793228296240-2037348.log` |
| `akrogon verify` | green | `41c9d14f8` | `verify leaf 41c9d14f84bb3d933efd1f56761c9ee46ba6d76f: green` |

## Criterion → proof mapping

1. `blueprint-identity: state bare + handoff qualified advances the manifest close` — green on head, was refused `matches no admitted record's inputs.manifest_path` on base (#459 repro).
2. Supersede both directions and both checks: `bare failed record is superseded by a qualified rerun` (recordSuperseded), `bare failed units record is superseded by a qualified rerun` (recordSupersededByRerun), `qualified rerun replaces a bare-name break` (hardBreakReplaced), plus both attempt-scan cases (`preserved bare/qualified attempt`). Green on head.
3. `an other-blueprint record never matches the phase`, `... preserved attempt never supersedes`, `... rerun never replaces a break` — refused as required; red under the select-any/sup-any/residue-drop violations.
4. `both-absent blueprints still replace a break`, `an absent blueprint never replaces a defined break`, `a defined blueprint never replaces an absent break`, `absent and non-string blueprints never match, supersede or crash the close` — green on head; absence-crash proven red by `TypeError: ref.trim is not a function` under the unguarded-call violation.

## Known limitations

- Qualified refs to nonexistent blueprints resolve `null` and mismatch (inherited helper semantics).
- `hooks:selftest` whole-suite run is covered by `akrogon verify`'s receipt rather than a separate leaf run; merge_checks run at merge only.
