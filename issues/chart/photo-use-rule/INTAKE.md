# Intake: photo-use-rule

## Scope

Fourth and last chart of the 2026-12-03 door session (Full autopilot), split from the shared opening map in issues/chart/walk-exits/slots/map-merged.md (A's resolution in walk-exits/CHART.md `## Map`, four-chart split per C's rebuttal R5). Destination repo: framework. Report #1009.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1009
- Operator: 2026-12-03 chart-issues door message (switch-on)

## Source: operator 2026-12-03 chart-issues door message


I just pulled a new set of issues. Consolidate all of them and turn them into charts. use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective. Full autopilot mode.

## Source: Tamdoma/tamdoma-framework#1009

# Satellite photo rule passes possible objects shown in an impossible use: capped needle at the lip, paper overhanging a clipboard, upside-down clipboard passed photo gate and rendered review

Source: Tamdoma/tamdoma-framework#1009
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1009

Origin repo: MDConsultingNY/maintenance-bar

Unverified intake.

Network `maintenancebar-seattle-wa-2026-12` (satellite-network-v2, renderer 1.19.0, release f9f72311).

## Observation
Three generated photos passed the photo gate, rendered review and review-verify. The operator rejected them at the human gate:
- site-6 seattle-lip-filler-injectors-side-by-side: a syringe at the patient's upper lip with its needle cap on.
- site-3 seattle-med-spas-for-a-first-visit: the intake sheet extends past the clipboard edge.
- The site-3 replacement: the clipboard is upside down, with the clip on the edge nearest the writer's body.
Each object can exist, but not in the use shown.

## Location
`.claude/skills/_shared/libraries/satellite-review-records.ts:40` (`PHOTO_RELEVANCE_RULE_TEXT`), `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`.

## Reproduction
1. Place a generated photo that shows a real object in an impossible use, such as a capped needle touching skin.
2. Run the photo gate and rendered review. Both pass.
Seen 3 times in one network.

## Expected behavior
Not provided.

## Urgency
The operator must view every photo before approval, and each miss costs a photo gate, build, review and gate rerun (about 30 minutes each, 2 rounds here). Workaround: the operator names each defect in the replacement handoff.

## Suspected cause
The rule fails "an object that could not exist" and asks for crops of hands, feet and faces only. A real object in the wrong state, use or orientation is not named, so judges pass it.

Related reports: #869

## Agent findings

- Shared map (walk-exits/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md). Loop L1 (C): #1009 reaches pages through photo-generate.ts:64-65. Loop L2 (A,B): a one-case fix pinned by a test lets the neighbouring case return; cut by stating the rule over the whole set and treating a test pinning the defect as a false expectation.
- #1009 (A,B,C): one rule text change, version 1.2.0 to 1.3.0, with its two byte-equal doc copies changed in the same diff and guarded by check-photo-relevance-rule.ts. A version bump re-judges photos once on the next run, accepted under signpost 5a (B,C).
- Map D6 open: (A) the rule only; (B) the rule plus a crop of each tool where it meets a body or surface; (C) the rule plus a prompt nudge in photo-generate.ts away from hand-and-tool close-ups. B rejects C's nudge as a growing deny-list. Carried: the crop phrase is decided by proof, not preference (B R7: a judge run under the rule-only text must fail the three rejected photos, or the chart cannot claim the outcome).
- Needs watchpoint (signposts `## Needs`): the three rejected images from MDConsultingNY/maintenance-bar are needed only if the chart chooses a live vision check over a recorded or synthetic case; that would be a late find.
