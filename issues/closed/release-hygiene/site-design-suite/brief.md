# Brief: site-design-suite

## What

The site-design tests in `.claude/skills/_shared/libraries/site-design.test.ts` and `.claude/skills/_shared/scripts/check-site-design.test.ts` pass and run inside `framework:verify` through the existing `test:homepage-design` script (B,C). The stale contact case asserts the current rule, and the obsolete synthetic CLI success case is removed with its cover named. The verify coverage guard also refuses a tracked test file that is new since the base and that no `framework:verify` step runs, unless it is listed with a reason in the existing allowed-orphans set.

## Why

Tamdoma/tamdoma-framework#447: two cases in `site-design.test.ts` have been red on main since 2026-10-26 (contact `action` rejection in 773deea1a; the CLI's page render stage in 8027c954b), unnoticed because no script runs the file. The existing guard only refuses files that leave verify relative to the base, so a test file never wired in is invisible.

## Done-criteria

1. Both site-design test files run green inside `framework:verify`, each reached by one step.
2. A contact form carrying an `action` attribute is rejected as `SITE_PACKAGE_CONTACT_FORM` on the action detail (B F6).
3. A valid package with complete site inputs still passes the save CLI inside `framework:verify` (B F6, C S1).
4. In a leaf worktree, a tracked test file new since the base and run by no `framework:verify` step fails the verify coverage guard naming the file; listing it with a reason in the allowed-orphans set passes; with no base set the guard changes nothing (B F7, C S3).
