# Sub-brief U1b: delete BLUEPRINT_ROW_MISSING from scan-section-shape-alignment

## 1. Goal

Implement plan decisions D3 and the U1b half of D4: `validateBlueprintRows`, `BLUEPRINT_ROW_MISSING`, the `BLUEPRINTS` const and the `blueprintRows()` test helper die in `scan-section-shape-alignment.ts` and its test. The real shape-mismatch refusal (fixtures + `validateCompositionFixtures`) stays. The already-committed test T06 (mismatch refused) passes.

## 2. Numbered acceptance criteria

1. `.claude/hooks/scripts/scan-section-shape-alignment.ts` has no `BLUEPRINTS` const, no `validateBlueprintRows` function, no `'BLUEPRINT_ROW_MISSING'` in `FindingKind`, and no call to `validateBlueprintRows` inside `scanRepo`.
2. The docstring drops the `BLUEPRINT_ROW_MISSING` bullet and the "blueprint Phase Contracts rows" input phrase.
3. `.claude/hooks/tests/scan-section-shape-alignment.test.ts` has no `blueprintRows()` helper and no call site that uses it (`fixtureTree` is simplified to not spread it in).
4. `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts` exits 0, including the pre-committed T06 and all pre-existing tests T01-T05.
5. `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/phase-contract-tables-u2/.claude/hooks/scripts/scan-section-shape-alignment.ts` — `BLUEPRINTS` at ~line 100, `validateBlueprintRows` at ~line 339, call site at ~line 474, docstring at top.
- `/home/ivan/.akrogon/worktrees/framework/phase-contract-tables-u2/.claude/hooks/tests/scan-section-shape-alignment.test.ts` — `blueprintRows()` at ~line 55, `fixtureTree` at ~line 80.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/hooks/scripts/scan-section-shape-alignment.ts`
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts`

Shared test resource: none. Depends on: nothing. Must land before: nothing.

Concrete changes:

A. `scan-section-shape-alignment.ts`:
   - Delete the `BLUEPRINTS` const.
   - Delete the `validateBlueprintRows` function.
   - In `scanRepo`, remove the `...(options.reportMode ? [] : validateBlueprintRows(root))` line inside `violations`.
   - Delete the `BLUEPRINT_ROW_MISSING` member from `FindingKind`.
   - Docstring: delete the `BLUEPRINT_ROW_MISSING:` bullet and the phrase "blueprint Phase Contracts rows" from the Inputs line.
   - Leave `readText`, `firstMatchingLine`, `walkFiles`, `walkJsonFiles`, `componentTemplatePath`, `validateCompositionFixtures`, `validateComponentMaps`, `scanFixtures`, `validateContract`, `toExitCode`, `renderJsonReport`, `renderHumanReport`, `parseArgs`, CLI main all untouched.

B. `scan-section-shape-alignment.test.ts`:
   - Delete the `blueprintRows()` function.
   - Simplify `fixtureTree(fixtureJson)` to return `{ '.claude/skills/_shared/schemas/section-shape-contract.ts': minimalContract(), '.claude/hooks/scripts/fixtures/section-shape-alignment/01-fixture/fixture.json': fixtureJson }` (drop the `...blueprintRows()` spread).
   - Everything else stays.

## 5. Do-not, reasons and exceptions

- Do NOT delete `validateCompositionFixtures`, `scanFixtures`, `validateComponentMaps`, `SECTION_SHAPE_MISMATCH`, `SECTION_SHAPE_UNDECLARED`, `COMPONENT_SHAPE_UNDECLARED`, `LEGACY_FLAT_CONSUMER`, `FIXTURE_EXPECTATION_MISMATCH` — the real shape checks stay (brief criterion 3).
- Do NOT write or edit any test beyond deleting `blueprintRows()`/`fixtureTree` — T06 is pre-committed and correct. A test that stays red once your code is correct is a mismatch — return it, never fix it.
- Do NOT touch the `.claude/hooks/scripts/fixtures/section-shape-alignment/` JSON files — nothing there changed.
- Exception: none expected.

## 6. Ordered steps

1. Delete the three things in the scanner + docstring + kind + call site.
2. Prune the two test helpers.
3. `bun install --frozen-lockfile --backend=copyfile`, run the test command.

Advisory size: 2 files, ~5-7 turns.

## 7. Commands

- `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts`
- `bun run hooks:typecheck`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- Test file exits 0.
- `bun run hooks:typecheck` exits 0.
- Commit on this detached worktree with message `feat(phase-contract-tables): remove blueprint row check from section-shape scanner` and a `Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts <reason>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
