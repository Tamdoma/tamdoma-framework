# Intake: rewrite-candidate

## Scope

Destination: a `write-content` prep run in rewrite mode (`inputs.rewrite_unit_ids`) that completes its work passes deliverable verification, instead of ending `VERIFICATION_FAILED` on a `_batch-assignments.candidate.yaml` that rewrite mode never writes (#338). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#338
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#338

# write-content prep rewrite (rewrite_unit_ids) ends VERIFICATION_FAILED because _batch-assignments.candidate.yaml is required but rewrite mode never writes it

Source: Tamdoma/tamdoma-framework#338
URL: https://github.com/Tamdoma/tamdoma-framework/issues/338

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

A write-content prep run in rewrite mode (handoff `inputs.rewrite_unit_ids`, 85 units) completed its work (all 121 specs `status: pending`, manifest `rewrite` mark set), but the hook reported:

`Skill write-content blocked: VERIFICATION_FAILED — file: /.spec/workspaces/website/context/writing/korvat/unit-specs//_batch-assignments.candidate.yaml, field: obligation`

The candidate file does not exist. `_batch-assignments.yaml` from the earlier full prep is present.

## Location

Blueprint ecommerce-website, phase content-writing-prep, skill write-content, route prep, rewrite mode. Hook: `.claude/hooks/infrastructure/deliverable-verification.ts`.

## Reproduction

1. Run a full write-content prep so `_batch-assignments.yaml` is published.
2. Add `inputs.rewrite_unit_ids` and `inputs.batch_assignments_path` to the prep handoff and re-run write-content prep.
3. The rewrite succeeds, then verification fails on the missing candidate. Seen once on 2026-10-20; a second rewrite (4 legal units) is running with the same setup.

## Expected behavior

A rewrite run that follows the documented rewrite contract verifies as done without a staged batch candidate.

## Urgency

Every documented prep rewrite reports a failed skill status even when the specs are correct. Workaround: Not provided (the operator can only judge the run by reading the log and specs).

## Suspected cause

Agent view. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:45` declares `[spec_output_path]/_batch-assignments.candidate.yaml` in `outputs_written` unconditionally. The same file says rewrite mode skips Step 8, the batch candidate (line 110), and lists the candidate as "not in rewrite mode" (line 808). `collectRouteObligations` in `.claude/hooks/infrastructure/deliverable-verification.ts` (lines 95-135) turns every `outputs_written` entry of the route's subroutines into an obligation with no condition on `rewrite_unit_ids`, so the skipped file is required.

Files read: extract-unit-specs.md (frontmatter and Rewrite Mode), deliverable-verification.ts lines 95-135 and 364-380, write-content SKILL.md input list. Not inspected: whether `outputs_written` supports conditional entries elsewhere, and whether the failed status blocks `advance-phase.ts --from content-writing-prep`.

Related reports: Tamdoma/tamdoma-framework#333 (same prep phase, different defect: business-write gate). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-10-18 (limit 20), "rewrite_unit_ids" (limit 10), "outputs_written obligation" (limit 10).
