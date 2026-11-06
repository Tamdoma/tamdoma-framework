# Intake: attempt-outcome-record

## Scope

#563 (advance-phase refuses a phase close on a hard break that a later attempt passed by recheck, because recheck-completion sets completion_outcome passed but leaves the old GATE_UNRUN failure_evidence)

## Provenance

- GitHub: Tamdoma/tamdoma-framework#563
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#563

# advance-phase refuses network-homepage-design close on a hard break that a later passing attempt should replace: recheck-completion marks the attempt passed but leaves its GATE_UNRUN failure_evidence

Source: Tamdoma/tamdoma-framework#563
URL: https://github.com/Tamdoma/tamdoma-framework/issues/563

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

`advance-phase --from network-homepage-design --manifest …` refuses to close the phase:

```
refused: phase network-homepage-design close refused: triage hard-break 1b50020f7903edf6 (execution-failure) for phase network-homepage-design (disposition: hard-break)
```

All 10 site designs passed and `check-site-design.ts --network` exits 0.

The hard break comes from a first `design-satellite-homepage` dispatch of `network-plan.json` that failed before running: inject-context reported "handoff file missing" for a leading-slash path. The same handoff was re-dispatched right after with the correct path and finished. Its completion hook then reported `GATE_UNRUN` (homepage-directions-valid). `recheck-completion.ts --step network-homepage-design … --opened_at 1793875742015` ran the gate, which passed, and printed `step 'network-homepage-design' completed`.

In `.hook-state.json` that dispatch record now holds `completion_outcome: "passed"`, but `failure_evidence` still carries the old `verification gates unrun: homepage-directions-valid; run bun …` text. A second recheck refuses with `completion already passed`.

## Location

- `.claude/hooks/scripts/recheck-completion.ts`
- `.claude/hooks/infrastructure/residue-triage.ts`: `hardBreakReplaced` and `attemptEvidenceClear`
- `.claude/workflow/scripts/advance-phase.ts`, around the triage loop near line 750

## Reproduction

1. Dispatch a phase skill so that context injection fails. This records an execution hard break on that dispatch key.
2. Re-dispatch the same handoff. Let its completion hook record `GATE_UNRUN`.
3. Run the suggested `recheck-completion.ts`. The gate passes and the step reports completed.
4. Run `advance-phase --from <phase>`. It is refused on the hard break.

Seen once, in network `dr-v-wellness-2026-11`.

## Expected behavior

A recheck that passes clears the attempt's `failure_evidence`, or the replacement test treats `completion_outcome: passed` as clear. The later clean attempt then replaces the earlier hard break, and the phase closes.

## Urgency

The phase cannot close. `execution-failure` hard breaks are never acceptable, so no operator answer clears it.

Workaround: hand-edit hook state, or re-dispatch the plan unit, which rewrites the homepage directions.

## Suspected cause

Agent view. `attemptEvidenceClear` returns true only when `failure_evidence` is undefined, or when every attributed non-hard-break problem is accepted.

`recheck-completion` sets `completion_outcome: passed` but leaves the `GATE_UNRUN` text in `failure_evidence`. So `hardBreakReplaced` finds no clear candidate for the same dispatch key, even though that attempt opened after the break (`opened_at` 1793875742015 against the break's `recorded_at` 1793875739811). It also has no attributed non-hard-break problem to accept, which makes `evidence.length === 0` return false.

Files read:
- `residue-triage.ts`, lines 675-818
- `advance-phase.ts`, lines 385-420 and 745-790
- `recheck-completion.ts`, lines 790-830

These are installed copies in the consumer repo.

Not inspected: where recheck-completion writes `completion_outcome`.

Related reports:
- #444 (closed): an old pooled-slot hard break not replaced by a later clean run. Similar symptom with a different mechanism.
- #486 (closed): a contract-input hard break never replaced.

Searched Tamdoma/tamdoma-framework, all states, with "recheck-completion failure_evidence" and "hard-break replaced advance-phase refused", limit 8.

## Source: operator door pane t3k 2026-11-05

ok, elid, tell me exactly what you need. Consolidate all issues (the new ones as well), and tell me what you need. After you get everything you need from me, then chart it all out on autopilot. Also, there is one Akron issue that just flowed out through this conversation with you. Even on full autopilot mode, if the agent thinks it will need something from me during the charting process, the slot A has to ask me before. his is specific for that part that talks about API keys as something that only I can do.

Operator answers, door pane t3k 2026-11-05: "a1 - approved, a2 - yes | a3 - remove this issue completely, we're not testing that for now | a4 - approved | a5 - o1. use the existing token that's already there. If it doesn't have the permissions, check and tell me | a6 - seed it. It can also discover it after the signposts as well (if manual or automatic), but anything after that, no more."

Session context: full autopilot (signposts: A), consultants B codex fw-slot-b, C pi fw-slot-c, D agy fw-slot-d, from the operator's earlier words in this door session.

## Agent findings

none yet
