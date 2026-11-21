# Plan: check16-used-imports

## Done-criteria (from brief)

1. #749 Done when, item 8: a page using an image-variant section and a page with a declared wrapper pass check 16, and a page importing a map section its composition does not use still fails with the extra-import finding. Proof: cases in `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, the pass cases failing on main.

## Decisions

- **D1 — Port the Buffalo item-8 hunk verbatim.** Buffalo commit `61909e327` (read-only `git show`) changed `checkCompositionParity` in `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` in exactly two places, and `diff` of Buffalo's file at HEAD against main shows main differs only by this fix (no other hunks to adapt or drop). Port:
  - In the section loop: `if (typeof section.wrapper === 'string' && components['comp-' + section.wrapper]) usedIds.add('comp-' + section.wrapper);` — a declared `wrapper` that names a map component (`"sheet"` → `comp-sheet`) marks that component used.
  - In the extra-import scan: `.find` → `.filter` to `hits`, and flag extra only when `hits.length > 0 && !hits.some(([id]) => usedIds.has(id))`. One file backing several map entries (a base entry and its `imageVariant`) is in use when any entry is.
- **D2 — `wrapper` exact-match only.** Buffalo marks `comp-<wrapper>` only on exact key match; a compound value like `"sheet > area-grid"` (present on the real Buffalo homepage) forms no key and marks nothing. Kept as-is: it is the locked mechanism and the homepage still passed there because other sections carry plain `"sheet"`. Open limitation, preserved.
- **D3 — Fixture extends the existing `materialize()` page-map project** in `composition-page-map.test.ts` (per criterion, "cases in" that file). New constants reuse `SHARED_MAP = { ...COMPONENT_MAP, ... }` and `materialize({ componentMap, compositionsCustom, pages })` overrides; `.page-map.json` entries appended post-materialize as the existing break tests do. No new fixture machinery.
- **D4 — Variant case must share one `.astro` file.** On Buffalo, `layout/SectionAboutStory.astro` backs both `comp-section-about-story` and `comp-section-about-story-image`. Fixture: `comp-shared` (`imageVariant: 'comp-shared-image'`) and `comp-shared-image` both → `sections/SectionShared.astro`; the page uses `variant: 'image'` and imports that file. This is the shape the old `.find` gets wrong (base entry ordered first, used id is the variant's).
- **D5 — Wrapper case.** `comp-sheet` → `layout/Sheet.astro`; the composition section carries `wrapper: 'sheet'`; the page imports `Sheet` and renders the section component inside it. Under the port, `comp-sheet` enters `usedIds` in the section loop and the extra-import scan skips it.
- **D6 — Negative shared-file case.** A page importing `SectionShared.astro` (two map entries) whose composition uses neither still reports "extra imported component" — proves `hits.some(used)` cannot collapse to "any hit exists".
- **D7 — No resolver change.** `resolver.sectionComponent` already resolves `variant: 'image'` through `imageVariant` (sibling leaf `variant-component-lookup`, item 4, landed). `check16-layout-follow` (#758) owns where imports are read from; this leaf touches only used-import accounting.
- **D8 — No doc changes.** `post-build-gate.md`/`fidelity-gate.md` describe check 16 generically ("no extra section-level components that aren't in the composition"); the fix narrows the finding, keeping those claims true.

## Read-first paths

- `/.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — `checkCompositionParity` (the only product edit).
- `/.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `sectionComponent`, `pageImports`, `matchComponent` (consumed, not edited).
- `/.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — `materialize()` fixture and existing break cases (edited).
- Buffalo evidence: `git -C "<Buffalo Exterminators>" show 61909e327 -- '.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js'`; real shapes at `.spec/workspaces/website/deliverables/design/compositions/buffalo-exterminators/custom/homepage.json` and `components/buffalo-exterminators/_component-map.json` (read only).
- `learnings/LESSONS.md` 2026-09-13 entries: leaf artifacts go to the registered checkout's `issues/` tree; `bun test` needs the `./` prefix.

## Needed interfaces

- `checkCompositionParity(projectPath, compositionMapsPath, strict, componentLibraryPath, mockupPath)` — unchanged signature.
- `resolver.pageImports`, `resolver.matchComponent`, `resolver.sectionComponent`, `resolver.entryForRoute`, `resolver.routeFileFor`, `resolver.routeFamilies` — unchanged.
- Test harness: `materialize(overrides)`, `runArchitecture(project, maps, library)` — unchanged; new constants and two tests added.

## Units and waves

One unit → serial-solo (A implements).

**W1-U1 — check16 used-import accounting + page-map cases.**
Owns: `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js`, `.claude/skills/dev-build-astro/test/composition-page-map.test.ts`.
Shared test resource: none (temp-dir fixture).
Depends on: none (blocked-by: []). File overlap with `check16-layout-follow` exists in `composition-checks.js` but is disjoint in content (import reading vs used-import accounting).

## Checklist

1. Port the two Buffalo hunks into `checkCompositionParity` (D1): wrapper marks `comp-<wrapper>` used; extra-import scan uses all hits.
2. Add `comp-shared`/`comp-shared-image`/`comp-sheet` map entries, `SHARED_VARIANT_COMPOSITION`, `WRAPPER_COMPOSITION`, `BARE_COMPOSITION`, their pages and data to `composition-page-map.test.ts` (D3-D6).
3. Test: variant + wrapper pages pass check 16 (red on main: "extra imported component SharedSplit (comp-shared)" and "…Sheet (comp-sheet)").
4. Test: unused shared-file import still fails (green both ways).
5. Docs: none affected — `post-build-gate.md:149-153`, `fidelity-gate.md:88-93` stay true (D8). One line, no edits.

## Verification

Criterion 1 observation: `runArchitecture` over the fixture project; the real boundary is check 16's `[FAIL]`/`[WARN]` block and exit status in `verify-astro-architecture.js` output. Command: `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (criterion-locked, readiness.yaml proof: 11 pass on main 0977bcd96b). Size: seconds. Rerun: any edit to the two owned files.

| Case | Before | After | Catches | Proof command |
|---|---|---|---|---|
| variant image page (shared file) | `extra imported component SharedSplit (comp-shared)` | no finding | first-hit masking of used variants | file's bun test (red on main) |
| declared wrapper page | `extra imported component Sheet (comp-sheet)` | no finding | wrapper not counted as used | same (red on main) |
| unused shared-file import | extra-import finding | extra-import finding | "any hit → used" collapse | same (green before+after) |
| existing extra-import break (FamilyFaq) | finding | finding | regression of the finding | same file, existing test |

Recorded evidence (kept via `akrogon run-check`):
- Pass-case red on main — `check check16-page-map-red: 1 implementation/check-check16-page-map-red-1795246784472-1455715.log`. New pass test fails with exactly the item-8 false positives: `src/pages/shared-variant.astro: extra imported component SharedSplit (comp-shared) not in composition sections` and `src/pages/wrapped-page.astro: extra imported component Sheet (comp-sheet) not in composition sections`. All 12 other tests pass, including the new negative case.
- Negative-case sensitivity — `check check16-negative-temp-red: 1 implementation/check-check16-negative-temp-red-1795246803780-1457430.log`. Temp edit `hit && false` (suppresses every extra-import finding = the "any hit → used" collapse) makes the negative test fail with `[PASS] Composition map parity verified` where it expected the `UnusedSplit` finding. Temp edit discarded; product file committed unchanged.

Condition checks (decision vs criterion conditions):
- Condition "a page with a declared wrapper must not report extra" → D1 wrapper line; case: wrapper test, red on main (log above).
- Condition "variant-shared file must not report extra" → D1 hits change; case: variant test, red on main (log above).
- Condition "genuinely unused import must still report extra" → D6 negative test; shown red under the suppression temp edit (log above).
- Condition "wrapper with no comp-<name> key marks nothing" → D2; traced: `components['comp-' + w]` is undefined → `usedIds.add` skipped; compound `"a > b"` forms no key. No case asserts it; recorded as open limitation.

Tests committed on the leaf branch ahead of product code: `b6f1a2522b test(dev-build-astro): check16 image-variant and wrapper used-import cases` (Test-Change trailer; case added to an existing file).

## Note for review (design wins)

None — brief and design agree. The design's "base entry and its imageVariant share one `.astro` file" is confirmed on the real Buffalo map (5 shared `layout/*` files).
