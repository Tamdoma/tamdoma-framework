# Implementation report: check16-used-imports

Run: serial-solo (plan holds one unit). No workers, no sub-briefs.

## Changed files

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (+8/−3) — commit `22a1dbfaa4`. Verbatim port of Buffalo `61909e327` item-8 hunks into `checkCompositionParity`:
  - Section loop: `wrapper: "sheet"` marks `comp-sheet` used.
  - Extra-import scan: `.find` → `.filter` to `hits`; an import is extra only when every matching map entry is unused.
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (+155) — commit `b6f1a2522b` (test-first, `Test-Change` trailer). Three new cases on the existing `materialize()` fixture: shared-file image variant pass, declared wrapper pass, unused shared-file import still flagged.

## Commands run

- `bun install` (setup; worktree had no node_modules — needed before bun test resolves `js-yaml`).
- `akrogon run-check --name check16-page-map-red -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` on the test commit before product code — `check check16-page-map-red: 1`, log `implementation/check-check16-page-map-red-1795246784472-1455715.log`: new pass case red with `extra imported component SharedSplit (comp-shared)` and `extra imported component Sheet (comp-sheet)`; 12 other tests green.
- `akrogon run-check --name check16-negative-temp-red -- bun test --isolate -t "only unused map entries" ...` under temp suppression edit — `check check16-negative-temp-red: 1`, log `implementation/check-check16-negative-temp-red-1795246803780-1457430.log`: finding suppressed → test red, proving the negative case bites. Temp edit discarded.
- `akrogon run-check --name check16-page-map -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` on head `22a1dbfaa4` — `check check16-page-map: 0`, log `implementation/check-check16-page-map-1795246845936-1473704.log`: 13 pass, 0 fail.
- `diff` of the leaf's `composition-checks.js` against Buffalo HEAD — identical (port landed with no adaptation; main carried no other drift).
- `akrogon verify` on committed head — `verify leaf 22a1dbfaa451d28a41b471bbda9e96daeda86540: green` (`cheap` check: flock+bun install, `akrogon guard own-modules`, `framework:verify:cheap`).

## Done-criteria

1. Variant page and declared-wrapper page pass check 16; unused shared-file import still fails — green on head `22a1dbfaa4` via the criterion-locked command `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (pass cases recorded failing on main at planning, log above).

## Base and head

- Base (`AKROGON_BASE` / `origin/main`): `008cc396383522df9389de72bd87e676183e1326`. Fetch+rebase at implement start and after the product commit: no move, branch up to date both times.
- Committed head: `22a1dbfaa451d28a41b471bbda9e96daeda86540` (two commits on base: test `b6f1a2522b`, fix `22a1dbfaa4`).

## Known limitations

- Compound wrapper values (`"sheet > area-grid"`) mark nothing; `comp-<wrapper>` is matched by exact key only. Locked mechanism, preserved from Buffalo. If a page relies solely on a compound wrapper, its sheet import would still report extra.
- `WRAPPER_NAMES` exemption unchanged; a wrapper-named import (Header/Footer/etc.) still bypasses the extra-import check entirely.

## Unverified criteria

None — the single criterion is green on head.
