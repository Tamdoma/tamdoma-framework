# Design: satellite-upgrade-seed-release

## Binding decisions, verbatim

Fork `issues/chart/satellite-version-pins/forks/upgrade-recovery.md` Taken, Q2 (autopilot, A's pick 2026-10-23, not operator words):
"Q2 2a: one shared protection predicate for pair and profile dedupe; a built `source=seed` site that is both a render target and upgrade-listed is releasable; review/fixture records and every untouched site stay protected and win collisions; same-version upgrades qualify; the surviving two-protected-holders halt names the colliding sites and the upgrade route. Reason: upgrade intent already authorizes reassignment, and release/redraw code exists. Rejected 2b (separate reassignment operation): more flags and a second route while upgrade still deadlocks. No dissent."

Fork `issues/chart/satellite-version-pins/forks/split.md` Taken: four standalone issues, `blocked-by: []`. This leaf owns #365 only.

Excluded binding decisions: Q1 (step 1 upgrade branch accepts any file version) and Q3 (prepass failure entry) belong to `satellite-upgrade-recovery`; this leaf does not change step 1 or `render-sites.ts`. #360 and #370 belong to their own leaves.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test, so every criterion is proven by the skill's own `bun:test` tests on hand-built network fixtures in temporary roots. Each bug criterion shows its test red on the base and green after. No machinery is built or extended. Tests read the frozen renderer tables and real source functions; none keeps a hand-copied list of another file's entries. Consequential negative cases are the done-criteria below, not cases added later.

## Leaf architecture

Owned surface: `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` `ensureNetworkAssignments` steps 3 and the profile dimension, where `protectedFlag` is defined twice today; replace both with one predicate over `SitePlan` (`built`, `isTarget`, `upgradeListed`, `file.source`). Update the step-3 doc comment. Tests in `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` and, for the full render, `run-render-sites.test.ts` or `profile-assignment.test.ts` as fits.

State changes and consumers:
- Built seed targets can now be rewritten by step 5 (target-only writes, `source: 'seed'`). Consumers: `render-sites.ts` `renderSites` renders the rewritten assignment; `photo-gate.ts` calls the same prepass with the upgrade and gets the same release. Open for the plan: confirm the photo gate's preview and placement inputs tolerate a changed pair on a built site.
- Keeper rule: a protected holder keeps; among releasable-only holders the lowest site id keeps (existing rule).
- Lesson `learnings/LESSONS.md` 2026-09-29 "an occupancy scan grouped by a field a later step mutates reads the pre-mutation value": step 3 groups by `plannedVersion` after steps 1-2; keep that order.

Exclusions: step 1 version planning, `apply-review-repair.ts`, `render-sites.ts`.
