# Split

## Question

Q1. How are #360, #365, #370 and #374 handed off?

### Carries

- One completion owner per GitHub report (`/home/ivan/.claude/skills/chart-issues/assets/shapes.md` "Leaf files").

## Findings

- #365 and #374 both change `variant-assignment.ts` upgrade planning. #370 changes `favicon-assign.ts` and `photo-gate.ts`. #360 changes review-prep, the review doc and `verify-rendered-review.ts`. (A)
- Fork exchange 2026-10-23: `slots/split-brief-B.md`, `split-B.md`, `split-merged.md`, `split-rebuttal-B.md` (none). Four standalone issues, no real dependency. (A,B)

## Taken

Autopilot, A's pick 2026-10-23 (not operator words): `1a`. Four standalone issues, one leaf each, `blocked-by: []`: `satellite-review-pinned-modules` (#360), `satellite-upgrade-seed-release` (#365), `satellite-pinned-favicons` (#370), `satellite-upgrade-recovery` (#374, including the prepass failure entry). Reason: each report is independently reproducible and checkable, so each closes as soon as its fix lands, and all run side by side. Rejected 1b (#365+#374 one leaf): saves one run but couples independent repairs; shared function is file overlap, not a dependency. Rejected 1c (one epic): no shared deliverable, and every close waits for the last leaf. Debate no, no seats block. No dissent.

