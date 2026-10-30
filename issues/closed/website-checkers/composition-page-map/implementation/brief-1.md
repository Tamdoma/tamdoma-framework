# Brief 1 — U1: resolver + checks 16–18 (composition-page-map, wave 1)

## 1. Goal

Plan D1, D3, D4, D5, D10: replace file-name/folder/PascalCase inference in checks 16, 17, 18 of `verify-astro-architecture.js` with one page-map resolver module, per the leaf design's locked Q1 decisions (all corrections binding).

Worktree: `/home/ivan/.akrogon/worktrees/framework/composition-page-map-u1` (already checked out at the leaf HEAD `bf12372657`; install deps there first).

## 2. Acceptance criteria

1. New module `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` (CommonJS) exports:
   - `normalizeRoute(route)` — moved verbatim from `verify-page-map.js` (lowercase, leading `/`, strip `.html`, strip trailing `index`, strip trailing `/` except root).
   - `readPageMap(projectPath)` → `{ entries } | { missing: true }` where missing means `.page-map.json` absent or unreadable.
   - `entryForRoute(entries, route)` → the entry whose `route` normalizes equal.
   - `routeFileFor(entry)` → `{ file } | { finding }` — the entry's single `sources` member under `src/pages/`; zero or several → `{ finding }` naming the count.
   - `templateEntries(entries, composition)` → entries whose `unit_id` is in `composition.pages`.
   - `routeFamilies(entries, templateCompositions)` → map of route-file path → template compositions with member entries on it.
   - `sectionComponent(component, section, components)` → resolve a composition section to its component-map entry: `section.variant === 'image'` follows the base entry's `imageVariant` id; result is the map entry plus `{ marker: 'inline' }` for `status: 'inline'`, `{ finding: 'needs-creation-or-absent', component }` for `status: 'needs-creation'` or missing.
   - `pageImports(pageFileAbs)` → array of `{ local, specifier, resolved }` for each `.astro` default import; `resolved` is the relative specifier resolved against the page file's directory to a real file, or `{ finding: 'import-source-unresolvable' }` for non-relative specifiers or unresolvable ones.
   - `matchComponent(resolvedPath, astroComponent)` → `resolvedPath` ends with `astroComponent` (folder included, e.g. `sections/SectionHero.astro`); a flat filename-only `astroComponent` matches by file name.
2. `verify-page-map.js` deletes its local `normalizeRoute` and requires it from `./lib/architecture/composition-page-map-resolver.js` — NOTE: another worker edits `validateEntries` in the same file; touch only the import + function removal + module.exports, and preserve their edits when you cherry-pick lands (your diff and theirs must not overlap — do not touch `validateEntries` or the self-test cases).
3. `composition-checks.js` rewritten per D3–D5: `checkCompositionParity(projectPath, compositionMapsPath, strict, componentLibraryPath, mockupPath)`, `checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath)`, `checkCustomPageFileStrategy(projectPath, compositionMapsPath, componentLibraryPath, mockupPath)`.
   - All three: `compositionMapsPath` absent → existing early skip. `.page-map.json` absent → report `PAGE_MAP_MISSING` once (check 16/18 in `files`, check 17 as a violation object).
   - Check 16: custom `composition.page` → normalized route → entry (none → finding) → `routeFileFor` (zero/two src/pages sources → finding) → `pageImports`; each composition section's resolved component (`matched` entries) must appear among the page's imports whose resolved file `matchComponent`s the entry's `astroComponent`; the matched import's `local` name is the render-order tag. Order = filtered render order equals composition `order` on custom pages and on route files serving one family. Shared route file (≥2 families): presence only per family + `console.log('[WARN] ...')` naming the file and families (never in `files`). `inline` sections excluded from import/order, listed as `[WARN]`. `needs-creation`/absent map entry → named finding. Extra imported components matched to the component map but not in that file's composition sections → named finding (keep existing wrapper skip list). `compIdToPascalVariants` deleted.
   - Check 17: same resolution for custom pages and each template family route file; per overflow-triggering section (`section.overflow === true` or map `contentArea.maxParagraphs != null || contentArea.overflow`), the `.split(/\n\n/)` paragraph-split pattern and strategy markup (`accordion` → `<details>`/`<summary>`; `readmore` → `aria-expanded`/`aria-controls`) must exist in the page file OR in the section's resolved component file (the matched import's resolved path). Split absent from both → finding. `component` map entry `needs-creation`/absent/`inline` handled as check 16. No silent skip on missing page/route file. Keep the md() sanitization sub-check on the page file frontmatter (also scan resolved component file frontmatter).
   - Check 18: custom `composition.page` → entry → route file; the `src/pages/` source containing `[` → violation (keep message style "CUSTOM pages MUST have individual page files").
   - `verify-astro-architecture.js`: the three call sites pass `componentLibraryPath`/`mockupPath`; signature/order at lines ~981-1011.
4. All checks 16–18 assertions in `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` pass (the architecture-side expectations; coverage-side assertions may still be red — another worker owns `verify-composition-coverage.js`, do not edit it).
5. No behavior change outside checks 16–18 and the moved `normalizeRoute`.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (file to rewrite)
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js` (`normalizeRoute` lines 10-20, module.exports)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` lines 660-700 (arg parsing), 975-1020 (call sites)
- `.claude/skills/dev-build-astro/scripts/lib/component-map.js` (`componentMapCandidateDirs` — copy this pattern for locating `_component-map.json`)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` (`splitFrontmatter` — reuse for check 17 md() scan)
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` (`walkFilesCached` — still used for composition dirs)
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (the assertions you must satisfy; read the whole file)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js`
- EDIT `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (rewrite of the three checks; keep `module.exports` names)
- EDIT `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (three call sites only)
- EDIT `.claude/skills/dev-build-astro/scripts/verify-page-map.js` (delete `normalizeRoute` def, add `require`, keep export name — another worker edits `validateEntries` and self-test cases in the same file; stay out of those regions)

Component-map entries you consume: `components[id] = { status: 'matched'|'inline'|'needs-creation', astroComponent: 'sections/X.astro' or 'X.astro', imageVariant: 'comp-…', contentArea: { maxParagraphs, overflow, overflowStrategies } }`.

The test project's page-map entry shape: `{ route, unit_id, data_file, template, sources[] }`.

## 5. Do-not

- Do not edit `verify-composition-coverage.js` — owned by another worker in this wave; its assertions may stay red.
- Do not touch `validateEntries`, self-test cases, or `writeFixtureFile` in `verify-page-map.js` — another worker owns them; touching them breaks their cherry-pick.
- Do not write or edit tests — planned tests live in the test commit; a red or wrong one is a mismatch returned to A.
- Do not use a component root or `_shared/libraries/page-map/index.ts` (it is TypeScript; these scripts are CommonJS/Node).
- Do not delete `strict` handling or the existing `walkFiles` cache use for composition dirs.
- Do not keep file-name/folder inference (`compIdToPascalVariants`, `relPage === slug`, `typeLower` prefix matching) — all must go.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restated: these exclusions bind; the only override is a revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (deps are needed to run bun test).
2. Write the resolver module (criterion 1). Reuse `walkFiles`/`splitFrontmatter` patterns from siblings.
3. Move `normalizeRoute` out of `verify-page-map.js` (criterion 2).
4. Rewrite the three checks (criterion 3) and update the three call sites.
5. Run the targeted test command; iterate until the check-16/17/18 assertions pass. Coverage assertions in the same file may stay red — do not chase them.
6. `node --check` both edited scripts; commit your files only.

Advisory size: 4 files, under 40 turns.

## 7. Commands

Targeted: `cd /home/ivan/.akrogon/worktrees/framework/composition-page-map-u1 && bun test ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — expect the architecture-side assertions green; `PAGE_MAP_MISSING` and coverage assertions may remain red (owned by another worker). Also `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` must stay green (your normalizeRoute move must not break it; the two unit_id cases are another worker's and may be red — record their status, don't fix).

## 8. Done-when, evidence and report

Checks 16–18 resolve through `.page-map.json` with every criterion-1 arch assertion and criterion-2 arch finding assertions green; commit on detached HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
