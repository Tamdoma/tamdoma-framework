# Brief: gate-approval-one-rule

## What

`resolveCheckpointGate({ action: 'approve' })` takes a proof, a discriminated parameter required in the type with no default and checked at run time: `{ kind: 'stamp', stampedGate }` checked against the gate's `prompt_stamp`, or `{ kind: 'recorded_intent', recordedAt }` persisted with the outcome. An approve of an `awaiting_user` gate without a valid proof is refused. `approveSatelliteGate` takes the proof as a required parameter: its CLI entry passes the gate's stamp, and `approveSatelliteGateFromIntent` passes the recorded intent after its existing checks. `admin-satellite-reject/scripts/resolve-gate.ts` passes the stamp on its partial-reject approve. The legacy clear of an unstamped approve when the phase state is unavailable is deleted.

The three messages that name a refused path (`checkpoint-gate.ts`, the resolve refusal in `hook-state-checkpoint.ts`, `approve-checkpoint.ts`) come from one helper that prints the runnable command for the open gate alone on one line: for an owned gate `bun .claude/skills/<approval_skill>/scripts/resolve-gate.ts` followed by the blueprint's binding values in declared order, otherwise `approve-checkpoint.ts --phase <x>`. A separate sentence names the caps flags for new domains. `user-phase-gate.ts` and the gate skills are not changed.

## Why

#801: the gate tells the agent to run `admin-satellite-approve`, the user-phase gate refuses every Skill, and the agent runs `resolve-gate.ts` by Bash, which approves domain spend with no operator prompt because that script passes no stamp. The spend gate has the weakest approval rule. One rule in the shared transition closes every caller, and one printed command removes the instruction that names a refused path.

## Done-criteria

1. An approve at the satellite gate with no operator prompt stamp is refused, from the approve script and from the reject script's partial approve; with the stamp it passes. Proof: own tests, the approve-script refusal failing before the change.
2. The recorded-intent approve still approves on a full match and refuses on a mismatch, and its outcome records the intent in place of a stamp. Proof: the existing intent-approve and body-binding tests, plus one assertion on the outcome record.
3. An approve with the phase state unavailable is refused, not cleared. Proof: own test, failing before the change.
4. The command line printed at a refusal, run as printed, resolves a stamped fixture gate with ready domains. Proof: own test.
5. An approve call without a proof does not type-check and is refused at run time. Proof: one `// @ts-expect-error` approve call in an existing test under `.claude/hooks/tests/` (checked by `hooks:typecheck`), and own test of the run-time refusal.
