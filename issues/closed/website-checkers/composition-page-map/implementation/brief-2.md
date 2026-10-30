# Brief 2 — U2: verify-composition-coverage.js page-map resolution (composition-page-map, wave 1)

## 1. Goal

Plan D6, D7: `verify-composition-coverage.js` resolves custom page data files and template member data files from `.page-map.json` (route for custom `composition.page`; `unit_id` in `pages[]` for template members), deletes the `src/data/pages` derivation and the `src/data/<type>(s)/` family-folder walk + stale-member rule, and reports `PAGE_MAP_MISSING` when `.page-map.json` is absent while composition maps are given.

Worktree: `/home/ivan/.akrogon/worktrees/framework/composition-page-map-u2` (checked out at the leaf HEAD `bf12372657`; install deps there first).

## 2. Acceptance criteria

1. Reading `<projectPath>/.page-map.json` once near the top: absent/unreadable when `--composition-maps-path` is given → push one `PAGE_MAP_MISSING` violation and skip only the map-dependent lanes (custom data-file resolution, template member file checks); every independent lane (canonical datasets, vocabulary manifest, TS binding, image wiring, orphan-projection, sanctions, report) still runs. The script must import `normalizeRoute` from `./lib/architecture/composition-page-map-resolver.js` — that file is created by another worker in the same wave and may not exist in your worktree: write a local `normalizeRoute` copy in `verify-composition-coverage.js` matching `verify-page-map.js`'s current semantics (lowercase, leading `/`, strip `.html`, trailing `index`, trailing `/`) — a follow-up lands the shared import; do NOT edit the resolver file or composition-checks.
2. Custom compositions: `dataFile = entryForRoute(composition.page).data_file` where `entryForRoute` normalizes each entry's `route` and compares to `normalizeRoute(composition.page)`. No entry → violation `custom/<slug>: no page-map entry for page <page>`. Entry with `data_file` null/unreadable → the data-file violation (name the file or "no data_file"). The `src/data/pages/<slug>.json` derivation and the `homepage`→`home.json` alias are deleted — `page: "/"` resolves through the map.
3. Template compositions: `pages[]` member id → page-map entry (`none → template/<type>: Member "<id>" in composition pages[] has no page-map entry`); each member's `data_file` is its data file (null → same missing-file finding). A `.json` member file runs the full existing contract verification unchanged; a `.ts` member file feeds `conditionalTemplateKeysByFile` (keyed by the member's `data_file` path) and the existing TS-module warnings lane.
4. The `src/data/<type>(s)` family-dir walk, the `memberSlugs`/family-dir membership fallback, and both "not in composition pages[] — stale member data file" pushes are deleted. An entry outside `pages[]` is not a coverage finding (no stale-member rule at all). A `pages[]`-absent template composition validates no member files.
5. Everything else unchanged: content/variant/image-prop/canonical-source/section-field/approved-data findings, orphan-key checks, `runImageSlotRecheck`, sanctions, `.render-coverage-report.json` keys.
6. Coverage-side assertions in `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` pass.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — custom data-file resolution at ~lines 150-180 and ~line 545 (`resolvedDataFile`), template member/family walk at ~lines 880-990 (`familyDir`, `memberSlugs`, `foundJsonFiles`, `foundTsFiles`, `jsonFiles`, `tsFiles`), `conditionalTemplateKeysByFile` writes ~line 1025 and uses ~line 1155.
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js` — `normalizeRoute` lines 10-20 for the copied semantics.
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — read the coverage-side assertions (exit codes and `PAGE_MAP_MISSING`/`lokacija-x`/`gljiva-a` naming).
- `.claude/hooks/tests/reader-consistency.test.ts` — the updated coverage expectations (bound members pass, unbound file is no defect).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- EDIT `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` only.

Page-map entry shape: `{ route: '/gljive/gljiva-a/', unit_id: 'gljiva-c'|null, data_file: 'src/data/members/gljiva-c.json'|null, template: string|null, sources: string[] }` — project-root-relative paths.

## 5. Do-not

- Do not edit `composition-checks.js`, `composition-page-map-resolver.js`, `verify-astro-architecture.js`, `verify-page-map.js`, or the component-map libs — owned by other workers or out of scope.
- Do not keep the `homepage`/`home.json` alias, `src/data/pages` join, `typeLower` family-dir derivation, `memberSlugs` fallback, or any stale-member finding.
- Do not change `validateRequiredSectionFields`, `validateImagePropWiring`, `runImageSlotRecheck`, or the report writer.
- Do not write or edit tests — a red or wrong planned test is a mismatch returned to A.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing that change. Restated: these exclusions bind; the only override is a revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Add the page-map read + `PAGE_MAP_MISSING` gate at the top of `main()` (criterion 1), with the local `normalizeRoute`.
3. Replace the custom data-file resolution with entry lookup (criterion 2) in both places it appears (the early "Verify matching data file" block and the `resolvedDataFile` block in the content-source section).
4. Replace the family-dir walk with member-entry iteration (criterion 3); keep `.json`/`.ts` member handling; wire `conditionalTemplateKeysByFile` off `data_file` paths.
5. Delete the stale-member pushes and `memberSlugs` fallback (criterion 4).
6. Run the targeted commands; iterate until coverage-side assertions pass.
7. `node --check` the script; commit only your file.

Advisory size: 1 file (large), under 40 turns.

## 7. Commands

Targeted: `cd /home/ivan/.akrogon/worktrees/framework/composition-page-map-u2 && bun test ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — coverage-side assertions must be green; architecture-side assertions may stay red (another worker owns them). Also `bun test ./.claude/hooks/tests/reader-consistency.test.ts` — the two coverage expectations (bound members pass; `diverged` accepts a bound non-member) must go green; the architecture-boundary test may stay red (owned by the other worker). Plus the materializer-dependent runners you did not touch are not your concern.

## 8. Done-when, evidence and report

Coverage resolves declared members through `.page-map.json` with its assertions green; commit on detached HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
