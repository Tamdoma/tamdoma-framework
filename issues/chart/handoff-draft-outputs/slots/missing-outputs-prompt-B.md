Slot B, independent fork round for chart handoff-draft-outputs, fork missing-outputs. Do not edit repository files except the output file. Do not read A's fork Findings or any other slots file in this chart.

Write a full operator round (questions, options, recommendation with evidence file:line, pitfalls, research line) to exactly:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/handoff-draft-outputs/slots/missing-outputs-B.md

## Intake
issues/chart/handoff-draft-outputs/INTAKE.md (report #108 verbatim, Scope section).

## Question
Q1: When no existing handoff, overlay or explicit phase contract supplies outputs, does the resolver report them in missing_fields and return MISSING, with the validator unchanged?

## Carries
- .claude/workflow/orchestrator/handoff-drafting.md:84: "Mark missing unless the path came from existing handoff, overlay, or explicit phase contract."
- Lock: issues/closed/skill-lane-rebuild/chart/forks/handoff-outputs.md (Taken 2026-09-12): keep outputs.deliverable_dir and log_path only; posture from skill output-type.
- .claude/workflow/orchestrator/invoke-contract.md:91: the orchestrator writes outputs at Step 5.
- Chart split (operator 2026-09-30, "1a"): this chart owns #108 only.

## Also settle in your round
- Exactly which output keys count as missing (log_path always; deliverable_dir unless output-type log; batch work.items) and whether the rule source should be shared with validate-handoff-schema.ts rather than copied.
- What orchestrator_next_steps says for a missing output, and whether Blueprint mode has an "explicit phase contract" that already supplies outputs today (cite blueprint phase fields if any).
- Any caller that relies on RESOLVED today and would break on MISSING (grep callers, tests: .claude/hooks/tests/handoff-resolver.test.ts).
- Whether the stale input-resolution.md:203 example (outputs.deliverable_path) belongs in this leaf.
- Done-criteria you would require, and the cheapest test proving each.
