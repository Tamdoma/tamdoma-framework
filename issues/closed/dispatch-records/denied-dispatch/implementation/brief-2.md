# Sub-brief U2 — admission wiring (declared-output-window, pretool-skill)

## 1. Goal

Wire the denied-dispatch reconcile into pretool admission, plan D1+D8:
carry `caller_agent_id`/`caller_transcript_path` from the pretool event to
the dispatch record, and run `reconcileDeniedDispatches` next to
`reconcilePendingInline` in `runAdmission` and in `main()`'s non-framework
early-allow path.

## 2. Numbered acceptance criteria

1. `DispatchIdentityInput` gains `callerAgentId?: string` and
   `callerTranscriptPath?: string`; `openDeclaredOutputAuthority` forwards
   them into the `DispatchIdentity` object as `caller_agent_id` and
   `caller_transcript_path`.
2. `runAdmission` computes `transcriptPath` (the existing host-version-floor
   local, moved up) and `agentId` (`firstString`-style raw.agent_id/agentId,
   or `stdinResult.data.agentId` if simpler) before the reconcile calls.
3. `runAdmission` calls
   `reconcileDeniedDispatches(sessionId, { transcriptPath, agentId })`
   immediately beside `reconcilePendingInline` at its top, before the
   effort guard, slot claim, enforcement and declared-output window. Skipped
   when `sessionId === null`.
4. `main()`'s non-framework early-allow path calls the same reconcile beside
   its existing `reconcilePendingInline` call, with the same input fields.
5. The spawned denial tests pass: re-dispatch after a stamped denial is
   admitted, the claim and window release, and `caller_agent_id` lands on
   the record.

## 3. Read-first

- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u2/.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` order, `main()`.
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u2/.claude/hooks/pretool/declared-output-window.ts` — `DispatchIdentityInput`, `openDeclaredOutputAuthority`.
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u2/.claude/hooks/infrastructure/hook-state-tracking.ts` — `reconcileDeniedDispatches`, `DispatchIdentity` (U1 landed these).
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u2/.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` exposes `agentId`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- `declared-output-window.ts`: `DispatchIdentityInput.callerAgentId?: string`,
  `callerTranscriptPath?: string`; forward as `caller_agent_id` /
  `caller_transcript_path` in the dispatch identity object.
- `pretool-skill.ts`:
  - import `reconcileDeniedDispatches` in the hook-state import block.
  - in `runAdmission`, hoist `transcriptPath` (currently computed inside
    the host-version block) and `agentId` before the reconcile;
    `agentId` from `raw.agent_id ?? raw.agentId` strings (or reuse
    `stdinResult.data.agentId` via `input`). Add the reconcile call right
    after `reconcilePendingInline`.
  - same reconcile beside `reconcilePendingInline` in `main()`'s
    non-framework allow path (use the same raw-field derivation and the
    call's own transcript_path; keep `deliverCompletionNotices` order).
  - pass `callerAgentId`/`callerTranscriptPath` in the
    `openDeclaredOutputAuthority` identity argument.

Prerequisite: U1's exports (landed). You own exactly the two files above;
the tracking/core/failure/taskstop files and `advance-phase.ts` are other
units' — do not touch them. Shared test resource: none (spawned fixture
tests only).

## 5. Do-not

- Do not write or edit test files; a red planned test is a mismatch back.
- Do not reorder `reconcilePendingInline` or change enforcement order
  beyond adding the reconcile call (design places it at admission top).
- Do not gate the reconcile on skill-known or handoff presence beyond what
  `reconcilePendingInline` already does — it runs at every admission the
  session can be read for (design: "at the next pretool admission").
- Interfaces are plan-locked; a needed change returns a mismatch.

## 6. Ordered steps

1. `declared-output-window.ts`: two input fields + forwarding.
2. `pretool-skill.ts`: import; hoist `transcriptPath`/`agentId` in
   `runAdmission`; add both reconcile call sites; pass caller fields at the
   `openDeclaredOutputAuthority` call.
3. Run the commands below; fix failures inside your two files.

~2 files, under 15 turns.

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/denied-dispatch-u2
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun run hooks:typecheck
bun test --timeout=120000 ./.claude/hooks/tests/slot-dispatch.test.ts
bun test --timeout=120000 ./.claude/hooks/tests/pretool-skill.test.ts
```

Keep output through `akrogon run-check --name u2-<label> -- <cmd>`.

## 8. Done-when, evidence, report

The three spawned denial tests in slot-dispatch.test.ts are green
(re-dispatch, cap, nested) and both files typecheck. Commit only your two
files. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <or none>
