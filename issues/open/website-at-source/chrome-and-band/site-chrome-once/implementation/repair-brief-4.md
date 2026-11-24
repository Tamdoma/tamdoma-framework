# Repair brief: review-B F9 + F10 — carried types resolve; dynamic src/data imports refuse

## 1. Goal

Repair the two open findings on the overlay carry logic (leaf `site-chrome-once`, check.fix round 4), now centralized in `.claude/skills/dev-build-emdash/scripts/lib/overlay-bindings.ts`:

- **F9** — The F7 fix skips type-node subtrees when computing *runtime needs*, but emitted binding statements keep their type annotations verbatim. Buffalo's real shape puts the type specifier on a *different* import than the overlay's (`import Footer, { type FooterOffice } from '../components/Footer.astro'`; `const barOffice: FooterOffice = ...` — fixture now mirrors this). The writer emits `const barOffice: FooterOffice` and never hoists the FooterOffice specifier → generated layout fails `astro check` with TS2304 (unbound type).
- **F10** — `overlayDataImportSpecifier` inspects only `ImportDeclaration` specifiers. A binding that pulls `src/data` via the documented `await import('../data/shared/office.json')` expression (islands.md pattern) hoists the statement verbatim — the dynamic specifier survives into the generated layout, bypassing both the fit refusal and the writer's drop.

## 2. Numbered acceptance criteria

1. **F9** — Type references in *emitted* statements resolve: for every statement the carry hoists into the generated frontmatter, type-position identifiers (annotations, `as` expressions, generic args, `type` alias bodies — the subtrees `freeIdentifiers` correctly skips for needs) must resolve against the source's bound names or the emitted scope. Source-bound type names hoist their binding too: a type-only specifier on an import emits a reduced clause carrying only the needed type specifier (`import { type FooterOffice } from '../components/Footer.astro';` — emit a NEW specifier-only clause, never a duplicate `import Footer` default binding: `Footer` is `PATTERN_FRONTMATTER_BOUND` in the emitted layout). An unresolvable type reference drops the overlay like an unresolvable binding. Extend `AMBIENT_NAMES` with standard type-level globals (`Record`, `Partial`, `Readonly`, `Pick`, `Omit`, `Exclude`, `Extract`, `ReturnType`, `Promise`, `Array`, `Map`, `Set`, `keyof`, etc. as appropriate) so builtin type names never spuriously drop.
2. **F10** — the `src/data` rule applies to *every* import specifier a carry would emit, not just declarations: scan each hoisted statement's emitted text with the existing `importSpecifiers` helper from `convert-shared.ts` (it already matches `import(...)` literals ~line 42) instead of re-walking `ImportDeclaration`s. Writer drop reason stays `src/data binding <spec>`; the fit finding stays `DATA_IMPORT_REMAINS` naming the overlay, mount, and specifier. Dynamic specifiers resolve relative to `src/layouts/` exactly like static ones.
3. All locked cases pass: the mount case asserts the verbatim ActionBar specifier, the prop-bearing mount, `const barOffice`, and a `FooterOffice`-type specifier on a `../components/Footer.astro` specifier import in emitted frontmatter; static + dynamic refusal cases refuse exit 1 `DATA_IMPORT_REMAINS` with the source layout untouched. Whole file green (59 tests).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/overlay-bindings.ts` — the whole module; `freeIdentifiers` ~131–141, `scanLayoutOverlays`, `overlayDataImportSpecifier` ~324–334
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — the carry/drop consumer
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `overlayBindingFindings` ~917–945
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` — `importSpecifiers` ~42
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` ~224–290 — the three locked cases; fixtures `test/fixture/src/layouts/BaseLayout.astro` (FooterOffice on Footer import), `test/fixture/src/components/Footer.astro` (`export type FooterOffice` line 5)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-build-emdash/scripts/lib/overlay-bindings.ts` — type-closure tracking + emitted-specifier data check + reduced type-clause emission
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — only if the interface needs it (prefer keeping the carry/drop interface unchanged; `analysis.hoistedStatements` gains the reduced type clause)
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — only if the `overlayDataImportSpecifier` signature shifts (prefer unchanged)

Chunks that must land first: A's case commit `260d54b6c9` — your worktree HEAD. Shared test resource: none. Consumed output: none.

Interfaces (do not reshape): `scanLayoutOverlays` still returns `{kind:"carry",importLine,mountText,hoistedStatements}`/`{kind:"drop",reason}`; `overlayDataImportSpecifier(analysis, projectDir)` still returns the offending specifier or `null` — now covering expression specifiers. Strict types, no `any`.

## 5. Do-not, reasons and exceptions

- Do NOT touch the test file or fixtures — locked; red/wrong expectations return a mismatch.
- Do NOT emit a second `import Footer` or duplicate any `PATTERN_FRONTMATTER_BOUND` name — the emitted scope already binds it.
- Do NOT strip type annotations from emitted statements — emit the reduced type clause instead.
- Do NOT remap mount props onto `chrome`/`nav`/runtime data — sibling leaf scope.
- Return a mismatch with evidence instead of changing scope; exception = revised brief from A.
- Never `git stash`; set work aside as WIP then `git reset --soft 260d54b6c9` into one returned commit.
- You write and edit no test.

Restated: locks stand because cases are A's proof and data wiring is sibling scope; only exception is a revised brief.

## 6. Ordered steps

1. F9: add a type-identifier walk (mirror of `freeIdentifiers` restricted to `ts.isTypeNode` subtrees — or a position-aware single walk) that yields the type names each emitted statement references; resolve each against `srcBindings`/`AMBIENT_NAMES`/`PATTERN_FRONTMATTER_BOUND`; source-bound names join the hoist set, emitting a reduced specifier clause for import bindings. Resolve `srcBindings` to include type-only names on import statements (hoistable) so the clause can be reduced.
2. F10: replace the declaration scan in `overlayDataImportSpecifier` (and the writer's mirror) with `importSpecifiers` on the emitted text of each hoisted statement + the overlay's own import line.
3. Run the three targeted cases → all green; whole file → 59 green.
4. Deliberate breaks, each shown red then reverted: (a) drop the type-clause emission → mount case red on the FooterOffice assertion; (b) re-narrow the specifier scan to declarations → dynamic case red (converts exit 0). Keep all run-check lines.
5. Commit once: `fix(emdash): resolve carried overlay type bindings, refuse dynamic src/data imports`. No `Test-Change:` trailer.

Advisory size: 1–3 files, ~35 turns; whole-file run ~90s.

## 7. Commands

```
akrogon run-check --name bf910-overlay-cases -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'overlay'
akrogon run-check --name bf910-write-profile-file -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
akrogon run-check --name bf910-type-break -- <targeted>          # type clause disabled
akrogon run-check --name bf910-dynamic-break -- <targeted>       # specifier scan narrowed
akrogon run-check --name bf910-post-break -- <targeted>          # after both reverts
```

`bun install --frozen-lockfile --backend=copyfile` once if `node_modules` is absent; `tsc --noEmit -p tsconfig.skills.json` before the commit. Cite every `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 3 criteria met; three targeted cases green, file green, both deliberate breaks red, reverts green; one commit on your worktree HEAD. Report the commit ID, check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
