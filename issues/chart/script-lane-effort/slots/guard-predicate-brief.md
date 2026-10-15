# Fork round: guard predicate (script-lane-effort)

Role: independent view for the chart-issues door. Read-only. Do not edit any repo file. Write only your return file. Do not read the other slot's return for this fork.

Intake: issues/chart/script-lane-effort/INTAKE.md (#192, #256, the #240 admin-project-status side note).
Destination: shipped skills without an effort pin, which by the inline-effort-block lock run at orchestrator effort, dispatch through the Skill tool without effort-pin-missing.

Question: Does the effort guard use the same `context: fork` rule as contracts-verify, or do user-invocable script skills get pins back?

Carries and locks:
- inline-effort-block fix-mechanism lock: non-fork skills run at orchestrator effort (issues/closed/inline-effort-block/).
- issues/chart/shared-contracts/forks/systemic-structure.md
- Fork file: issues/chart/script-lane-effort/forks/guard-predicate.md (Findings so far). Map: slots/map-merged.md and rebuttals.

Give, at main 28d1f011c, with path:line for each claim:
1. The options you see (at least: guard requires a pin only for `context: fork` skills; pins come back on the 9 skills; guard skips the `SCRIPT_LANE_SKILLS` set), what each changes and what each could break or invite later.
2. Edge cases: slot skills dispatching a worker (handoff), the posttool inline-completion path, the guard's other checks (model availability, caps, env override) for a non-fork skill that still has `model:`, the `effort-pin-missing` fix line text, consumer-modified skills.
3. The done-criteria and the smallest test that proves them (one good and one broken case).
4. Your recommendation and why.

Return file:
- slot B: issues/chart/script-lane-effort/slots/guard-predicate-B.md
- slot C: issues/chart/script-lane-effort/slots/guard-predicate-C.md
