# Owner and fix side of the live-replay P2 blocker

## Question
Who owns rendered review failing P2 on all four live-replay sites, and is the fix in the renderer, the assignment or the reviewer?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #7: candidates satellite-build, plan-script, satellite-review.
- satellite-build design Q43: released renderers are frozen and fixes ship as a new version.

## Findings
- Header variants share markup. brand-center's only rule is `text-align: center`, and the reviewer measured its brand at x=168 like the others.
- hero-split adds a border radius and surface colour to hero-lede. The reviewer measured identical H1 and lede positions.
- Variant assignment is seeded in the renderer (`variant-assignment.ts:135`), not in plan-script, with no network-level spread.
- The reviewer's findings match the captures, so P2 is calibrated correctly for what was rendered.

## Taken
Operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: satellite-render owns the fix in one new leaf. Variants get distinct geometry, assignment spreads combinations across the network, and it ships as a new frozen renderer version. Foreclosed: loosening P2, a live-replay repair round, plan-script changes, editing released renderers.
