# Intake: extension-manual-checkpoint

## Scope

Destination framework. #393: the journey-strategy-buildout extension call phase is skill: manual with checkpoint: false, so nothing can close it after the callee walk returns.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#393
- Operator: door session wA:pMT 2026-10-25, messages quoted below

## Source: Tamdoma/tamdoma-framework#393

# Extension call phase journey-strategy-audit-call (manual, system, checkpoint: false) cannot be left after the callee walk returns, so the caller blueprint never reaches journey-strategy-distill

Source: Tamdoma/tamdoma-framework#393
URL: https://github.com/Tamdoma/tamdoma-framework/issues/393

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

The caller walk `website/national-brand-website`, with the `journey-strategy-buildout` extension selected, stays on the extension's call phase `journey-strategy-audit-call` (index 3) after the callee `strategy/journey-strategy-audit` walk has finished and the caller has been restored (`blueprint_call: null`).

At framework `89cec7291` the phase in `.claude/extensions/journey-strategy-buildout/extension.yaml` is:

```yaml
- name: journey-strategy-audit-call
  skill: manual
  checkpoint: false
  actor: system
  invokes_blueprint: strategy/journey-strategy-audit
```

None of the sanctioned paths can move it:
- No checkpoint gate is armed. `armManualCheckpointGate` (`hook-state-checkpoint.ts`) arms only for `skill: manual` + `checkpoint: true`.
- Posttool skips system-actor phases.
- `bun .claude/workflow/scripts/advance-phase.ts --from journey-strategy-audit-call` refuses with "this phase advances from its completion", because the phase has no dispatch record.
- `CHECKPOINT OVERRIDE: SKIP` refuses with "no live checkpoint gate to skip" (`userprompt-controls.ts`).
- `reconcile-phase.ts` reports "already consistent".
- The blueprint declares no `entry_phases`, so `enter-blueprint.ts --at` is not available. It would also reset `selected_extension_ids`.

`blueprint-call.md` step 8 says "The caller's armed checkpoint is answered by the operator's approval after the return". For this extension phase no checkpoint is ever armed.

A contributing effect: `journey-strategy-distill` (index 4) was dispatched while the state was still at index 3. It finished DONE. `recheck-completion.ts --step journey-strategy-distill` then returned "refused: completion already passed". `posttool-core.ts` `checkedProgression` (around lines 380-405) refuses progression when the matched phase is not in the current slot, so the completion was used up without advancing. The phase has to be dispatched again after the call phase exits.

## Location

`.claude/extensions/journey-strategy-buildout/extension.yaml` phase `journey-strategy-audit-call`. Blueprint-call return path (`.claude/workflow/orchestrator/blueprint-call.md` step 8). Seen on Linux.

## Reproduction

1. Select `website/national-brand-website` with extension `journey-strategy-buildout`.
2. Walk to `journey-strategy-audit-call`, open the frame and drive `strategy/journey-strategy-audit` to completion.
3. Restore the caller and clear `blueprint_call`.
4. Try to advance. Every path listed above refuses.

Seen once, on the first walk through this extension.

## Expected behavior

After the return, the operator's approval should advance the caller past the call phase, as it does for `seo-audit-call`.

## Urgency

Every walk that selects `journey-strategy-buildout` stops after the strategy audit, so information-architecture and everything after it cannot run. Local workaround used: change the extension phase to `checkpoint: true`, run `bun .claude/workflow/scripts/reconcile-phase.ts`, which printed "realigned armed manual checkpoint gate for phase journey-strategy-audit-call at index 3", approve, then dispatch `journey-strategy-distill` again. A framework update reverts that edit.

## Suspected cause

Supported hypothesis: this is the same mechanism as #258. A `skill: manual` phase with `checkpoint: false` has no completion event and no gate, so nothing can close it. Commit `f468d9f98` ("fix(manual-phase-close): arm checkpoint gates on the ten manual phases") flipped every blueprint manual phase, including `seo-audit-call`, to `checkpoint: true`. It did not touch the extension manifests, so this extension phase kept `checkpoint: false`. Nothing refused that combination when the manifest was loaded.

Whose view: both.

Files read: `.claude/extensions/journey-strategy-buildout/extension.yaml`, `.claude/workspaces/website/blueprints/national-brand-website.md` (`seo-audit-call` uses `checkpoint: true`), `.claude/workflow/orchestrator/blueprint-call.md`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (arm paths at lines 202-217, 846, 1001), `.claude/hooks/posttool/posttool-core.ts` (`checkedProgression`), commit `f468d9f98` stat.

Not inspected: other extension manifests beyond a grep for `skill: manual` (only this one matches). Not inspected whether a manifest validator is meant to reject manual phases with `checkpoint: false`.

Related reports: Tamdoma/tamdoma-framework#258 is the same mechanism on blueprint phase 0. Its fix covered blueprints only. Searched Tamdoma/tamdoma-framework, all states, for "manual checkpoint gate" (limit 10), "journey-strategy-buildout", "invokes_blueprint checkpoint" and "call phase advance", plus the filing account's reports since 2026-10-22 (limit 30). Nothing else covers this.

## Source: operator 2026-10-25 open

10 new issues came in. We need to consolidate them and chart them out. Use slot b and c consultants (already here in this herdr tab). Show me what these issues are about after you consolidate them, and then I'll decide on the autopilot mode.

## Source: operator 2026-10-25 autopilot switch-on

yes close both, autopilot on G1 G2 G3 with B and C

## Agent findings

See the opening map in mockup-lane-false-stops/slots/ and this chart's forks.
