# Existing client sites

## Question
Q1. Is rebuilding client sites already built from the kit in scope, or an operator step after the fix merges?

### Carries
- canonical-derivation answer.

## Findings
- The fix changes the kit template. Built consumer sites keep their emitted layout until rebuilt.
- Peer exchange 2026-09-29: `slots/existing-sites-A.md`, `-B.md`, `-merged.md`, `-rebuttal-B.md`. Agreed (A,B) 1a: leaves ship framework code only. Existing sites keep their generated `src/layouts/*.astro` (`kit/README.md:86-93`, `whole-skill-default.md:1035-1039`). Rebuilds do not automatically regenerate layouts (`environment-check.md:114-123`). Framework update replaces framework-owned files only (`admin-factory-update/scripts/run-factory-update.ts:266-283`). `migrate-to-baseline.js:1080-1089` has no canonical step. On the next workflow build the new gates block stale output until the site's URL tags use the helper.
- B raised rollout timing for live sites: an operator decision outside the leaves.

## Taken
2026-09-29 operator: "1a"
Leaves ship the helper, emitters and gates only. Already-built client sites keep their generated layouts. On each site's next workflow build the new gates block stale output, and the operator (or an authorized consumer repair) moves the site's URL tags onto the helper without replacing the layout, rebuilds, passes gates and deploys. Rollout timing is the operator's call. Foreclosed: an automatic migration step in `migrate-to-baseline.js`.
