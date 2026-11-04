# Report: receipt-one-write

## Changes

- `15f3470cb9` test: `.claude/hooks/tests/receipt-one-write.test.ts` (10 spawned-hook cases counting O_EXCL lock creates), `.claude/hooks/tests/harness/receipt-lock-count-preload.ts` (the counter).
- `c674fb3936` U1 `.claude/hooks/infrastructure/hook-state-tracking.ts`: extracted `bindDispatchAgentInState` (the whole bind rule verbatim), `releaseSlotDispatchInState`, `stampDispatchForkedInState`, `drainPendingStopInState`; the public functions keep their contracts as thin `mutateHookStateStrict` wrappers. Added `persistForkedSkillReceipt` running release → bind-or-unbound stamp → `forked` stamp → bound-only drain in one strict write, emitting the same `dispatch-bind-rejected` WARN after the mutation.
- `.claude/hooks/infrastructure/hook-state.ts`: exports for the two new functions and `ForkedReceiptWrite`.
- `e6ce226ac` U2 `.claude/hooks/posttool/posttool-skill.ts`: forked-receipt branch folds into `persistForkedSkillReceipt`; `bindPermitted` is computed under `withLeaseOwner` (lease lock stays outermost, admission proof unchanged), and the top-level slot release runs only when the receipt write will not cover it. Drain-outcome handling (`waitForForkComplete`, `completeDispatch`, `recordSuspendedStop`) unchanged.

## Criteria proof

Criterion 1 — one lock acquisition per receipt (all 8 outcomes + positional + drain):
`akrogon run-check --name receipt-one-write -- bun test --isolate ./.claude/hooks/tests/receipt-one-write.test.ts` → 10 pass, 0 fail on `e6ce226ac` (check log `implementation/check-receipt-one-write-1793649551009-4132916.log`). Red at base `15f3470cb9` (`check-receipt-one-write-1793649372508-4126396.log`, received 4/3/4/2/3/2/3/3/4). D6 case asserts 2 acquisitions: receipt write holding the drain, then `recordSuspendedStop` outside it.

Criterion 2 — end-state parity: record/slot/held-stop assertions inside the same file (bound keeps agent/task/pin; refusals keep `unbound_agent_id`/`unbound_task_id`, `forked: true`, held stop; slot released on every outcome). Plus existing coverage: `subagent-stop-completion.test.ts` 11 pass (check `check-receipt-suites-1793649512629-4130064.log`), `fork-terminal-stop.test.ts` 25 pass (check `check-fork-drain-1793649535383-4130939.log`), `slot-dispatch.test.ts` 40 pass (check `check-slot-dispatch-1793649543111-4131541.log`), `stop-excluded-worker.test.ts` 16 pass (check `check-stop-excluded-1793649547296-4132568.log`).

Criterion 3 — behavior around the write: held terminal completes (2c, fork-terminal-stop drain cases), suspended/superseded records `suspended_stop`, non-fork stamps `forked: false`, all green in the suites above; `posttool-skill.test.ts` 20 pass (check `check-posttool-skill-1793649552903-4133127.log`).

`akrogon verify` on `e6ce226ac777292d7afe410490db9573d43e1e61`: green (`verify leaf e6ce226ac777292d7afe410490db9573d43e1e61: green`).

## Base / head

- Base `AKROGON_BASE`: `a151e5e005bb731ae7f14b6076ff0f65aa5c606e` (refresh at pass start: already at origin/main, no rebase needed).
- Head: `e6ce226ac777292d7afe410490db9573d43e1e61`.

## Limitations

- Criterion 1's lock-order inside the write (release strictly before bind) is not externally observable; it holds by construction inside one mutation callback, recorded as a traced condition in plan.md.
- D6's `recordSuspendedStop` remains a second acquisition by design (outside the write, unchanged).

## Notes

- Condition reds shown in planning (release-on-refusal, unbound ids both refusal paths, drain-on-refusal) pass green on the head.
- `bindDispatchAgentInState` is exported for leaf `lost-receipt-replay`'s recheck path; `recheck-completion.ts` itself untouched per exclusion.
