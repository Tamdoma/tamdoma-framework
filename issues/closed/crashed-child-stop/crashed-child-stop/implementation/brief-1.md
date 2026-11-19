# Brief 1 — U1: shared absent-child proof module

Worktree: /home/ivan/.akrogon/worktrees/framework/crashed-child-stop-u1
Created at commit: 8665d45e24 (leaf crashed-child-stop HEAD)

## 1. Goal

Implement plan decisions D1 and D2: move `proveAbsentChildTerminal` verbatim out of `recheck-completion.ts` into a new shared infrastructure module, add the `rejudgeSuspendedWorkerStop` helper the live paths will call, and leave recheck calling the shared proof with no second copy.

## 2. Acceptance criteria

- `proveAbsentChildTerminal` is defined exactly once under `.claude/hooks/`, exported from `.claude/hooks/infrastructure/absent-child-proof.ts`; its body and doc comment are byte-identical to the copy now in `recheck-completion.ts` (function signature and `AbsentChildJudgment` return type unchanged).
- `recheck-completion.ts` contains no `function proveAbsentChildTerminal` definition and imports the function instead; its judge closure `(childId, childEvents) => proveAbsentChildTerminal(childId, dispatch.session_id, parentTranscript, latestStop.at, childEvents, tasks)` is unchanged.
- `rejudgeSuspendedWorkerStop` exists in the new module with this signature:

  ```ts
  export function rejudgeSuspendedWorkerStop(
    state: HookStateData,
    sessionId: string,
    agentId: string,
    stop: { offer?: AgentStopInput['offer']; background_tasks?: AgentStopInput['background_tasks']; at: number },
    workerTranscriptPath: string | null
  ): AgentStopVerdict
  ```

  It calls `evaluateAgentStopBefore(state, sessionId, agentId, { offer: stop.offer, background_tasks: stop.background_tasks }, stop.at, (childId, childEvents) => proveAbsentChildTerminal(childId, sessionId, workerTranscriptPath, stop.at, childEvents, stop.background_tasks))` and returns the verdict unmodified.
- The planned structural test `c5-single-proof` in `.claude/hooks/tests/crashed-child-stop.test.ts` passes (it asserts the single definition lives at `infrastructure/absent-child-proof.ts` and that recheck still names the function).
- `pruned-child-replay.test.ts` (the whole file) stays green — it exercises recheck through a spawned process, so a broken import or a semantic drift in the move fails it.
- `bun run hooks:typecheck` passes for the changed files (run the whole command; the config has no per-file form).

## 3. Read-first list

- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal` (~lines 310-410, including the long doc comment above it) and the closure inside `rejudgeLatestWorkerStop` (~line 447). Move the function with its comment.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `AbsentChildJudgment` type (~line 1856), `AgentStopInput`/`AgentStopVerdict` (~1828-1850), `evaluateAgentStopBefore` (~1877).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`, `resolveHandbackOffer`, `isHandbackResult`, `TranscriptEntry`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `AgentLifecycleEvent`, `HookStateData`, `RecoveredChildProof`.
- `.claude/hooks/tests/harness/ledger-harness.ts` header and `.claude/hooks/AREA.md` for the test conventions this repo pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these):

- NEW `.claude/hooks/infrastructure/absent-child-proof.ts` — the moved `proveAbsentChildTerminal` plus `rejudgeSuspendedWorkerStop`. Import from `../infrastructure/hook-state-tracking`, `../infrastructure/hook-state-core`, `../infrastructure/effort-evidence` directly, not through the `hook-state.ts` barrel (the plan's D1 decision).
- EDIT `.claude/hooks/scripts/recheck-completion.ts` — delete the function and its comment; add the import. Keep `import type { AbsentChildJudgment } from '../infrastructure/hook-state-tracking';` and `import type { RecoveredChildProof } from '../infrastructure/hook-state-core';` as they are. If the deleted function was the only user of an import (`crypto`, `fs`, `path`, `inspectWorkerTranscript`, `isHandbackResult`, `resolveHandbackOffer`, `parseTranscriptLine`, `deriveSiblingAgentTranscriptPath`, `TranscriptEntry`, `buildForkEvidence` — check each), drop the now-unused specifier or specifier group only when nothing else in the file uses it.

Prerequisites: none (wave 1). Consumed output: wave-2 units import `rejudgeSuspendedWorkerStop` and `proveAbsentChildTerminal` from this module — the signatures above are the contract.

## 5. Do-not, reasons and exceptions

- Do not change the proof's logic, refusal strings or refusal order — recheck's existing tests pin them verbatim; the exception is a revised brief from A.
- Do not add a wrapper, adapter or second judge; one function, one module.
- Do not write or edit any test file. A planned test that is wrong or stays red is a mismatch returned to A with evidence.
- Do not edit `.claude/hooks/posttool/subagentstop-skill.ts`, `posttool-skill.ts`, `userprompt-controls.ts`, `hook-state-tracking.ts` or `hook-state-core.ts` — other units own them.
- Never run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Create `absent-child-proof.ts` with the moved function + comment and the new helper.
3. Edit `recheck-completion.ts`: delete the function + comment, add the import, prune imports that lose their last use.
4. Run the targeted commands in section 7; iterate until green.
5. Commit the unit's work as one commit on the detached HEAD (message names the moved proof), return.

Advisory size: 2 files, under ~12 turns.

## 7. Commands

Run each from the worktree root through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u1-c5 -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts -t 'c5-single-proof'` — must go green (it is red now: expects the new module).
- `akrogon run-check --name u1-recheck -- bun test --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts` — must stay fully green.
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck` — must pass.

## 8. Done-when, evidence and report

The new module exists with the moved proof and helper, recheck compiles and all three commands above are green. Commit on the detached HEAD, remove nothing else, then report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
