# Brief: manual-gate-entry

## What
When a blueprint enters a phase with `skill: manual` and `checkpoint: true`, by any path, one shared function arms `checkpoint_gate` for that phase. `/admin-satellite-approve` then resolves it on a v2 network whose evidence passes and is fresh.

## Why
A passing network cannot be approved: `resolve-gate.ts:187-189` halts `SATELLITE_APPROVAL_GATE_MISSING` because nothing arms the gate for `network-human-gate` (`satellite-network-v2.md:61-64`). `posttool-core.ts:399-411` arms a gate only when a completing skill matches a checkpoint phase, and no skill named `manual` exists. `advance-phase.ts` and `enter-blueprint.ts` never write `checkpoint_gate`. The satellite fixture hides this by calling `setCheckpointGate` directly (`workspaces/seo/satellite-network/test/run-fixture-network.ts:786-789`).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. One exported function arms the gate for an entered phase whose manifest entry has `skill: manual` and `checkpoint: true`: `blueprint`, `phase`, `phaseIndex`, `skill: 'manual'`, `status: 'awaiting_user'`. It is a no-op when an identical gate is already armed. It arms nothing for a non-checkpoint phase.
2. Every production phase-entry path uses the shared arming function: posttool progression (`posttool/posttool-core.ts`), explicit advance (`workflow/scripts/advance-phase.ts`), blueprint entry including `--at` (`workflow/scripts/enter-blueprint.ts`), and checkpoint approval advancing into another manual checkpoint (`hook-state-checkpoint.ts:233,247`). Arming happens inside the existing progression transaction. The completing-skill arming at `posttool-core.ts:399-411` keeps its behaviour for skill checkpoint phases. (B)
3. `admin-satellite-approve` still never calls `setCheckpointGate`. The `user-phase-gate` rule still refuses skill dispatches while the gate is armed.
4. The satellite fixture stops calling `setCheckpointGate` in its v2 `TO_GATE` branch (`run-fixture-network.ts:789`). It reaches `network-human-gate` through the production advance path and asserts the armed gate record. The frozen v1 network case at `:499` is not touched. (C)
5. A replay test advances a v2 workspace from `network-preapproval-status` into `network-human-gate`, asserts the armed gate, then runs `admin-satellite-approve/scripts/resolve-gate.ts` with passing, fresh `network-deploy-readiness.json`, a fresh passing `review_results` entry and a ledger domain name per site, as the fixture network already provides, and asserts approval is recorded. (C) Approving the first of two consecutive manual checkpoints arms the second and keeps its pending state. (B) Negative cases: stale evidence still halts, a non-checkpoint manual phase arms nothing, re-entering the same phase leaves one gate.
6. The configured `checks` commands from `issues/config.yaml` pass.
