# Intake: review-gate-log

## Scope

Destination: a passing rendered-review-verify run leaves a gate record advance-phase accepts, so network-review-verify closes (#341). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#341
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

## Source: Tamdoma/tamdoma-framework#341

# Rendered-review gate runs end LOG_FACTS_UNRESOLVED (skill is "") even when verify-rendered-review.ts exits 0, so advance-phase refuses to close network-review-verify

Source: Tamdoma/tamdoma-framework#341
URL: https://github.com/Tamdoma/tamdoma-framework/issues/341

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Network `sbb-scarsdale-ny-2026-q4`, blueprint satellite-network-v2, phase `network-review-verify`, Linux. Every dispatch of `test-audit-satellite-network` with route `rendered-review-verify` ended with this posttool hook result:

```
blocked: LOG_FACTS_UNRESOLVED — field: skill — log-facts unresolved: skill is "" but the dispatched skill is "test-audit-satellite-network"; set skill to the dispatched skill name
```

This happened even when `verify-rendered-review.ts` exited 0: run r2 printed `repairs=5 review_results=5 p2_coverage=120`, and run r3 printed `repairs=0 review_results=5 p2_coverage=120`. Each run's `outputs.log_path` held only one line:

```
{"status":"completed","gate":"network-review-verify","gate_handoff_id":"2026-10-20-review-verify-sbb-scarsdale-ny-2026-q4-r3","repairs":0}
```

After r3, `bun .claude/workflow/scripts/advance-phase.ts --from network-review-verify --gate-handoff <r3 handoff>` refused:

```
gate record .spec/workspaces/seo/orchestrator/handoffs/2026-10-20-review-verify-sbb-scarsdale-ny-2026-q4.json carries failure_evidence and is neither superseded nor accepted
```

`recheck-completion.ts --step network-review-verify` on that record returned `unresolved: worker transcript does not end on its own successful handback`.

## Location

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, end of the run after `runPerNetwork(statusHandoff)`, where it writes `gateHandoff.outputs.log_path`.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, step 6 and the `gate_handoff_path` input description.
- `.claude/workflow/scripts/advance-phase.ts`, `recordSuperseded` (~line 226) and the gate acceptance check (~line 515).
- `.claude/skills/_shared/scripts/batch-lane.ts` `repair` (~line 440), which reads the same gate log through `parseLogFacts`.

## Reproduction

1. Reach `network-review-verify` with current site reviews.
2. Dispatch `test-audit-satellite-network` with a gate handoff for route `rendered-review-verify`. The worker runs only the script, as the subroutine says.
3. The hook records LOG_FACTS_UNRESOLVED. Repeat the gate after repairs, and every run is recorded the same way.
4. Run `advance-phase.ts --from network-review-verify --gate-handoff <latest>`. It refuses.

Seen on 3 of 3 gate runs that reached the script's success path.

## Expected behavior

A gate run whose script exits 0 completes cleanly, so an accepted run (`repairs: []`) closes the phase through `advance-phase.ts --gate-handoff`.

## Urgency

The rendered-review gate cannot close through the documented lane. Workaround used: a new gate handoff (r4) whose objective told the worker to rewrite the log after the script ran, adding frontmatter `skill: test-audit-satellite-network`, `result: DONE`, `coverage: complete` and keeping the JSON stamp line verbatim. That run passed the hook, and `advance-phase.ts` then moved `network-review-verify` to `network-human-gate`.

## Suspected cause

`verify-rendered-review.ts` overwrites `outputs.log_path` with a frontmatter-less JSON stamp. The subroutine tells the worker that the script writes that log, so the worker writes no contract log. The completion hook's log-facts check needs a `skill` field and records `failure_evidence` on every such run. A contributing condition is that `recordSuperseded` only clears a failed record when a later run of the same skill and phase completed clean. Every later gate run carries the same stamp, so no run can supersede the earlier ones. `batch-lane.ts repair` accepted the stamp, because its HALT/failed regexes and `parseLogFacts` outcome check do not need `skill`, so the repair lane worked while the phase close did not.
Whose view: both (reporter observation, agent read of the code).
Files read: verify-rendered-review.ts (lines 455-515), rendered-review-verify.md, advance-phase.ts (lines 215-245, 490-545), batch-lane.ts (lines 430-450). These are the consumer's installed framework copies, not the destination source.
Not inspected: the hook source that emits LOG_FACTS_UNRESOLVED, and whether other gate scripts write their gate log the same way.
Related reports: Tamdoma/tamdoma-framework#314 (LOG_FACTS_UNRESOLVED on resumed slot workers, compared against the slot name). Same symptom code, different mechanism. Tamdoma/tamdoma-framework#317 (repairs_with repair batch blocked by phase-sequence) is another close blocker at this gate. Searched Tamdoma/tamdoma-framework, all states: "verify-rendered-review log", "gate log stamp", "LOG_FACTS_UNRESOLVED gate", "rendered-review-verify log" (limit 10 each), and the filing account's reports since 2026-10-18 (limit 40). None covers this.

## Agent findings

- Door triage 2026-10-21: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` writes a one-line JSON stamp to `gateHandoff.outputs.log_path` after runPerNetwork (about lines 485-496, last touched 6616d3f3c 2026-10-14); `advance-phase.ts` `recordSuperseded` gate path still requires a later same-skill clean run opened after the failed record closed. Unverified by A; to be checked in the opening map.
