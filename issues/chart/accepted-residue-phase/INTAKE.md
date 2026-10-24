# Intake: accepted-residue-phase

## Scope

Destination: accepted checker residue from a closed phase no longer blocks Skill dispatch in the next phase (#339). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#339
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#339

# Accepted checker residue from a closed phase blocks every Skill dispatch in the next phase, because verification-gate re-checks acceptance freshness against the new phase entry

Source: Tamdoma/tamdoma-framework#339
URL: https://github.com/Tamdoma/tamdoma-framework/issues/339

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

In blueprint ecommerce-website, phase content-writing-prep had one open checker problem (9c89a8c457e20d9d, the #338 candidate-file complaint). The operator recorded "good enough" with `record-residue-acceptance.ts` (output: `recorded: ["9c89a8c457e20d9d"]`). `advance-phase.ts --from content-writing-prep` then succeeded and moved to content-writing.

Every write-batch dispatch through `meta-batch-slot-6..10` in content-writing was then blocked:

```
[tamdoma][BLOCK][verification-gate] Checker complaint checker:deliverable-verification:5397772e6ce0806b is unresolved for phase content-writing-prep. Re-run its skill to resolve it. problems=9c89a8c457e20d9d
```

## Location

`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (PreToolUse Skill rule), `.claude/hooks/infrastructure/residue-triage.ts` `residueDisposition` / `readResidueFreshness`, `.claude/workflow/scripts/advance-phase.ts`.

## Reproduction

1. Have a phase close refused by an acceptable checker problem.
2. Record the operator's "good enough" acceptance with `record-residue-acceptance.ts`.
3. Run `advance-phase.ts --from <phase>`. It succeeds.
4. Dispatch any Skill in the next phase. It is blocked by verification-gate naming the accepted problem.

Seen once on 2026-10-20. By the code path below, it should happen every time.

## Expected behavior

An acceptance that let the phase close should keep that phase's checker problem out of later phases' dispatch gates.

## Urgency

The blueprint stalls right after a sanctioned close. The hook's suggested fix, "Re-run its skill", means re-running the previous phase's skill after the phase already advanced. In this case that is a write-content prep rewrite, which reproduces the #338 complaint. Known workaround: none found.

## Suspected cause

Agent view. `readResidueFreshness()` returns the current phase's `phase_entered_at`. `residueDisposition` returns `void` when `fresh.phaseEnteredAt !== acceptance.entered_at`. `advance-phase.ts` evaluates the closing phase with that phase's own entry time (`fresh = { phaseEnteredAt: entry.enteredAt }`), so the acceptance is current there. After the advance, `verification-gate-failure.ts` (lines ~82-91) runs over all unretired checker `triage_problems` of any phase, using the new phase's entry time. The acceptance becomes `void` and the problem blocks. Retirement (`retired_at`) only happens in `recordGateRun` (hook-state-tracking.ts ~1481) on a same-gate re-run. Neither advance-phase nor acceptance retires an accepted problem, and the gate's `isGateRerun` exemption covers only the original skill and phase.

Files read: verification-gate-failure.ts, residue-triage.ts (readResidueFreshness, residueDisposition), hook-state-tracking.ts recordGateRun, advance-phase.ts closing-problem loop.
Not inspected: whether another path is meant to retire accepted problems on advance.
Related reports: #338 (the complaint that was accepted here), #240 (closed, accepted residue blocking after resume, a different trigger).

## Agent findings

Cause confirmed in live code by A, B and C (see forks/fix-location.md Findings). The block came from the orphan-problem loop of verification-gate-failure.ts, since acceptance deletes the pending finding. #240's delivery did not cover the phase transition.
