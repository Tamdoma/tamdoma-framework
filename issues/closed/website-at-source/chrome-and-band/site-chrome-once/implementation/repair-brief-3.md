# Repair brief: review-B F7 + F8 — overlay binding walk handles type imports; src/data wiring refuses at the fit gate

## 1. Goal

Repair the two open findings on `write-profile.ts`'s overlay carry logic (leaf `site-chrome-once`, check.fix round 3):

- **F7** — A source layout that types an overlay's prop binding with an inline type specifier (`import ActionBar, { type BarOffice } ...`; `const office: BarOffice = officeData`) loses the overlay: `freeIdentifiers` treats the annotation's `BarOffice` as a runtime need while `statementBoundNames` correctly never binds it, so the mount is dropped `unbound identifier: BarOffice`. Buffalo's verified layout has exactly this shape (`FooterOffice` inline type + `office` const).
- **F8** — When the mount's binding closure reaches a `src/data` import (`import footerData from '../data/shared/footer.json'`), today's carry hoists that import into the generated EmDash layout. The convert contract removes source-data imports from the layout surface (`DATA_IMPORT_REMAINS` contract); the fit gate tolerates them in `BaseLayout` only because replacement was assumed to remove them — now it doesn't. Unsupported wiring must refuse at the fit gate before any write.

## 2. Numbered acceptance criteria

1. **F7** — Type-only identifiers are never runtime binding needs: `freeIdentifiers` skips every type-node subtree (type annotations on `VariableDeclaration`s, `AsExpression`s, type args, interface/type-alias bodies — implement via `ts.isTypeNode`-class guard or an equivalent non-value-position rule, verified against the locked fixture shape) and `statementBoundNames` counts no `import type` clause and no type-only named specifier. Result: the locked case converts a `BarOffice`-typed `barOffice` mount into the converted layout's emitted `<ActionBar phone={barOffice.phone} ... />` with `const barOffice` hoisted, no `FooterOffice`-class drop.
2. **F8 writer half** — in `write-profile.ts`'s carry loop, when a needed binding's hoisted import specifier resolves under `src/data` (resolve the specifier relative to `src/layouts/`, i.e. `path.resolve(projectDir, "src", "layouts", spec)` then `isUnderDir(<resolved>, path.join(projectDir, "src", "data"))`; `isUnderDir` is already imported from `convert-shared.ts`), the overlay drops with the logged reason `src/data binding <spec>`, exactly like an unresolvable binding. This is the unreachable-backstop half; the gate below fires first.
3. **F8 gate half** — `collectConvertFitFindings` in `convert-fit.ts` gains an overlay-binding check for the replaced `src/layouts/BaseLayout.astro`: run the same overlay-wiring analysis the writer uses, and for each overlay whose mount-binding closure reaches an import specifier resolving under `src/data`, push a `DATA_IMPORT_REMAINS` finding (`path: "src/layouts/BaseLayout.astro"`, `detail` naming the overlay, its mount and the specifier, `fix` matching the contract's text: move the content into the EmDash seed and drop the import). To share the analysis, move the binding-walk helpers the writer needs into a sibling module (`scripts/lib/convert-shared.ts` or a new `scripts/lib/overlay-bindings.ts`) and import from both files — do not duplicate the ~250-line walk.
4. Both locked cases pass (`bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'overlay'`): typed-binding conversion keeps the mount; the `src/data`-bound mount refuses exit 1 with `DATA_IMPORT_REMAINS` and the source layout untouched. Whole file stays green (58 tests).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — the overlay carry block ~line 596–700, `freeIdentifiers`/`statementBoundNames`/helpers above it
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `collectConvertFitFindings` where the BaseLayout/`REPLACED_FILE_EXTRA` loop lives ~875–895, `skipDataImports`/`dataDir` availability ~495–510
- `.claude/skills/dev-build-emdash/subroutines/convert.md` — the `DATA_IMPORT_REMAINS` contract row (~74)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` ~224–260 — the two locked cases; fixture `test/fixture/src/layouts/BaseLayout.astro` (typed `barOffice`, nested ActionBar import)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — type-skip in `freeIdentifiers`, type-clause exclusion in `statementBoundNames`, `src/data` drop in the carry loop; helper extraction to the shared module
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — the `BaseLayout` overlay `DATA_IMPORT_REMAINS` check
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` or a new `scripts/lib/overlay-bindings.ts` — the shared binding-walk helpers (your judgment; `convert-shared.ts` already carries converter helpers and both files import it)

Chunks that must land first: A's case commit `8c8f093083` — your worktree HEAD. Shared test resource: none. Consumed output: none.

Interfaces (do not reshape): the per-overlay analysis returns one of `{ kind: "carry", importLine, mountText, hoistedStatements }` or `{ kind: "drop", reason }`; the writer consumes it for emission, the fit gate maps `kind: "carry"` findings where a hoisted import resolves under `src/data` into `DATA_IMPORT_REMAINS`. Keep everything `strict`-typed, no `any`.

## 5. Do-not, reasons and exceptions

- Do NOT touch the test file or fixture — locked; red/wrong expectations return a mismatch.
- Do NOT remap mount props onto `chrome`/`nav`/runtime data — the sibling office-data leaf owns that resolution; this leaf refuses what it cannot wire.
- Do NOT run the overlay analysis on files other than `src/layouts/BaseLayout.astro` — the finding names the layout surface only.
- Do NOT add a new finding code — `DATA_IMPORT_REMAINS` is the contract's code for this defect class.
- Do NOT weaken the F6 carry behavior (verbatim import/mount/binding hoist) — F7/F8 repair its edges only.
- Return a mismatch with evidence instead of changing scope; exception = revised brief from A.
- Never run `git stash`; set work aside as WIP then `git reset --soft 8c8f093083` into one returned commit.
- You write and edit no test.

Restated: locks stand because the cases are A's proof and data-model wiring is sibling scope; the only exception is a revised brief.

## 6. Ordered steps

1. Extract the binding-walk helpers (`PATTERN_FRONTMATTER_BOUND`, `AMBIENT_NAMES`, `splitAstroFrontmatter`, `statementBoundNames`, `bindingNameIdentifiers`, `subtreeBoundNames`, `isNonUsePosition`, `freeIdentifiers`, `tagEndIndex`, `braceExpressions`, `findMountElement`, and the per-overlay carry/drop analysis) into the shared module; `write-profile.ts` imports them.
2. F7: type-node subtree skip in `freeIdentifiers`; type-only clause/specifier exclusion in `statementBoundNames`. Run the targeted case → the typed `barOffice` mount carries.
3. F8 writer half: `src/data` drop in the carry loop with the logged reason.
4. F8 gate half: `BaseLayout` overlay `DATA_IMPORT_REMAINS` findings in `convert-fit.ts`; the locked refusal case expects exit 1 + `DATA_IMPORT_REMAINS` + unchanged source layout.
5. Run both targeted cases → green; the whole file → green (58 tests).
6. Deliberate break for the gate: make the fit check skip `BaseLayout` (or emit the data import anyway) → the F8 case must go red (exit 0 with the import in the written layout); revert → green. Keep both run-check lines. The F7 side's break: re-introduce the type-node read → the typed case goes red; revert → green. One break per fix, each shown red.
7. Commit once: `fix(emdash): handle type bindings in overlay carry, refuse src/data overlay wiring`. No `Test-Change:` trailer (no test file touched).

Advisory size: 3 files, ~30 turns; whole-file run ~90s.

## 7. Commands

```
akrogon run-check --name bf78-overlay-cases -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'overlay'
akrogon run-check --name bf78-write-profile-file -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
akrogon run-check --name bf78-gate-break -- <targeted command>      # fit-gate break
akrogon run-check --name bf78-type-break -- <targeted command>      # type-node break
akrogon run-check --name bf78-post-break -- <targeted command>      # after both reverts
```

`bun install --frozen-lockfile --backend=copyfile` once if `node_modules` is absent; `tsc --noEmit -p tsconfig.skills.json` before the commit. Cite every `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 4 criteria met; both targeted cases green, file green, both deliberate breaks red, reverts green; one commit on your worktree HEAD. Report the commit ID, the check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
