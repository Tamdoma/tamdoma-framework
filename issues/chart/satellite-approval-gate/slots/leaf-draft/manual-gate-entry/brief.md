# Brief: manual-gate-entry

## What
When a blueprint enters a phase with `skill: manual` and `checkpoint: true`, by any path, one shared function arms `checkpoint_gate` for that phase. `/admin-satellite-approve` then resolves it on a v2 network whose evidence passes and is fresh.

## Why
A passing network cannot be approved: `resolve-gate.ts:187-189` halts `SATELLITE_APPROVAL_GATE_MISSING` because nothing arms the gate for `network-human-gate` (`satellite-network-v2.md:61-64`). `posttool-core.ts:399-411` arms a gate only when a completing skill matches a checkpoint phase, and no skill named `manual` exists. `advance-phase.ts` and `enter-blueprint.ts` never write `checkpoint_gate`. The satellite fixture hides this by calling `setCheckpointGate` directly (`workspaces/seo/satellite-network/test/run-fixture-network.ts:803-806`).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. One exported function arms the gate for an entered phase whose manifest entry has `skill: manual` and `checkpoint: true`: `blueprint`, `phase`, `phaseIndex`, `skill: 'manual'`, `status: 'awaiting_user'`. It is a no-op when an identical gate is already armed. It arms nothing for a non-checkpoint phase.
2. Every path that sets the current phase calls it after the phase change: posttool progression (`posttool/posttool-core.ts`), `workflow/scripts/advance-phase.ts` and `workflow/scripts/enter-blueprint.ts` (including `--at`). The existing completing-skill arming at `posttool-core.ts:399-411` keeps its behaviour for skill checkpoint phases.
3. `admin-satellite-approve` still never calls `setCheckpointGate`. The `user-phase-gate` rule still refuses skill dispatches while the gate is armed.
4. The satellite fixture (`run-fixture-network.ts`) stops calling `setCheckpointGate`. It reaches `network-human-gate` through the production advance path and asserts the armed gate record.
5. A replay test advances a v2 workspace from `network-preapproval-status` into `network-human-gate`, asserts the armed gate, then runs `admin-satellite-approve/scripts/resolve-gate.ts` with passing, fresh `network-deploy-readiness.json` and asserts approval is recorded. Negative cases: stale evidence still halts, a non-checkpoint manual phase arms nothing, re-entering the same phase leaves one gate.
6. The configured `checks` commands from `issues/config.yaml` pass.
