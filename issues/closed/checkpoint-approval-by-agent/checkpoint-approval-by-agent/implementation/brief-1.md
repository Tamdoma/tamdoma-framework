# Brief 1 — U1: hook core, approve script, resolver-test updates

## 1. Goal

Remove the fixed-word checkpoint ceremony from the UserPromptSubmit hook and move approval to a new script. Plan decisions D1–D8, D10, D12 (leaf `plan.md`).

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` (planned, committed, may not be edited) passes: prompts stamp `prompt_stamp` on the awaiting gate and never resolve; `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` resolves a stamped gate; five refusal cases hold; notifications/RESUME/SKIP behave.
2. `checkpointDecision`, `handleCheckpoint`, the A/B/C/D regexes, `review`/`changes` actions and `reviewing`/`changes_requested` statuses are gone; `RESUME`, `CHECKPOINT OVERRIDE: SKIP`, `PARALLEL OVERRIDE`, compact boundary and notice drain unchanged.
3. Updated resolver tests compile and pass (`bun run hooks:typecheck` clean).

## 3. Read-first list

`.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`resolveGateTransition`, `resolveCheckpointGate`, `transientSkipTarget`, `unrunCheckpointSkipTarget`), `.claude/hooks/infrastructure/hook-state-core.ts` (`CheckpointGateState`, `CheckpointOutcome`), `.claude/hooks/infrastructure/deliverable-verification.ts`, `.claude/hooks/pretool/pretool-bash-lease.ts` (fork-refusal pattern to copy), `.claude/workflow/scripts/reconcile-phase.ts` (script shape to copy), `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` (the contract), `.claude/hooks/tests/checkpoint-skip.test.ts` (harness), `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState` += `prompt_stamp?: { key: string; at: number; text: string }`; `CheckpointOutcome` += `prompt_stamp?: { key: string; at: number; text: string }`, `origin: 'user-command'` → `origin: string`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`:
  - Move `deliverableRefusal` + `formatDeliverableRefusal` here from userprompt-controls; lazy-`require` `./deliverable-verification` inside the function (top-level import is a cycle via `log-facts` → `hook-state`). Needs: `readResidueFreshness` (top import OK — residue-triage doesn't import checkpoint), `latestCompletedPhaseDispatch`, `openDeliverableProblems`, `runDeliverableVerification`, `recordDeliverableOutcome`, `resolveEffectiveOwnership`, `validatedPromotionRoots` — all inside the lazy require except `readResidueFreshness`.
  - `resolveGateTransition(outcome, opts?: { phase?: string; owner?: string })`: guards before the advance — (a) `opts.phase` given and `!== liveGate.phase` → `invalid-gate` naming both; (b) `liveGate.approval_skill` and `opts.owner !== approval_skill` → `invalid-gate` naming the owning skill. On resolve, outcome record: `origin: opts?.owner ?? 'user-command'`, plus `prompt_stamp` copied when present.
  - `approveCheckpoint()`: `readHookState().checkpoint_gate` → `deliverableRefusal(gate)` → null? `resolveGateTransition('approved', opts)` : `invalid-gate` with the refusal text. `skipCheckpoint()`: `deliverableRefusal(gate ?? unrunCheckpointSkipTarget())` same way (null target → skip check).
  - `resolveCheckpointGate({ action, phase?, owner? })`: `approve` → `approveCheckpoint({phase, owner})` (missing phase → `invalid-gate`); `skip` → `skipCheckpoint()`; `stop` → existing mutate path (accept optional `owner`, ignore it); anything else → `{ status: 'invalid-gate', message }`. `actionMap` drops `review`/`changes` → keep only `'stop': 'stopped'`. Update the `// awaiting_user | ...` comment.
  - `syncPendingCheckpointToStateMd` stays.
- `.claude/hooks/infrastructure/hook-state.ts` — update the status-list doc comment (line ~21).
- `.claude/hooks/userprompt/userprompt-controls.ts` — delete `CheckpointDecision`, `checkpointDecision`, `handleCheckpoint`, `deliverableRefusal`, `formatDeliverableRefusal` and now-unused imports (`latestCompletedPhaseDispatch`, `openDeliverableProblems`, `recordDeliverableOutcome`, `runDeliverableVerification`, `resolveEffectiveOwnership`, `validatedPromotionRoots`; `readResidueFreshness` too). Add non-exiting `stampCheckpointPrompt(prompt, controls, sessionId)` after `handleTaskNotification` in `dispatchPrompt`: one `mutateHookStateStrict` writing `gate.prompt_stamp = { key: 'prompt:' + (sessionId ?? 'none') + ':' + now, at: now, text: prompt }` only while `gate.status === 'awaiting_user'` and prompt lacks `<task-notification`. Simplify `handleCheckpointOverride`: drop its `approval_skill` and `deliverableRefusal` blocks — the resolver now refuses; keep `approved`/`stopped` pre-checks.
- `.claude/workflow/scripts/approve-checkpoint.ts` — NEW; shape after `reconcile-phase.ts`. Usage `approve-checkpoint.ts --phase <phase>` (exit 2 otherwise). Prechecks on `getCheckpointGate()`: absent/`phase` mismatch/`prompt_stamp` absent/`approval_skill` set/`status !== 'awaiting_user'` → `stderr` one line naming the reason, exit 1. Then `resolveCheckpointGate({ action: 'approve', phase, owner: 'approve-checkpoint' })`; non-`resolved` → `invalid-selection` → `formatInvalidSelection`, else `message ?? reason`; exit 1. Resolved → print `Checkpoint approved for "<phase>"; next phase may proceed.` + `renderHeldPrint(readLiveHeldFiles().entries)` lines, exit 0.
- `.claude/hooks/pretool/pretool-bash-lease.ts` — extend the forked-caller refusal to `approve-checkpoint\.ts` (message names approve-checkpoint + forked callers refused).
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` — block message: replace `Present checkpoint options (A/B/C/D) and wait for explicit approval.` with a pointer to `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` when the operator approves.
- Test updates (worker MAY edit existing tests; every commit touching them needs `Test-Change:` trailers, see §8):
  - `hook-state.test.ts` — approve calls gain `phase`/`owner`; delete the `review`/`changes` keep-gate cases (states removed — cite the leaf); keep `stop` cases.
  - `manual-phase-close.test.ts`, `manual-gate-entry.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts`, `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts` — `resolveCheckpointGate({ action: 'approve' })` → `{ action: 'approve', phase: <the gate's phase>, owner: 'approve-checkpoint' }` (or a test-owner string; keep assertions identical otherwise).

Prerequisite units: none. Shared test resource: temp project roots only.

## 5. Do-not, reasons and exceptions

- Do NOT edit `checkpoint-approval-by-agent.test.ts` — it's the planned locked contract; red/wrong → return a mismatch.
- Do NOT touch the satellite scripts, prose docs, or the replay tests — other units own them.
- Do NOT `git stash` — shared stash; commit WIP and `git reset --soft <creation commit>` before returning, then commit once.
- Do NOT add fallbacks/broad try/catch; keep the lazy require scoped to `deliverable-verification` only.
- `transientSkipTarget`/`unrunCheckpointSkipTarget` stay — skip's deliverable check uses them.
- Restated: mismatch → return it with evidence; only a revised brief authorizes scope/interface change; never stash; no test edits beyond the listed resolver-test files.

## 6. Ordered steps

1. `hook-state-core.ts` types. 2. `hook-state-checkpoint.ts` move + guards + outcome fields. 3. `userprompt-controls.ts` deletions + stamp step. 4. `approve-checkpoint.ts`. 5. `pretool-bash-lease.ts` + `checkpoint-gate.ts` message. 6. Update the listed test call sites. 7. `bun run hooks:typecheck`. 8. Run the planned test file.
Size: ~10 files, ~40 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/checkpoint-approval-by-agent.test.ts`
- `bun run hooks:typecheck`
- `bun test ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/validate-photo-intake.test.ts`

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

AC1–3 green with pasted `check` lines. Commits touching existing test files end with `Test-Change: <path> <reason: resolveCheckpointGate now takes phase/owner; deleted review/changes cases cite the fixed-word ceremony removal>` in the trailer block, one per file. `git status` clean except your unit's commit(s).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
