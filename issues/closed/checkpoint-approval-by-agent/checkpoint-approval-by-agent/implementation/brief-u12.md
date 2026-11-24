# Sub-brief U12: checkpoint probe seeds the bound network state (F12)

## 1. Goal

Repair review finding F12 (a red-merge fixture correction for C5): `bun run test:satellite-network-blueprint` fails because `validateEntryPhases()` leaves `state.md` bound to `fixture-entry-net`, then `validateCheckpointBehavior()` arms a gate (`blueprint: 'satellite-network'`, `phase: 'network-human-gate'`, `phaseIndex: 15`, `skill: 'manual'`) and calls the approve/reject satellite paths for `coordination-registry-2026-q2`. The F9 binding check (now shipped) refuses: `Checkpoint gate for "network-human-gate" is bound to network_id "fixture-entry-net"; requested "coordination-registry-2026-q2"`. Seed the actual effective blueprint, phase index and network binding for the coordination probes, and keep the mismatch refusal meaningful.

## 2. Numbered acceptance criteria

1. `bun run test:satellite-network-blueprint` exits 0: the approve-refusal probe and the reject-for-`coordination-registry-2026-q2` probe both run against a gate and `state.md` consistent with that network (real `satellite-network-v2` blueprint name, correct `phaseIndex` from the blueprint's phases, `blueprint_bindings.network_id` = `coordination-registry-2026-q2`).
2. F9's mismatch refusal stays green: the reject-branch suite's two-network refusal case still passes (refusal fires when the bound network differs from the requested one).
3. `scratch-writer-isolation.test.ts` passes (it wraps the same script and failed on the same child).

## 3. Read-first list

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — `writeEntryWorkspaceState` (~352, note it writes `blueprint: satellite-network-v2` + bindings), `validateEntryPhases` (~366) leaving fixture-entry-net state behind, `validateCheckpointBehavior` (~485) arming the mismatched gate; v2 blueprint `phaseNames.indexOf('network-human-gate')` already computed there
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` ~146–150 — where the binding check reads the gate (`SATELLITE_RESOLVE_REFUSED` naming the bound vs requested id)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` ~518–529 — the binding comparison inside `resolveGateTransition`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` only.
- In `validateCheckpointBehavior()`: write a fresh workspace `state.md` for the probe — `mode: blueprint`, `blueprint: satellite-network-v2`, `phase: network-human-gate`, `current_phase_index` = the real index from the v2 blueprint frontmatter (already parsed for `validateEntryPhases`; extract or recompute), `blueprint_bindings: {"network_id":"coordination-registry-2026-q2"}`, `selected_extension_ids: []` — and arm the gate with matching `blueprint`/`phaseIndex` (gate fields must agree with state, since the resolver compares). Check `setCheckpointGate`'s signature for the fields it accepts.
- Whether state.md must be reseeded before BOTH the approve probe and the reject call: the approve probe must refuse `SATELLITE_APPROVAL_REFUSED` (a different refusal — caps/order, not binding) and the gate must stay pending for the reject step to consume. Read `approveSatelliteGate` to know why it refuses today.
- Worktree created at commit `e57c0c0182`.

## 5. Do-not, reasons and exceptions

- Fixture correction only: the script is test machinery, but do not weaken what it asserts (`approveRefused`, `gateStillPending`, site halt assertions all stay).
- Do not touch product code or the satellite test fixture package; a product defect is a mismatch return.
- Never `git stash`; WIP commit then `git reset --soft e57c0c0182`, one returned commit.
- `test-satellite-network-blueprint.ts` is not matched by `src/test-files.ts` (it's a script, not a test file) — no `Test-Change:` trailer needed unless your diff touches a test-matched file; if it does, add the trailer.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the script and `setCheckpointGate`/`getCheckpointGate`; reseed state.md + gate consistently for the coordination network. (AC1)
2. Run §7 first command; iterate until exit 0. (AC1)
3. Run the reject-branch suite to confirm F9's refusal still fires. (AC2)
4. Run scratch-writer-isolation. (AC3)

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent --name u12-blueprint-probe -- bun run test:satellite-network-blueprint`
- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent --name u12-reject-branch -- bun test ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`
- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent --name u12-scratch -- bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts`

## 8. Done-when, evidence and report

All three §7 commands green; one commit on `e57c0c0182`; report below.

Changed files and reasons: .claude/workflow/scripts/test-satellite-network-blueprint.ts — generalized writeEntryWorkspaceState into writeWorkspaceState(networkId, ...) and added armNetworkHumanGate(networkId) which seeds state.md (satellite-network-v2, network-human-gate at the real v2 index 14, bound to the probe's network) and arms a matching gate; used by validateCheckpointBehavior (coordination-registry-2026-q2) and the two fixture rejection probes (blueprint-integration-2026-q2), since the resolver's binding and gate-match checks refuse otherwise.
Tests run: all three §7 akrogon run-check commands — u12-blueprint-probe exit 0 (17/17 PASS incl. coordination-registry-probes, per-site-rejection, multi-site-simultaneous-halt), u12-reject-branch exit 0 (18 pass/0 fail, two-network refusal case green), u12-scratch exit 0 (8 pass/0 fail)
Known limitations: none known
Unverified criteria: none
