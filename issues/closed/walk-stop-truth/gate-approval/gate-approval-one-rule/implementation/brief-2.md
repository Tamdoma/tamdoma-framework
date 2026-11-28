# Worker brief 2 — U2: hooks tests approve-proof updates

## 1. Goal

Implement plan decision D7 (plus D8's `hook-state.test.ts` reseeding) of leaf `gate-approval-one-rule` across `.claude/hooks/tests/`: every `resolveCheckpointGate({action:'approve',…})` call site in these tests compiles and behaves under the new proof-required signature.

## 2. Numbered acceptance criteria

1. Every `resolveCheckpointGate` approve call in the owned files passes a `proof` — `{kind:'stamp', stampedGate}` when the call is expected to resolve (the gate stamped first by spawning the real UserPromptSubmit hook), `{kind:'recorded_intent', recordedAt: <iso string>}` when the call is expected to refuse or no gate exists.
2. Each owned file gains a `runPrompt(prompt)` helper shaped on `checkpoint-approval-skill.test.ts`: `spawnSync('bun', [PROMPT_HOOK_PATH], {input: JSON.stringify({hook_event_name:'UserPromptSubmit', session_id:'<file-slug>', prompt}), env: {...process.env}, cwd: <tempRoot>, encoding:'utf8', timeout:30000})` — the hook stamps the live `awaiting_user` gate inside the test's temp spec root. After `runPrompt`, build the stamp proof from `getCheckpointGate()` (cast to the stamped shape: `gate` with `prompt_stamp` non-undefined — e.g. `{kind:'stamp', stampedGate: getCheckpointGate()! as Parameters<typeof resolveCheckpointGate>[0] extends infer T ? T : never}` is wrong; use the exported `StampedCheckpointGate` type or a local `const gate = getCheckpointGate(); if (!gate?.prompt_stamp) throw …`).
3. `hook-state.test.ts` `checkpoint-gate` describe: the approve legs (`resolveCheckpointGate approve clears gate`, `Gate can be re-set after approval`, `returns null when no gate`) get a resolvable phase context — write the workspace state.md for `local-business-website` bound `phase: wireframes`/`current_phase_index: <real index>` before stamping and approving (the describe currently seeds no state.md; that is why the old calls relied on the deleted legacy clear). `returns null when no gate` needs only the `recorded_intent` proof (nothing to stamp).
4. `hook-state.test.ts` `phase-advancement` describe: every other approve call gets a proof — `stamp` where the call resolves (spawn `runPrompt` after `setCheckpointGate`), `recorded_intent` where it refuses (wrong phase/owner, invalid selection, stale index). The facade type at line ~32 gains the `proof` field.
5. `checkpoint-skip.test.ts`, `manual-phase-close.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts`, `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts`, `validate-video-intake.test.ts`: same rule — resolve legs stamp via spawned hook + stamp proof; refuse legs take `recorded_intent`.
6. No test file under `.claude/skills/` is in this unit's scope; `resolve-gate.test.ts` and `manual-gate-entry.test.ts` belong to a sibling unit — do not touch them.
7. Owned files' own describe blocks green under section 7's commands. `bun run hooks:typecheck` reports zero errors.

## 3. Read-first list

- `.claude/hooks/tests/checkpoint-approval-skill.test.ts` — the `runPrompt`/`runApproveScript`/`seedAtGate` pattern to copy.
- `.claude/hooks/tests/hook-state.test.ts` — `writeWorkspaceStateMd`, `blueprintPhaseIndex`, the two describes; facade type line ~32.
- `.claude/hooks/tests/harness/temp-project-root.ts` — how `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` reach spawned children (env vars are process-level; a `spawnSync` with `{...process.env}` inherits them).
- `.claude/hooks/tests/manual-phase-close.test.ts` — the `approve()` helper L169 and armed gates.
- `.claude/hooks/tests/checkpoint-skip.test.ts` — approve-after-refusal legs (~L489, L754, L813).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — approve helper L573.
- `.claude/hooks/tests/progression-field-write.test.ts` — `runApprove` helper L307.
- `.claude/hooks/tests/step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts`, `validate-video-intake.test.ts` — their approve call sites.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `stampCheckpointPrompt` writes `prompt_stamp` on an `awaiting_user` gate only.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (9 files): `.claude/hooks/tests/hook-state.test.ts`, `checkpoint-skip.test.ts`, `manual-phase-close.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts`, `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts`, `validate-video-intake.test.ts`.

Interface (already landed on your HEAD):
```ts
type GateApprovalProof =
  | { kind: 'stamp'; stampedGate: StampedCheckpointGate }
  | { kind: 'recorded_intent'; recordedAt: string };
resolveCheckpointGate(input: Partial<…> & ({action:'approve'; proof: GateApprovalProof} | {action:'skip'} | {action:'stop'})): CheckpointResolutionResult
```
`StampedCheckpointGate` is exported from `../infrastructure/hook-state`. A stamped proof is valid only when `stampedGate.prompt_stamp.key` equals the live gate's stamp key — so read `getCheckpointGate()` *after* `runPrompt`, require `prompt_stamp` non-null, and pass that object.

Per file:
- `hook-state.test.ts`: facade type update; `checkpoint-gate` describe reseed (AC3); phase-advancement approve sites proofed (AC4). The seeded state.md for the `checkpoint-gate` describe mirrors `phase-advancement`'s `writeWorkspaceStateMd` shape (`mode: blueprint`, `blueprint: local-business-website`, `phase`, `current_phase_index` = `blueprintPhaseIndex('local-business-website','wireframes')`, `phase_entered_at`, `blueprint_bindings: {}`, `selected_extension_ids: []`) — write it in the two approve tests (or their shared setup) and make sure `advancePhase` semantics still clear `active_skill` as the original test asserted where it did. The hook-state path for this describe is the ROOT `.spec/orchestrator/.hook-state.json`; stamping works because `runPrompt` spawns with the same env. Verify the gate cleared + phase advanced assertions still hold.
- `manual-phase-close.test.ts`: `approve()` helper L169-173 → stamp+proof.
- `phase-advance-decisions.test.ts`: approve helper L573 → resolve legs stamp, refuse legs `recorded_intent` (the stale-tuple test refuses).
- `progression-field-write.test.ts`: `runApprove` helper L307 → stamp+proof.
- `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`: approve sites → stamp+proof.
- `validate-photo-intake.test.ts`, `validate-video-intake.test.ts`: their `runApprove`/`approve` helpers and call sites — resolve legs stamp; refuse legs `recorded_intent` (wrong phase calls exist: keep their refusal assertions).
- `checkpoint-skip.test.ts`: approve legs that already spawn `runPrompt` — pass stamp proof from `getCheckpointGate()`.

Worker worktree creation commit: filled by A at spawn — the creation HEAD is the leaf head at wave 2 start (check `git rev-parse HEAD` in your worktree; record it in the report).

## 5. Do-not, reasons and exceptions

- Write or edit no test expectations beyond what each item requires — this unit updates *call sites and seeding*, never changes what a test asserts; a test that stays red because a product path is wrong returns a mismatch, not an expectation edit. The exception: `hook-state.test.ts`'s `checkpoint-gate` describe needs the missing state.md seeded (AC3) so its existing assertions can run at all under the new rule — that is reseeding, not re-asserting.
- Do not touch `resolve-gate.test.ts`, `manual-gate-entry.test.ts`, `intent-approve.test.ts`, `body-binding-gate.test.ts`, `reject-branch.test.ts`, `fixture.ts`, `purchase-approval.test.ts`, or any `.claude/workflow/scripts/` or `.claude/workspaces/` file — sibling unit's scope.
- Do not hand-write `prompt_stamp` fields into seeded gate JSON — stamps come only from the spawned UserPromptSubmit hook (D7); the exception is no test may fake the stamp.
- Never run `git stash` — worktrees share one stash; set work aside as a WIP commit and `git reset --soft <creation commit>` into the returned commit.
- Return a mismatch instead of changing product code or scope; the exception is a revised brief from A. Restated: test edits and product edits come back to A, never self-approved.

## 6. Ordered steps

1. `hook-state.test.ts` (AC3, AC4) — largest surface; run its targeted commands.
2. `manual-phase-close.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts` helpers.
3. `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`.
4. `validate-photo-intake.test.ts`, `validate-video-intake.test.ts`.
5. `checkpoint-skip.test.ts`.
6. Run all section-7 commands, then `bun run hooks:typecheck` — report any remaining errors verbatim (files a sibling owns may still be in flight only if your run collides; the final A check covers it).

Advisory size: 9 files, under 60 turns.

## 7. Commands

First: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then:
- `bun test --isolate ./.claude/hooks/tests/hook-state.test.ts`
- `bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts`
- `bun test --isolate ./.claude/hooks/tests/checkpoint-skip.test.ts`
- `bun test --isolate ./.claude/hooks/tests/progression-field-write.test.ts`
- `bun test --isolate ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/step-commit-retry-ownership.test.ts`
- `bun test --isolate ./.claude/hooks/tests/validate-photo-intake.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts`
- `bun test --isolate -t 'checkpoint approval' ./.claude/hooks/tests/phase-advance-decisions.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

All acceptance criteria hold; every owned file's approve call carries a proof; the listed test commands green; `hooks:typecheck` clean of errors in your files. One commit on the worktree HEAD with `Test-Change:` trailers — one line per owned test file naming what changed (call-site proof arguments and gate stamping; state.md seeding in `hook-state.test.ts`) and that no existing expectation changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
