# Proof

## Question

Q3. What proves the fix, and what stays out?

### Carries

- [admission-rule](admission-rule.md), [call-sites](call-sites.md) Taken.
- Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

## Findings

- No live model run is needed: the refusal is a pretool hook decision over the handoff and blueprint. (A)
- Test homes present: `.claude/hooks/tests/validate-phase-sequence.test.ts`, `slot-dispatch.test.ts`, `posttool-progression.test.ts`, `phase-advance-decisions.test.ts`, `handoff-route.test.ts`, `handoff-resolver.test.ts`, `phase-actor.test.ts` (A, C).
- Destination `checks` (`framework:verify:cheap`) does not run hooks tests; `merge_checks` does. So criteria are proven by the leaf's own tests, not by citing a checks command. (A)
- Close needs no code change: `advance-phase.ts` collects phase records by phase, any skill (`:136`), requires `--gate-handoff` for `repairs_with` (`:805`) and the latest-opened record (`:488-496`); a failed repair record blocks close until a same-skill clean retry or acceptance (`:226`). (B,C)
- Duplicate phase names among `repairs_with` phases: none, grep 2026-10-21 (A; closes C RB5).

## Taken

A's pick under autopilot, 2026-10-21: 3a. Proof is the leaf's own tests through the real hook entry points over a temporary workspace state with the real blueprints: a `meta-batch-slot-<n>` dispatch of a `batch-lane.ts repair` handoff for `content-verify` is admitted (red before the change); the primary skill stays admitted; a third skill and an unknown phase are refused, the skill refusal naming both admitted skills; a repair completion leaves phase and checkpoint state unchanged, including on `site-client-review`; a direct repair owner with an explicit route resolves the gate phase and keeps its own route; the documented sequence (repair completes, gate reruns with an empty bound envelope, `advance-phase.ts --from content-verify --gate-handoff <rerun>`) advances, while closing on the original non-empty gate run is refused.

Off route: Repair Lane step 4 per-producer dispatch (B,C); lint for `repairs_with` with `checkpoint` or `parallel-with` (C Q4); clearer close message when the latest record is a repair (C); declaration-vs-sequence phase-set asymmetry (C R5); actor/checkpoint combinations beyond the inspected normal gate and `site-client-review` stay unproven (B rebuttal 4).

Reason: cheapest test at the real boundary that catches each failure; no new machinery.

Standing dissent: none.
