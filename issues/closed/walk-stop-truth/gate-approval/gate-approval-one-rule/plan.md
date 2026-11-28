# Plan: gate-approval-one-rule

One approval rule in `resolveGateTransition`: every approve of an `awaiting_user` gate carries a proof — `{kind:'stamp', stampedGate}` checked against the gate's `prompt_stamp`, or `{kind:'recorded_intent', recordedAt}` persisted on the outcome — the legacy unavailable-state clear is deleted, and the three refused-path messages share one helper printing the runnable command for the open gate.

## Decisions

- **D1 — proof parameter on the transition.** `CheckpointApproval.stampedGate` becomes `proof?: GateApprovalProof` (`{kind:'stamp'; stampedGate: StampedCheckpointGate} | {kind:'recorded_intent'; recordedAt: string}`). In `resolveGateTransition`, when `outcome === 'approved'` and `liveGate.status === 'awaiting_user'`, a valid proof is required: `kind:'stamp'` is valid only when `persistedGate.prompt_stamp?.key === proof.stampedGate.prompt_stamp.key` (the existing stamp check, re-pointed at `proof`); `kind:'recorded_intent'` is valid when `recordedAt` is a non-empty string; missing or any other shape refuses `invalid-gate`. The check sits in the existing guard chain after the `stopped` check so phase/owner/binding refusals keep their current order and messages. A `stopped` gate keeps refusing before proof is read. Non-`awaiting_user` and null gates need no proof.
- **D2 — approve requires proof in the type.** `resolveCheckpointGate` takes `Partial<Omit<CheckpointApproval,'proof'>> & ({action:'approve'; proof: GateApprovalProof} | {action:'skip'} | {action:'stop'})`. All call sites pass literal actions, so unknown actions become a type error while the existing runtime `invalid-gate` fallthrough is kept for JS callers.
- **D3 — legacy clear deleted.** The `phaseResolution.status === 'unavailable'` arm refuses for every outcome (`skip` and `approve` alike); the private `clearGate()` helper inside `resolveGateTransition` and its `clearPendingCheckpointFromStateContent` write go with it. Every approve needs a computable next phase.
- **D4 — `approveSatelliteGate(networkId, nowIso?, caps?, proof)`** takes proof as a required 4th parameter forwarded to `resolveCheckpointGate`. The CLI entry reads `getCheckpointGate()`, refuses `SATELLITE_APPROVAL_UNSTAMPED` when `prompt_stamp` is absent, else passes `{kind:'stamp', stampedGate}`. `approveSatelliteGateFromIntent` passes `{kind:'recorded_intent', recordedAt: intent.recorded_at}` after its existing checks. `admin-satellite-reject`'s partial approve reads the live gate inside the `beforeResolve` callback, halts `SATELLITE_APPROVAL_UNSTAMPED` when unstamped, else passes the stamp. New error code `SATELLITE_APPROVAL_UNSTAMPED` for both script surfaces.
- **D5 — outcome record.** `CheckpointOutcome` gains `recorded_intent?: {recorded_at: string}`. On `approved`, `prompt_stamp` is written only for stamp proofs and `recorded_intent: {recorded_at}` only for intent proofs ("in place of a stamp"); `skipped` keeps its existing `prompt_stamp` copy.
- **D6 — one refusal-message helper.** `formatCheckpointApprovalCommand(gate, bindings)` in `hook-state-checkpoint.ts`, re-exported via `hook-state.ts`. Owned gate: `bun .claude/skills/<approval_skill>/scripts/resolve-gate.ts <bound values in blueprint's declared bindings order>` (`parseBlueprintBindings(gate.blueprint)` → `snapshot.blueprintBindings[key]`, skipping keys with no bound value — no placeholders inside the command). Otherwise: `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`. The command sits alone on its own line after the refusal sentence; an owned gate appends a separate sentence naming `--max-network-spend`/`--max-account-spend`. All three sites emit it: the checkpoint-gate rule instruction, the `approval_skill` resolve refusal, and `approve-checkpoint.ts`'s owned-gate refuse (bindings read via `parseWorkspaceStateSnapshot`/`readEffectivePhaseSnapshot` at each site).
- **D7 — fixture stamps come from the real hook.** Any test/fixture gate that must approve spawns `bun .claude/hooks/userprompt/userprompt-controls.ts` with `{hook_event_name:'UserPromptSubmit', session_id, prompt}` under the test env — never a hand-written `prompt_stamp`. Calls expected to resolve pass `{kind:'stamp', stampedGate: getCheckpointGate()}`; calls expected to refuse pass `{kind:'recorded_intent', recordedAt: <iso>}` (a hook spawn buys nothing where the refusal is the assertion). Arm → stamp → approve, in that order.
- **D8 — legacy-clear consumers re-seeded.** `hook-state.test.ts` `checkpoint-gate` describe seeds `local-business-website` state.md at `wireframes` (real index) before stamping+approving; `run-fixture-network.ts` `execGate` seats a `satellite-network-v2` `state.md` bound to `network_id`, arms the v2 gate (the bare `satellite-network`/index-15 gate existed only for the legacy clear), stamps, passes proof; `test-satellite-network-blueprint.ts` `armNetworkHumanGate` gains a stamp step (its state.md is already bound); `run-satellite-update-replay.ts` gains `runPromptStamp` before each non-`--from-recorded-intent` `APPROVE_GATE` (consumer env, `cwd: ctx.consumer.root`); `admin-satellite-discard/test/fixture.ts` gains `stampGate()` called before `runApprove` and partial-approve `runReject` legs.

## Read-first

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `resolveGateTransition` L420-755, `CheckpointApproval` L400, `approveCheckpoint` L696, `resolveCheckpointGate` L716, `setCheckpointGate`/`armManualCheckpointGate`/`transientSkipTarget`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState` L57-66, `CheckpointOutcome` L68.
- `.claude/hooks/infrastructure/phase-actor.ts` — `WorkspaceStateSnapshot.blueprintBindings` L95, `parseBlueprintBindings` L377, `parseWorkspaceStateSnapshot` L499, `readEffectivePhaseSnapshot` L555, `parseEffectivePhases` L577 (`unavailable` reasons: `non-blueprint-mode`, `unreadable-blueprint`, `missing-state`).
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` — approval instruction in the `checkpoint-gate` block (~L160).
- `.claude/workflow/scripts/approve-checkpoint.ts` — stamped approve producer.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `approveSatelliteGate` L168 (resolver call L209), `approveSatelliteGateFromIntent` L253, CLI entry L326.
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` — legacy-branch approve inside `writeHaltReasons`'s `beforeResolve` L44-55.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `stampCheckpointPrompt` L269 (the only stamp writer; `awaiting_user` gates only).
- `.claude/hooks/tests/checkpoint-approval-skill.test.ts` — `runPrompt`/`runApproveScript` child-process pattern, `seedAtGate` armed-gate harness.
- `.claude/hooks/tests/resolve-gate.test.ts` — renderer-network fixture (`writeRendererNetwork`, `writeRendererReviews`, `openGate`, `runGateCli`).
- `.claude/skills/admin-satellite-discard/test/fixture.ts` — `writeGate`/`writeGatePhase`/`recordGateIntent`/`run*` subprocess helpers (`.claude` symlink + env).
- `.claude/hooks/tests/harness/temp-project-root.ts` — env pattern every temp test shares.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `bindings: [network_id]`, `approval_skill: admin-satellite-approve` on `network-human-gate`.

## Interfaces

```ts
// hook-state-checkpoint.ts
export type StampedCheckpointGate = CheckpointGateState & { prompt_stamp: NonNullable<CheckpointGateState['prompt_stamp']> };
export type GateApprovalProof =
  | { kind: 'stamp'; stampedGate: StampedCheckpointGate }
  | { kind: 'recorded_intent'; recordedAt: string };
export function formatCheckpointApprovalCommand(gate: CheckpointGateState, bindings: Record<string, string>): string;
export function resolveCheckpointGate(opts: Partial<Omit<CheckpointApproval,'proof'>> &
  ({ action: 'approve'; proof: GateApprovalProof } | { action: 'skip' } | { action: 'stop' })): CheckpointResolutionResult;

// hook-state-core.ts — CheckpointOutcome gains:
recorded_intent?: { recorded_at: string };

// admin-satellite-approve/scripts/resolve-gate.ts
export async function approveSatelliteGate(networkId: string, nowIso?: string, caps?: SpendCaps, proof: GateApprovalProof): Promise<void>
// new halt code: SATELLITE_APPROVAL_UNSTAMPED (approve CLI entry, reject beforeResolve)
```

## Waves

**Wave 1 — U1: core + scripts.** Owns `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, `.claude/workflow/scripts/approve-checkpoint.ts`, `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`. Implements D1-D6. No shared test resource; nothing may land first.

**Wave 2 — U2: hooks tests.** Owns `.claude/hooks/tests/hook-state.test.ts`, `manual-phase-close.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts`, `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts`, `validate-video-intake.test.ts`, `checkpoint-skip.test.ts`. Seeds state.md where missing (D8), adds per-file `runPrompt`/proof helpers (D7), updates every `resolveCheckpointGate` approve call site. Needs U1.

**Wave 2 — U3: satellite fixtures + docs.** Owns `.claude/hooks/tests/resolve-gate.test.ts` (remaining call sites beyond the planned criterion tests), `.claude/hooks/tests/manual-gate-entry.test.ts`, `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`, `.claude/skills/admin-satellite-discard/test/{fixture.ts,body-binding-gate.test.ts,reject-branch.test.ts}`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/workflow/scripts/run-satellite-update-replay.ts`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, docs (below). Needs U1. Disjoint with U2 — shares Wave 2.

### Doc checklist (agent + human docs)

- `.claude/docs/phase-lifecycle.md` (L36) — name that the refusal prints the owning skill's runnable command.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` (L283-285) — same naming.
- `.claude/workflow/orchestrator/invoke-contract.md` (L77, L108) — same naming (one-line adjustments only).
- `.claude/skills/admin-satellite-approve/SKILL.md` (L44, L48) — the script needs the gate's operator prompt stamp (plain Bash on an unstamped gate is refused).
- `.claude/skills/admin-satellite-reject/SKILL.md` (L38) — the partial approve needs the same stamp.
- `.claude/workflow/templates/state-template.md` — reviewed, no change: it documents statuses, not approval mechanics.
- `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`, gate skills' code — untouched per design.

## Criterion proofs

**C1 — unstamped approve refused (script + reject partial); stamped passes.** Boundary: the two real CLIs spawned against the renderer/0.3.0 fixture and armed gate in `resolve-gate.test.ts`'s temp root. Before: unstamped approve exits 0 and clears the gate. After: exit non-zero, gate stays `awaiting_user`; stamped run exits 0, gate clears. Catches: #801's unprompted approve reaching production spend. New tests in `.claude/hooks/tests/resolve-gate.test.ts`: `the approve script refuses an unstamped gate and approves a stamped one` and `the reject script partial approve refuses an unstamped gate and approves a stamped one`. Command: `bun test --isolate -t 'unstamped' .claude/hooks/tests/resolve-gate.test.ts`. Size: seconds. Rerun trigger: diff touches `hook-state-checkpoint.ts`, either `resolve-gate.ts`, or this test file. Condition coverage: (a) unstamped refuse — the unstamped legs, red on HEAD (today resolves); (b) stamped admit — the stamped legs, green on HEAD (the stamp is ignored today), pinned for after; (c) the refusal happens before any gate mutation — the pending-gate assertions.

**C2 — recorded-intent approve.** Existing `intent-approve.test.ts` full-match and mismatch legs already pin approve/refuse; this leaf adds the outcome assertion in the `approves on full match` test: `checkpoint_outcomes[…].recorded_intent.recorded_at === INTENT_RECORDED_AT` and `prompt_stamp` absent. Command: `bun test --isolate -t 'approves on full match' .claude/skills/admin-satellite-discard/test/intent-approve.test.ts`. Size: seconds. Rerun trigger: diff touches `hook-state-checkpoint.ts`, `hook-state-core.ts`, approve `resolve-gate.ts`, or the discard fixture/test. Condition coverage: intent `recorded_at` is read inside `approveSatelliteGateFromIntent`'s step-1 (before `approveSatelliteGate` runs) and forwarded as proof — no earlier call can drop it (traced); a site-set or hash mismatch halts before the approve call (existing tests pin).

**C3 — unavailable phase state refuses, never clears.** Boundary: in-process `resolveCheckpointGate` in `hook-state.test.ts` with `mode: direct` workspace state. Before: `clearGate()` resolves and deletes the gate. After: `invalid-gate`, gate stays `awaiting_user`, state.md byte-unchanged. Catches: a stale gate disappearing with no phase advance. Rewritten existing test `checkpoint approval refuses when phase context is unavailable` (was `clears the gate without advancement when phase context is unavailable`), called with `recorded_intent` proof so the red isolates D3. Command: `bun test --isolate -t 'phase context is unavailable' .claude/hooks/tests/hook-state.test.ts` (also runs the neighboring phase/owner refusal test). Size: seconds. Rerun trigger: diff touches `hook-state-checkpoint.ts` or this file. Condition coverage: the refusal must hold for any valid proof — `recorded_intent` and `stamp` both reach the same arm (the old stamped-refuse arm already existed; D3 unifies them); the cleared-state violation is exactly what the old arm produced, red on HEAD.

**C4 — printed command is runnable.** Boundary: in-process wrong-owner `resolveCheckpointGate` refusal, then `spawnSync` of the extracted command line under the fixture env. Before: the refusal names the owner with no command line. After: a `bun …` line that exits 0 and clears the stamped gate. Catches: a refusal text that tells the agent to run a command that cannot work (the #801 instruction). New test `the resolve refusal prints a runnable approve command, which resolves the stamped gate when run` in `resolve-gate.test.ts`; seeds `blueprint_bindings: {network_id: "fixture-network-2026-q2"}` in `writeStateMd` and ready domains (no caps needed). Command: `bun test --isolate -t 'runnable approve command' .claude/hooks/tests/resolve-gate.test.ts`. Size: seconds. Rerun trigger: diff touches `hook-state-checkpoint.ts`, `checkpoint-gate.ts`, `approve-checkpoint.ts`, approve `resolve-gate.ts`, or this test file. Condition coverage: wrong path/binding/placeholder → the spawned command fails (red on HEAD since the line is absent); caps flags inside the command → command fails on `--max-*` args (asserted absent from the command line, named in the following sentence).

**C5 — no-proof approve: no typecheck + runtime refusal.** Type half: a `// @ts-expect-error` `resolveCheckpointGate({action:'approve',…})` call through the real imported type in `hook-state.test.ts`, proven by `hooks:typecheck` (existing script `tsc --noEmit -p tsconfig.hooks.json`, which includes `.claude/hooks/tests/`). Runtime half: same call returns `invalid-gate` and the gate stays. New test `approve without a proof does not type-check and is refused at run time`. Commands: `bun test --isolate -t 'approve without a proof' .claude/hooks/tests/hook-state.test.ts`; `bun run hooks:typecheck` (minutes). Rerun triggers: `hook-state-checkpoint.ts` / `hook-state.test.ts`; typecheck reruns on any `.claude/hooks/**` or `.claude/workflow/**` diff. Condition coverage: `resolveCheckpointGate` is the only public approve entry (`approveCheckpoint`, skip, stop never fabricate proof — `stampedGate` is deleted as an internal bypass, D1), traced through `approve-checkpoint.ts` and both skill scripts which all supply it.

**Suite verification (evidence for the fixture updates, not brief criteria):** `bun test --isolate` per touched test file; `bun run test:satellite-update-discard`; `bun run test:cf-domain-purchase:unit`; `bun run test:satellite-network-blueprint`; `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`; `bun run hooks:typecheck`. `run-satellite-update-replay.ts` is the replay driver — its session launches are paid; the leaf changes none of its model-facing inputs (session prompts, env, fixtures it ships), so no fresh paid run is needed; evidence is the code diff plus `run-fixture-network` and the discard suite. Restart boundaries: none — no slow-run phases.

## Open for the plan (design): consumers of the legacy unavailable-state clear

1. `hook-state.test.ts` 'checkpoint approval clears the gate without advancement when phase context is unavailable' (`mode: direct`) → becomes the C3 refusal test (no next phase needed).
2. `hook-state.test.ts` `checkpoint-gate` describe approve legs ('wireframes', `phaseIndex:4`) → seed `local-business-website` state.md at `wireframes`; stamped approve.
3. `run-fixture-network.ts` `execGate` (`blueprint:'satellite-network'`, index 15, no state.md) → seat `satellite-network-v2` state.md at `network-human-gate` bound to `network_id`, arm v2 gate, stamp, proof.
4. `run-satellite-update-replay.ts` `APPROVE_GATE` legs → consumer already seats a bound `state.md`; stamp before each non-intent run.
5. `test-satellite-network-blueprint.ts` `armNetworkHumanGate` (3 callers) → bound state.md already; stamp added.
6. `admin-satellite-discard` fixture gates (`writeGate` + bound `writeGatePhase`) → stamp before `runApprove`/partial-approve `runReject`.
7. In-process approve callers (`manual-gate-entry`, `manual-phase-close`, `phase-advance-decisions`, `progression-field-write`, `step-commit-*`, `validate-*`, `hook-state.test.ts` remainder) → resolvable state.md already present; stamp for resolve legs, `recorded_intent` for refusal-pinning legs (D7).
8. `dev-cf-domain-purchase/test/purchase-approval.test.ts` → proof arg only; the frozen-ledger refusal precedes the resolver.

## Environment

No credentials required: `akrogon status` shows no `Missing:` lines and the design names no variables.

## Notes

- Brief/design agreement check: no conflicts.
- Model-choice criteria: none — every criterion is mechanical.
- Fixture diffs do not touch the paid replay's model-facing inputs (session prompts/fixtures); the stamp hook is a free local spawn.

## Red records

- C1 `check c1-unstamped-approve: 1` — `bun test --isolate -t 'unstamped' ./.claude/hooks/tests/resolve-gate.test.ts`: `unstamped approve must refuse` (exit 0 received, approve resolved) and `unstamped partial approve must refuse` (exit 0 received, reject resolved); both stamped legs already pass on HEAD.
- C2 `check c2-intent-outcome: 1` — `bun test --isolate -t 'approves on full match' ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`: `recorded_intent.recorded_at` undefined on the approved outcome.
- C3 `check c3-unavailable-refuse: 1` — `bun test --isolate -t 'phase context is unavailable' ./.claude/hooks/tests/hook-state.test.ts`: expected `invalid-gate`, received `resolved` (legacy clear ran).
- C4 `check c4-printed-command: 1` — `bun test --isolate -t 'runnable approve command' ./.claude/hooks/tests/resolve-gate.test.ts`: no `bun ` line in `Phase "network-human-gate" is resolved only through admin-satellite-approve; run that skill to resolve this checkpoint`.
- C5 `check c5-noproof: 1` — `bun test --isolate -t 'approve without a proof' ./.claude/hooks/tests/hook-state.test.ts`: expected `invalid-gate`, received `resolved` (proof ignored today). The `@ts-expect-error` line is unused-erroring under `hooks:typecheck` until D2 lands.

Each red names the violation the decision removes: D1/D4's missing proof gate (C1, C5), D3's clear (C3), D5's missing record (C2), D6's missing command (C4). Condition checks beyond the criterion reds: C1's stamped legs green on HEAD pin the admit path; C3's traced `stamp` arm already refused before, so `recorded_intent` is the isolating proof; C4's no-placeholder and caps-in-prose assertions fail with the line absent; C5's only-entry-point trace holds (D1 deletes the `stampedGate` bypass).

## Implementation notes

- 2026-11-23, stamp-arm refinement of D1: the stamp-validation arm now fires only when the persisted gate is `awaiting_user`. Persisted gates are only ever `awaiting_user` or `stopped` (resolved gates are deleted), and a stopped gate retaining its `prompt_stamp` must report `stopped; type RESUME` rather than the stale-stamp refusal — otherwise `admin-satellite-reject`'s partial-reject approve masks the RESUME path behind `SATELLITE_RESOLVE_REFUSED`. This narrows the arm to the state where a stamp can be minted; stamping only exists on `awaiting_user` (`userprompt-controls.ts` L274). Refines D1's guard order; no locked decision changed.
- 2026-11-23, fixture corrections recorded in `resolve-gate.test.ts` (U3): the temp-root `.claude` gained `hooks`/`workflow` symlink junctions mirroring an installed project (whole-`.claude` symlink), and post-subprocess reads use `readHookState(true)` to bypass the 1s cache — both cited by the U1 verification failure (c1/c4 rows).
- 2026-11-23, check.repair adds the satellite runbook to the approval-doc checklist under design Q1.2 and stamps the full-match intent fixture before invoking the recorded-intent CLI to prove brief criterion 2's substitution.
