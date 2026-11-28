# Worker brief 1 — U1: core transition + gate scripts

## 1. Goal

Implement plan decisions D1–D6 of leaf `gate-approval-one-rule`: every approve of an `awaiting_user` checkpoint gate requires a proof; the legacy unavailable-state clear is deleted; one helper prints the runnable approve command at every refused-path message.

## 2. Numbered acceptance criteria

1. `resolveGateTransition` refuses `invalid-gate` an `approved` outcome on an `awaiting_user` gate without a valid proof. Valid: `{kind:'stamp', stampedGate}` whose `stampedGate.prompt_stamp.key` equals the persisted gate's `prompt_stamp.key` (existing check, re-pointed at `proof`), or `{kind:'recorded_intent', recordedAt}` with a non-empty string. Missing or other shapes refuse. The check sits in the existing guard chain after the `stopped` check, before `expectedBinding`.
2. The `phaseResolution.status === 'unavailable'` arm refuses for every outcome. The private `clearGate()` in `resolveGateTransition` and its `clearPendingCheckpointFromStateContent` write are deleted.
3. `resolveCheckpointGate` requires `proof` when `action === 'approve'` in the TypeScript signature (a `// @ts-expect-error` approve call in `hook-state.test.ts` must become a used suppression under `tsc`); runtime refuses missing proof for JS callers.
4. `approveSatelliteGate` takes a required 4th parameter `proof` forwarded to `resolveCheckpointGate`. The approve CLI entry reads `getCheckpointGate()`, throws `SATELLITE_APPROVAL_UNSTAMPED` when `prompt_stamp` is absent, else passes `{kind:'stamp', stampedGate: gate}`. `approveSatelliteGateFromIntent` passes `{kind:'recorded_intent', recordedAt: intent.recorded_at}`. The reject script's `beforeResolve` approve reads the live gate, halts `SATELLITE_APPROVAL_UNSTAMPED` when unstamped, else passes the stamp.
5. `checkpoint_outcomes` on an `approved` outcome carries `prompt_stamp` only for stamp proofs and `recorded_intent: {recorded_at}` only for intent proofs; `skipped` keeps its existing `prompt_stamp` copy. `CheckpointOutcome` gains `recorded_intent?: {recorded_at: string}`.
6. `formatCheckpointApprovalCommand(gate, bindings)` (exported from `hook-state-checkpoint.ts`, re-exported via `hook-state.ts`) is used by all three refused-path messages: the `approval_skill` resolve refusal, the `approve-checkpoint.ts` owned-gate refuse, and the `checkpoint-gate` rule's instruction line. Output: refusal sentence, newline, the bare command on its own line, and for owned gates a separate sentence naming `--max-network-spend`/`--max-account-spend`.
7. Planned tests pass under section 7's commands.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `resolveGateTransition` (L420-755), `CheckpointApproval` (L400), `approveCheckpoint` (L696), `resolveCheckpointGate` (L716), the `unavailable` arm (~L513), `clearGate` (~L450).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState`/`CheckpointOutcome` (L57-78).
- `.claude/hooks/infrastructure/phase-actor.ts` — `WorkspaceStateSnapshot.blueprintBindings` (L95), `parseBlueprintBindings` (L377), `parseWorkspaceStateSnapshot` (L499), `readEffectivePhaseSnapshot` (L555).
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` — `approvalInstruction` (~L155).
- `.claude/workflow/scripts/approve-checkpoint.ts` — owned-gate refuse (L49) and the `resolveCheckpointGate` call (L54).
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `approveSatelliteGate` (L168), resolver call (L209), `approveSatelliteGateFromIntent` (L253), CLI entry (L326).
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` — `beforeResolve` approve (L44-56).
- `.claude/hooks/tests/checkpoint-approval-skill.test.ts` — how a stamped gate + `approve-checkpoint.ts` flows end-to-end (read-only reference).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**`.claude/hooks/infrastructure/hook-state-core.ts`**: add to `CheckpointOutcome` — `recorded_intent?: { recorded_at: string }`.

**`.claude/hooks/infrastructure/hook-state-checkpoint.ts`**:
- Export `StampedCheckpointGate` (exists privately) and add+export `GateApprovalProof = {kind:'stamp'; stampedGate: StampedCheckpointGate} | {kind:'recorded_intent'; recordedAt: string}`.
- `CheckpointApproval`: replace `stampedGate?: StampedCheckpointGate` with `proof?: GateApprovalProof`.
- `resolveGateTransition`: re-point the existing stamped check at `opts.proof?.kind === 'stamp'` (`opts.proof.stampedGate`); add, after the `stopped` check: when `outcome === 'approved'` and `liveGate.status === 'awaiting_user'`, refuse `invalid-gate` unless the proof is a passed stamp or `{kind:'recorded_intent'}` with a non-empty `recordedAt` string; delete the `unavailable` arm's `clearGate()` fallback so every outcome refuses there; delete `clearGate()`. Outcome record: `prompt_stamp` only for stamp proofs, `recorded_intent: {recorded_at: opts.proof.recordedAt}` only for intent proofs (the `skipped` path keeps copying `prompt_stamp`).
- `approveCheckpoint`: derive the compared gate from `opts.proof?.kind === 'stamp' ? opts.proof.stampedGate : readHookState(true).checkpoint_gate ?? null`.
- `resolveCheckpointGate`: input type becomes `Partial<Omit<CheckpointApproval,'proof'>> & ({action:'approve'; proof: GateApprovalProof} | {action:'skip'} | {action:'stop'})`. Keep the runtime `invalid-gate` fallthrough for unknown actions.
- Add `formatCheckpointApprovalCommand(gate: CheckpointGateState, bindings: Record<string,string>): string`: owned gate → `bun .claude/skills/${gate.approval_skill}/scripts/resolve-gate.ts` + declared binding values in `parseBlueprintBindings(gate.blueprint)` order joined from `bindings[key]` (skip keys with no value; no placeholders in the command); else `bun .claude/workflow/scripts/approve-checkpoint.ts --phase ${gate.phase}`. Owned form appends a second sentence naming the caps flags. Use it in the `approval_skill` refusal message: `Phase "${liveGate.phase}" is resolved only through ${liveGate.approval_skill}.\n${command}` — i.e., sentence, newline, bare command line.

**`.claude/hooks/infrastructure/hook-state.ts`**: re-export `formatCheckpointApprovalCommand`, `GateApprovalProof`, `StampedCheckpointGate`.

**`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`**: replace `approvalInstruction` with the helper output (bindings from the snapshot — switch `resolveCheckpointPhases` to `readEffectivePhaseSnapshot` or read `parseWorkspaceStateSnapshot` of the workspace state.md; keep the invalid-selection block). Keep the existing `Checkpoint required for phase "…".` prefix sentence.

**`.claude/workflow/scripts/approve-checkpoint.ts`**: pass `proof: {kind:'stamp', stampedGate: {...gate, prompt_stamp: gate.prompt_stamp}}`; the owned-gate refuse calls the helper with snapshot bindings (`readEffectivePhaseSnapshot` or `parseWorkspaceStateSnapshot` on `getStateMdPath()`).

**`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`**: signature `approveSatelliteGate(networkId: string, nowIso?: string, caps?: SpendCaps, proof: GateApprovalProof)`; forward `proof` into the `resolveCheckpointGate` call. `approveSatelliteGateFromIntent` calls `approveSatelliteGate(networkId, nowIso, undefined, {kind:'recorded_intent', recordedAt: intent.recorded_at})`. CLI: read `getCheckpointGate()` before calling; if `!gate?.prompt_stamp` throw `SATELLITE_APPROVAL_UNSTAMPED: network_id=<id>`; else pass `{kind:'stamp', stampedGate: gate as StampedCheckpointGate}` (after the stamp check the type is satisfied). The `--from-recorded-intent` CLI arm changes nothing.

**`.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`**: in the legacy-branch `writeHaltReasons` callback, read `getCheckpointGate()`; if `!gate?.prompt_stamp` `haltReject('SATELLITE_APPROVAL_UNSTAMPED', ...)`; else pass `proof: {kind:'stamp', stampedGate: gate as StampedCheckpointGate}`.

Types needed across files: `GateApprovalProof`, `StampedCheckpointGate`, `CheckpointGateState`, `CheckpointOutcome`. Owned paths: exactly the 7 files above. Needs first: nothing. Worker worktree creation commit: `8ede333a3ea3bac05b10715b35888b8015bc1f71`.

## 5. Do-not, reasons and exceptions

- Write or edit no test — planned tests are A's; a planned test red or wrong returns a mismatch with evidence.
- Do not touch `user-phase-gate.ts`, the three gate skills' SKILL.md files, or `userprompt-controls.ts` — locked design exclusions.
- Do not change `resolveCheckpointGate`'s runtime unknown-action fallthrough or add runtime checks that duplicate the types — the signature is the gate; the exception is the missing/other-shape proof refusal, which is a stated runtime requirement.
- Never run `git stash` — worktrees share one stash; set work aside as a WIP commit and `git reset --soft <creation commit>` into the returned commit.
- Return a mismatch instead of changing an interface or scope; the exception is a revised brief from A authorizing it. Restated: scope changes and test edits come back to A, never self-approved.

## 6. Ordered steps

1. `hook-state-core.ts` — outcome field (AC5).
2. `hook-state-checkpoint.ts` — proof type, transition guards, clearGate deletion, outcome record, helper (AC1, AC2, AC5, AC6).
3. `hook-state.ts` re-exports; `checkpoint-gate.ts` rule message (AC6).
4. `approve-checkpoint.ts` (AC3 call site, AC6).
5. `admin-satellite-approve/scripts/resolve-gate.ts` (AC4).
6. `admin-satellite-reject/scripts/resolve-gate.ts` (AC4).
7. Run section 7 commands; expect the five targeted runs green. `bun run hooks:typecheck` will still be red from un-updated test call sites in files another unit owns — do not "fix" it; report its exact remaining errors.

Advisory size: ~7 files, under 40 turns.

## 7. Commands

First: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then, from the worktree root:
- `bun test --isolate -t 'unstamped' ./.claude/hooks/tests/resolve-gate.test.ts`
- `bun test --isolate -t 'runnable approve command' ./.claude/hooks/tests/resolve-gate.test.ts`
- `bun test --isolate -t 'approves on full match' ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`
- `bun test --isolate -t 'phase context is unavailable' ./.claude/hooks/tests/hook-state.test.ts`
- `bun test --isolate -t 'approve without a proof' ./.claude/hooks/tests/hook-state.test.ts`

Other tests in those files are still being updated by other units and may be red — only the -t filtered runs are yours.

## 8. Done-when, evidence and report

All 7 acceptance criteria hold; the five targeted runs are green; one commit on the worktree HEAD carrying all changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
