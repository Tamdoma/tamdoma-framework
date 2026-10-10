# Brief-2: stop by task id with confirmed termination (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/excluded-worker-stop-u2`

## 1. Goal

An excluded worker still running is stopped by its recorded task id and
termination is confirmed before close or any colliding write is allowed
again. Binding: D3 (resolve with `resolveDispatchByTaskId`, TaskStop that
id, confirm before recording), D4 (termination record
`{dispatch_id, task_id, stopped_at, confirmed: true}` in hook state), D7.
Proves criteria 2 and 3. The live proof run is done by A after this unit
lands; this unit delivers the code, the record, the guards, and
sandboxed tests proving the logic.

## 2. Numbered acceptance criteria

1. `stop-excluded-worker.ts` resolves a dispatch by task id through
   `resolveDispatchByTaskId` and refuses an unknown id with a message
   naming the id.
2. The termination record is written only after confirmation (no worker
   process, output log still across a poll window) and reads
   `{dispatch_id, task_id, stopped_at, confirmed: true}`.
3. `advance-phase.ts` refuses close while any excluded dispatch lacks a
   confirmed termination record, naming the unconfirmed dispatch.
4. `validate-orchestrator-work.ts` refuses a forked-caller write
   colliding with an unconfirmed excluded worker's output window until
   confirmation, then allows it.
5. Retired/terminated rows read as retired/terminated, never as accepted
   or passed.
6. One deliberate break (e.g. skip the confirmation gate) turns the
   criterion-3 test red.

New tests need no cited source. Do not change any existing assertion,
fixture, or recorded output; on conflict return a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
  (`resolveDispatchByTaskId`, `SkillDispatch.task_id`, window matchers)
- `.claude/hooks/infrastructure/hook-state-core.ts` (state shape, mutation)
- `.claude/hooks/posttool/posttool-taskstop-skill.ts` (TaskStop observes)
- `.claude/workflow/scripts/advance-phase.ts` (`pendingRefusals`)
- `.claude/hooks/validation/validate-orchestrator-work.ts` (declared
  window admission for forked callers)
- `.claude/workflow/scripts/select-mockup.ts` (CLI shape to mirror)
- Pattern to copy: `pendingRefusals` entries (named refusal strings).

## 4. Change list and needed interfaces

- New `.claude/workflow/scripts/stop-excluded-worker.ts`: CLI taking a
  task id (and handoff/window key), resolving the dispatch, printing the
  TaskStop instruction for the agent, polling for termination evidence,
  then writing the record. Exits nonzero on unknown id or unconfirmed
  termination.
- `hook-state-core.ts`: `ConfirmedTermination` type and
  `termination_records` field on `HookStateData`.
- `hook-state-tracking.ts`: `recordTermination`,
  `terminationBlocking(state)` helpers; reuse `resolveDispatchByTaskId`.
- `validate-orchestrator-work.ts`: colliding-write guard for forked
  callers against unconfirmed excluded windows (runs before the
  window-allow branch admits the write).
- `advance-phase.ts`: `pendingRefusals` gains the unconfirmed-termination
  refusal via `terminationBlocking`.
- New `.claude/hooks/tests/stop-excluded-worker.test.ts` proving
  resolve/refuse/confirm/record/guard logic sandboxed (stub the
  process-poll boundary; the real poll runs in A's live proof).
- Chunks landing first: none. Owned paths: the files above plus the new
  test. Shared test resource: none for this worker (A runs the live
  harness proof separately).

## 5. Do-not, reasons and exceptions

- Do not touch selection, dispatch admission, signal origin, retry, or
  spine paths; siblings own them. Exception: none.
- Do not stop by path scan or process-name guess; D3 requires the
  recorded lookup. Exception: none.
- Do not set `confirmed: true` before the confirmation poll passes.
  Exception: none.
- Do not perform a live harness run in this unit; A runs the one live
  proof to keep harness evidence single-sourced. Exception: none.
- Do not change scope or an interface on conflict; return a mismatch
  with evidence. Exception: a revised brief from A.
- Restated: no sibling paths, lookup-only stop, confirm before record,
  no live runs, mismatch on conflict unless A revises the brief.

## 6. Ordered steps

1. Read the read-first files; confirm the dispatch/task-id binding and
   the `pendingRefusals` shape (criteria 1-4).
2. Write the sandboxed test first; watch it fail (all criteria).
3. Add the core type plus tracking helpers (criterion 2).
4. Add the CLI with resolve, poll, and record (criteria 1-2).
5. Add the advance-phase and write guards (criteria 3-4).
6. Deliberate-break check, section 7 commands, surgical `checksums.json`
   update for touched pinned files only, then commit owned paths.

Advisory size: about 6 files, under 24 turns.

## 7. Commands

Gate before returning (run from the worktree):

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Iterate with:

```sh
bun test --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, the gate passes, checksums cover touched
pinned files, and only owned paths are committed. Paste command results.
Link criteria 2-3 to the test plus a note that A runs the live proof.
End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
