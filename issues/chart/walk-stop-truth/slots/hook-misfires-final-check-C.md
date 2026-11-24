# Final-shape check: walk-stop-truth / hook-misfires (Slot C)

## Q1 (#801)

1. **Q1.2 helper lacks a skill-to-script and argument mapping at HEAD:** `CheckpointGateState` (`hook-state-core.ts:63`) and `satellite-network-v2.md:79` carry only `approval_skill: "admin-satellite-approve"`, with no script path or argument shape anywhere in `.claude/hooks/`. Furthermore, `resolve-gate.ts:339-340` exits `MISSING_INPUT: network_id` without a `<network_id>` argument (and `PURCHASE_CAPS_MISSING` at `:201` when new domains need spend caps), so printing only the script path would fail the done-criterion (*"the printed command resolves a stamped fixture gate"*).
   - **Smallest fix:** Have the single helper derive `bun .claude/skills/${approval_skill}/scripts/resolve-gate.ts <network_id>` from `approval_skill` plus the active `blueprint_bindings.network_id` (or carry the command template on the phase/gate) so the printed command is directly runnable for a ready-domain fixture gate and notes the caps flags when applicable.
2. **Q1.1 `{ kind: 'recorded_intent' }` carries no verifiable proof and shares `approveSatelliteGate`:** `approveSatelliteGateFromIntent` (`resolve-gate.ts:278`) delegates to `approveSatelliteGate(networkId, nowIso)` (`:168`). A bare `{ kind: 'recorded_intent' }` tag lets any caller bypass `prompt_stamp` in `resolveGateTransition` without proving an intent was verified, whereas `{ kind: 'stamp', stampedGate }` is checked against `persistedGate.prompt_stamp.key` (`hook-state-checkpoint.ts:434`).
   - **Smallest fix:** Require `{ kind: 'recorded_intent', recordedAt: string }` (restricted to `liveGate.approval_skill === 'admin-satellite-approve'`, persisted onto `checkpoint_outcomes` in place of `prompt_stamp`), and keep `approveSatelliteGate` strictly on `{ kind: 'stamp', stampedGate }` unless given the internal verified intent from `approveSatelliteGateFromIntent`.
3. **Additional test fixture to update:** Besides `resolve-gate.test.ts` and `test-satellite-network-blueprint.ts`, `manual-gate-entry.test.ts:368,433` also calls `approveSatelliteGate` without a prompt stamp and will need a stamp seeded.

## Q2 (#836)

- **Case-sensitivity and directory-segment boundary (`path-security.ts:67-73`):** All existing sensitive patterns use `/i` and `/secrets?[/\\]/i`. Without lowercasing each segment, `.GIT/config`, `.ENV`, or `Secrets/x` would regress and pass; checking `secret`/`secrets` against `segments.slice(0, -1)` preserves HEAD's behavior (refuses `x/secrets/y` and `x/secrets/`, allows `secret.md`).
  - **Smallest fix:** Normalize segments with `.toLowerCase()` before matching `.git`, `.env`/`.env.*`, and non-final `secret`/`secrets` segments; add one uppercase case (e.g., `website/.ENV`) to `path-security.test.ts`.
