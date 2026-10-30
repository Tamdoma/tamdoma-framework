# Sub-brief R1 (check.fix F3 support): thread batch-launch seams through runBatchPhase and runDesignPhase

## 1. Goal

Expose the existing `BatchChunkSeams` injection point on `runBatchPhase` and
`runDesignPhase` so a caller can drive the design lane with stubbed launches
(no model sessions). This is the only product change; A writes the criterion
test on top.

## 2. Numbered acceptance criteria

1. `runBatchPhase` (`.claude/workflow/scripts/run-satellite-live-replay.ts` ~:819)
   gains a trailing optional parameter `seams?: BatchChunkSeams` after
   `beforeAdvance`, threaded as the last argument into its `runBatchChunk`
   call (~:856) and its `runBatchRecovery` call (~:867).
2. `runBatchRecovery` (~:759) gains a trailing optional parameter
   `seams?: BatchChunkSeams` threaded into its `runBatchChunk` call (~:769).
   `runBatchChunk` already defaults `seams` itself — pass it straight through
   (`undefined` keeps every default); do not redeclare defaults.
3. `runDesignPhase` (~:995) gains a trailing optional parameter
   `seams?: BatchChunkSeams` threaded into (a) its `runBatchPhase` call
   (~:1120, after the `beforeAdvance` closure) and (b) its `runWave`
   definition so `runWave` passes `seams` into `runBatchChunk` (~:1049) and
   `runBatchRecovery` (~:1059) — keep `runWave`'s signature unchanged; capture
   the parameter.
4. Every existing caller compiles unchanged: the three `runBatchPhase` call
   sites and every `runDesignPhase` call site pass no `seams`.
5. `bun run hooks:typecheck` is clean.
6. `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`
   and `bun test --isolate ./.claude/hooks/tests/record-design-step-timing.test.ts`
   are green (behavior unchanged under default seams).

## 3. Read-first list

- `.claude/workflow/scripts/run-satellite-live-replay.ts` —
  `BatchChunkSeams` (:652), `runBatchChunk` (:662), `runBatchRecovery` (:759),
  `runBatchPhase` (:819), `runDesignPhase` (:995) and its `runWave` (~:1042).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/run-satellite-live-replay.ts` only.
Shared test resource: none — do not run or edit test files beyond the two
verification commands above.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or red returns a
  mismatch.
- Do not change `runBatchChunk`'s own signature or its default `seams`
  object — the defaults already exist there; duplicating them drifts.
- Do not reorder `beforeAdvance?.()` or `advanceChecked` — the ordering this
  seams work exists to prove stays exactly as landed.
- An interface conflict is a mismatch to return, never a scope change.

## 6. Ordered steps

0. `bun install --frozen-lockfile --backend=copyfile` in this worktree.
1. Add the three parameters and thread them (smallest diff).
2. Typecheck, then the two verification test runs.
3. Commit with a `fix(phase-leave-retention):` message.

Advisory size: 1 file, ~8 turns.

## 7. Commands

```
bun run hooks:typecheck
bun test --isolate ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts
bun test --isolate ./.claude/hooks/tests/record-design-step-timing.test.ts
```
Keep output only via `akrogon run-check --name <label> -- <cmd>` and cite the
`check <label>:` line.

## 8. Done-when, evidence and report

Typecheck clean and both test files green on this worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
