# Split

## Question

Q1. How are #357, #358 and #361 handed off: one issue with three parallel leaves, an epic with three issues, or three standalone issues?

### Carries

- B rebuttal B9: the three fixes share no mechanism and must ship and verify independently ([map-rebuttal-B](../slots/map-rebuttal-B.md)).
- A GitHub report has exactly one completion owner, and it closes only when that owner completes (`/home/ivan/.claude/skills/chart-issues/assets/shapes.md` "Leaf files").

## Findings

- #357 lives in `.claude/hooks/posttool/posttool-core.ts` and `handoff-route.ts`. #358 lives in `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`. #361 lives in `.claude/hooks/infrastructure/hook-state-tracking.ts`. No file is shared. (A,B)
- One issue or one epic would hold every source until all three land, so a slow trial-harness fix would keep the production completion fixes (#357, #361) open on GitHub. (B rebuttal B9)
- Three standalone issues let each source close when its own leaf completes. (A)

## Taken

A's pick under autopilot, 2026-10-22: 1a, three standalone issues with one leaf each.

- Reason: the fixes share no file or mechanism, and separate completion owners let each GitHub report close when its own fix lands.
- Rejected: 1b one issue with three parallel leaves, and an epic. Either holds every report open until the slowest leaf completes.
- Consultant dissent: none. B asked for this split (rebuttal B9).
