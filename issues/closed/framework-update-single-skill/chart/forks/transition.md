# Transition

## Question
Q7 · How does a consumer still running the old five-skill updater get across to the one skill?

### Carries
- Known consumers on the old updater: clinique-la-roya, and the reporter's checkout behind seeds #30/#32.
- Related: forks/commit-boundary.md, forks/entry-points.md.

## Findings
- (B) The old `admin-fetchmerge` runs `git merge --no-commit` (SKILL.md:45), which removes the helper directories from the working tree, then executes `bun .claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (SKILL.md:53-55) before the commit at :58. That file is gone, so the old updater halts with a paused, uncommitted merge on every attempt. A post-merge-only recovery mode would not help: there is no commit yet and protected-root resolution never ran.
- (A) Option: a one-time bootstrap step documented in the leaf and in commands.md: fetch, check out only `.claude/skills/admin-factory-update/` from `tamdomasource/release` into the working tree, then run the new skill, which performs the full update including the checkout of everything else. Option: forwarding files at the old script paths and old skill names for one release.
- (both) A fixture must prove old-layout to new-layout adoption on a disposable consumer; no claim without it.

## Taken
2026-09-18 operator: `7 - this has to be inside of one command,`. Taken as B: the operator types `/admin-factory-update` on an old consumer and nothing else. The release keeps forwards at every path the old chain touches after its `merge --no-commit`: `admin-fetchmerge/scripts/run-root-artifact-merge.ts`, `admin-factory-update/scripts/run-delta-scan.ts`, and the `admin-schema-sync` and `admin-apply-framework-update` SKILL.md entry points, each delegating to the consolidated code, for one release. A fixture runs the old wrapper's exact command sequence against the consolidated release on a disposable consumer, covering the paused pre-commit state. Removal of the forwards is a follow-up after known consumers have updated once. Foreclosed: a documented two-line bootstrap before running.
