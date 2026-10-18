# Chart: framework-update-clean

## Destination
framework:update removes framework files that a published release shipped and a later release dropped, on first adoption and on repos that already carry the installed-release marker, and the release stops shipping the framework's own release workflow.

Route: lifecycle (debate no)

## Forks taken
- [Retired files](forks/retired-files.md): one idempotent rule on every update removes a tracked path that a published release shipped with the exact same path, mode and content and the incoming release dropped. Unmatched paths are kept and reported, and files dropped before the release genesis are out of reach (A's autopilot pick).
- [Release workflow](forks/release-workflow.md): the release drops exactly `release-branch.yml`, built by one release-tree builder the workflow and both test builders share (A's autopilot pick).
- [Lens pull-asset](forks/lens-pull-asset.md): #249 is not a framework defect. The close is offered to the operator. B dissents (A's autopilot pick).

## Open forks
None.

## Fog
None.

## Off route
- #249: not a framework defect, see [lens pull-asset](forks/lens-pull-asset.md). Its GitHub close is offered to the operator at pass end.

## Pending steps
None.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle (debate no), A's pick at A's handoff review: two small leaves with unit-level fixture proof, no model-sensitive work, so no seat block
- recorded only: #296 (open seed) is outside the handed list. It sits under Off route in analytics-apply-declined, filed separately by operator choice "1b".
- split: #283 and the stray-rule-files fork moved to [stray-rule-loading](../stray-rule-loading/CHART.md) on 2026-10-17, because its four rule files predate the release genesis (B rebuttal R1, A checked) and the fix that removes the block changes what blocks, which the operator decides (agent-latitude check-retirement 2a).
- friction: the first autopilot reply said 28 new issues. The handed index holds 29, because #275 (filed by the shared-contracts handoff and owned by no leaf) is in the range.
- handed off: [retired-file-removal](../../open/framework-update-clean/retired-file-removal/brief.md) and [release-workflow-strip](../../open/framework-update-clean/release-workflow-strip/brief.md) under issue framework-update-clean, both sourced #250 and #255, after [B's leaf review](slots/leaf-review-B.md) F1-F3 were applied (F1 settled by a dated clarification in [retired-files](forks/retired-files.md))
- recorded only: #249 close offered to the operator at pass end, B holds dissent R7
- friction: new-rules-pilot landed on main (e5c0d452d) and release fe615c77c during this chart, so pending-halt.ts is now dropped. A markerless consumer adopting that release keeps its copy and every Skill call blocks, until retired-file-removal lands or the operator decides stray-rule-loading
- usage: unmeasured, chart-usage.ts refused seats.yaml (seats.2.session is null for the old agy C entry)
Handed off 2026-10-17
