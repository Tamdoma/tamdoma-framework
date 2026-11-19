# Recordings and split

## Question

1. Which recordings go stale and who re-records them?
2. How are the leaves split and ordered?

### Carries

Signposts 4a, 6a. Precedent: issues/open/page-briefs-take-the-stem-brief design Interpretation (stage 6 re-record deferred to claims-need-a-record). Waiting: wireframe-brief-control claims-need-a-record (re-records stage 6 and 7 for all three cases under its grant).

## Findings

- Stage 6 Restart boundary (`.claude/hooks/tests/fixtures/ia-spine/README.md` Stage 6): re-record when arch-create-wireframe prose or `plan-units.ts` output changes; a change to `assemble-wireframes.ts` or the gate alone needs none.
- (C rebuttal) #710 changes recorded `route-facts.yaml`, which the stage 6 replay compares by value; C holds #710 needs its own Buffalo stage 6 re-record.
- client-voice-spine local S4, S7 and SAB S2 record Step 5b; recapture `capture-local.ts --case local --from S4`, `--case sab --from S2` needs an operator grant (README Recapture).
- Host limit tonight: the permission classifier denied paid capture launches (writer-follows-spec forks/writer-spec-lock-findings.md).

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

1. #710, #709 and #711 leaves regenerate script output by running the scripts (`plan-units.ts` route facts, assembly briefs) and make stage 6 formally stale by the README's literal trigger (plan-units output, kit/contracts.md and section-patterns.md prose). Effect on the model stage, investigated: pool-stems sees `office` on more pages and the §Local Area literal `<office>`; assembly maps any `locations/<segment>/` to the page's office, so recorded sidecars stay valid inputs; `child-links` is operator-only and no recorded case enables it. The re-record is deferred to claims-need-a-record, whose state gains blocked-by on the three leaves (C dissent kept). The #719 leaf re-records client-voice-spine local from S4 and SAB S2 under its own grant and waits for the operator's approval of that grant.
2. Four standalone issues, one leaf each: `page-sources-follow-the-office` (#710, no blocked-by); `page-briefs-name-their-area` (#709, blocked-by page-sources-follow-the-office: its topic takes the section source that leaf computes); `child-links-from-the-tree` (#711, blocked-by page-plan-carries-identity for `tree_parent`, `name`, `keyword`, and page-sources-follow-the-office for `PageBrief.office`); `area-facts-follow-the-place` (#719, blocked-by page-sources-follow-the-office and page-briefs-name-their-area for `office` and `area` on the brief).

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C): client-voice-spine `local/inputs/wireframes/` and `sab-inputs/wireframes/` hold flat stem lists with no page briefs, route facts or page plan, and `capture-local.ts --from` only resumes an interrupted run (C). The #719 leaf rebuilds those wireframe inputs in the current layout by running the wireframe scripts on synthetic inputs (free), then recaptures both cases from S1 under its grant (paid, waits for the operator). D said M10 holds; this correction rests on the B and C file facts.
- 1 (C): when #710 and #709 regenerate Buffalo stage 6 script output, `wireframes/buffalo/first/` regenerates alongside `run/`, or the stage 6 and 9 first-round checks fail.

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 1 (C): the #719 fixture rebuild covers `local/inputs` and `local/sab-inputs`. Each gets a tree-form `ia.md`, a stamped `page-plan.yaml`, synthetic sidecars and the wireframe script outputs, and `capture-local.ts` passes `page_plan_path` to both cases. Sidecars are hand-written synthetic inputs, never recordings (B).
