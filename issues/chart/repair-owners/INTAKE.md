# Intake: repair-owners

## Scope
A failed foundation check routes each finding to a worker that can legally fix that artifact, with repair evidence bound to its gate run.

One fork. Territory code M10 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#164
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#164
# development-foundation-verify: component-coverage findings are unmappable (repairs_with is dev-extract-batch only)

Source: Tamdoma/tamdoma-framework#164
URL: https://github.com/Tamdoma/tamdoma-framework/issues/164

Unverified intake.

## Observation
In blueprint local-business-website, `development-foundation-verify` runs test-verify route `foundation` (`verify/content-extraction-coverage` plus `verify/component-coverage`), but the phase declares `repairs_with: dev-extract-batch`, which can only repair data files. A component-coverage finding (typed nav markers missing on `MobileNav.astro`) became `kind: unmappable`, and `gate-repairs.ts emit` exited 1 with `UNMAPPABLE_FINDING:development-foundation-verify:unmappable:comp-mobile-nav`. No repairs.json was written, so the operator had to fix the component by hand.

Also seen: test-verify writes `findings.json` and `repairs.json` into the shared `logs/testing/test-verify/` folder, so a stale `repairs.json` from an earlier gate (`2026-10-04-content-writing-verify-r5`) sits next to this gate's findings.

## Location
Stopsol, phase development-foundation-verify (33), 2026-10-05. Files: `.claude/workspaces/website/blueprints/local-business-website.md` (phase entry), `test-verify/subroutines/verify/component-coverage.md` repairs mapping, `_shared/scripts/gate-repairs.ts`.

## Reproduction
A component built without `data-nav-panel-type`/`data-nav-panel-label` on a typed nav panel, then run foundation verify. Every time.

## Expected behavior
Component findings map to a component repair (dev-build-astro), and each gate's repair files do not collide with other gates' files.

## Urgency
Low. Workaround: a manual fix and a verify rerun.

## Agent findings
- Unmappable component finding is intended today (component-coverage.md:65) (A).
- Fixed repairs.json basename overwrites earlier receipts (test-verify SKILL.md:214,231-233; gate-repairs.ts:156-158); guards fail closed, evidence is lost (B R03).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
