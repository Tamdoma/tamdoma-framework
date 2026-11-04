# Brief: gate-approval-skill

## What

Blueprint phases accept an optional `approval_skill` field. `satellite-network-v2` phase `network-human-gate` sets `approval_skill: admin-satellite-approve`. Arming a checkpoint gate copies the field onto the gate record. `handleCheckpoint` (approve) and the skip path in `.claude/hooks/userprompt/userprompt-controls.ts` check it before they resolve the gate: on a gate with `approval_skill`, a generic approve or skip leaves the gate armed and the phase unchanged, and the reply names the skill to run. `admin-satellite-approve` still resolves the gate.

## Why

#515: a bare `Approve` at network-human-gate matched `checkpointDecision` (`userprompt-controls.ts:91`), consumed the gate and advanced to per-site-domain-purchase without `/admin-satellite-approve`. No approval or purchase caps were recorded, and the skill could no longer run because it needs the live gate (`resolve-gate.ts:190-192`). Purchase still refuses without approval and caps, so the harm is a stranded walk whose only exit is re-running review-prep through the gate.

## Done-criteria

1. With `network-human-gate` armed, the prompts `Approve`, `A` and `approved.` each leave the gate armed and the phase unchanged, and the reply names `admin-satellite-approve`. Before the change, each advanced to `per-site-domain-purchase`.
2. A skip at that gate is refused the same way, including `CHECKPOINT OVERRIDE: SKIP` on an unrun `network-human-gate` with no persisted gate. (A,B,C)
3. `admin-satellite-approve`'s `resolve-gate.ts` still resolves the same armed gate, records approval and caps, and advances.
4. A checkpoint phase without `approval_skill` still approves on a bare `Approve`, as before.
5. A blueprint whose phase sets `approval_skill` to a non-string value is refused by blueprint validation.
