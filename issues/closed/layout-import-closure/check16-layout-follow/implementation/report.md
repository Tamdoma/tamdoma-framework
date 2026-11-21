# Implementation report: check16-layout-follow

Serial-solo run (plan.md: one unit, one wave). No workers, no sub-briefs.

## Base / head

- Base (AKROGON_BASE): `008cc3963835` — refresh before first unit and after final commit: already on `origin/main` tip, no movement.
- Committed head: `33b6f66284`.
- Branch commits: `dd007ea9d3` (criterion tests, planning pass), `33b6f66284` (implementation).

## Changed files

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — added `renderScopes(projectPath, relFile, components)` building the per-file scope list (page scope + each rendered, resolved, non-map `.astro` import, one hop). Check 16 attributes each section to the first scope whose imports match its resolved `astroComponent`, checks order per scope against that scope's render order, and runs extra-import / import-source-unresolvable findings per scope file. Check 17 resolves the section's component file through the same scope list and reads its scope body instead of the page body for layout-owned sections; unresolvable-import findings report per scope file.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — unchanged; `pageImports`/`matchComponent` signatures kept per plan D6. (Sibling leaf `check16-used-imports` touches the same file; no edits made there.)

## Decisions applied (from plan.md)

D1–D6 as written. Scope = page + each rendered non-map `.astro` import in body order; page scope wins attribution; findings name the scope file; check 17 bodies = owning-scope body + component file, falling back to the page body when no scope resolves the import (unchanged pre-fix behavior for missing imports).

## Commands run

- `akrogon run-check --name baseline-composition-page-map -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` → `check baseline-composition-page-map: 0` (11 pass) at planning, `implementation/check-baseline-composition-page-map-1795246738929-1447626.log`.
- Same command, tests committed, pre-implementation → `check criterion1-layout-scope: 1` (7 new cases red on main as planned) `implementation/check-criterion1-layout-scope-1795246884273-1489685.log`.
- Same command, post-implementation on `33b6f66284` → `check criterion1-layout-scope: 0` (19 pass, 0 fail) `implementation/check-criterion1-layout-scope-1795246988027-1515945.log`.
- `akrogon run-check --name build-routes -- bun test --isolate ./.claude/hooks/tests/build-routes.test.ts` → `check build-routes: 0` (10 pass) `implementation/check-build-routes-1795246990345-1516670.log`. Direct `checkCompositionParity` consumer; confirms no-layout pages unchanged.
- `akrogon run-check --name reader-consistency -- bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts` → `check reader-consistency: 0` (9 pass) `implementation/check-reader-consistency-1795246992948-1517055.log`.
- `akrogon verify` on `33b6f66284` → `verify leaf 33b6f662845080d7921ca862ff451d3ac54b1a9c: green`. Wall time: minutes (full configured suite).

## Criterion proof

- Criterion 1 (#758 expected behavior, all nine sub-cases incl. final-check-D K3 and B LR6): `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, 19/19 pass on `33b6f66284`, kept log above. Each planned case maps to a sub-criterion per plan.md; the layout-dependent pass cases were red on main before the implementation commit (log `…1795246884273…`).

## Grants / paid ops / credentials

None used; none required (`env_names` empty, no `Missing:` lines).

## check.fix 2026-11-21 (F3, Handed to A)

B repaired F1 (commented-out layout tags) and F2 (cross-scope render order); repaired head `80f9c898e8`. F3 handed to A: the layout-owned overflow case proved only the layout-body read, not the section-file read (criterion 1 / D5).

- Added `#758: check 17 reads the section file the layout imports — markup only inside SectionProse.astro` to `composition-page-map.test.ts` (commit `89879e1d12`, `Test-Change` trailer citing criterion 1 / B LR6). Extracted the overflow fixture into `famOverflowProject`/`OVERFLOW_LAYOUT`/`OVERFLOW_FAMILY`; no existing expectation changed.
- Shown red against a deliberate break (`componentContent` read only for `scope === scopes[0]`, discarded): `akrogon run-check --name f3-component-read-red -- bun test --isolate -t "markup only inside SectionProse" …` → exit 1, `check f3-component-read-red: 1` (`implementation/check-f3-component-read-red-1795247760656-2026138.log`).
- Green on `89879e1d12`: `akrogon run-check --name criterion1-layout-scope -- bun test --isolate …` → `check criterion1-layout-scope: 0`, 22 pass / 0 fail (`implementation/check-criterion1-layout-scope-1795247767026-2026715.log`).
- Refresh: already on `origin/main` tip, base unchanged (`008cc3963835`).
- `akrogon verify` on `89879e1d12` → `verify leaf 89879e1d12d983e255310a2b0ca90434a68cbf53: green`. Wall time: minutes.

## Known limitations

- One hop only per locked design: a section imported inside a nested layout-of-layout is not followed (its import lands as `extra imported component` in the inner layout's scope if map-known, and the section stays `missing import` on the member unit). Out of scope by design.
- A page rendering several non-map `.astro` components scopes each independently (plan D2); no criterion or fixture exercises it.

No unverified criteria.
