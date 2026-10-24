# Brief: fork split, slot B

You are slot B, consultant to the chart door (slot A) for chart `satellite-version-pins` in `/home/ivan/Work/infra/tamdoma/framework`. Blind exchange: your own position. Edit nothing except your return file.

Follow the reading rule in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/slots/upgrade-recovery-brief-B.md` section "Reading rule". Process text for handoff shapes: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections "Handoff tree" and "Leaf files" (read by section).

## Context

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/INTAKE.md`
- Locked fork (operator-equivalent pick under autopilot): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/forks/upgrade-recovery.md` section "Taken". #374 also owns the prepass failure entry (Q3).
- Settled in the shared map, not forked: #360 review-prep hands each site's pinned module table to the reviewer, `rendered-satellite-review.md` stops hard-coding module names, `verify-rendered-review.ts` rejects proposals outside the pinned table. #370 one `FAVICON_MIN_VERSION = "1.7.0"` predicate (frozen bundles 1.7.0+ emit `/favicon.png`) replaces the `=== currentVersion` checks in `favicon-assign.ts` `planFavicons` and `photo-gate.ts`, following the existing `PHOTO_MIN_VERSION`/`versionLt` pattern there.
- Rules: each GitHub report has exactly one completion owner (an issue or an epic), and every leaf under it carries the identity in `sources`. Only an actual dependency orders work, never file overlap. Operator values: simplicity, removing over adding, speed and price.
- Operator corrections: none.

## Question

Q1. How are #360, #365, #370 and #374 handed off: four standalone issues with one leaf each; three issues where one leaf owns both #365 and #374 (same function `ensureNetworkAssignments`, same test file); one epic; or another shape? Name any real `blocked-by` dependency.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/slots/split-B.md` with five parts: pick with reason and cost; each rejected option with reason; evidence (tier, path, function, date); pitfalls and what removes each; any question this fork does not ask. Compact.
