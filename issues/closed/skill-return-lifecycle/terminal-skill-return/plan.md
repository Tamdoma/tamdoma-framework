# Plan: terminal-skill-return

Debate off (`debate: 'no'`); synthesized directly from brief and locked design.

## Decisions

- **D1** — Delete `isAsyncSkillLaunch` (posttool-skill.ts:418-423) and the branch at :492-503 that sets a pending log read, emits `agent-launch-deferred`, and drains early. No replacement: every Skill `tool_response` falls through to `closeSkillDeclaredOutputWindow` and the existing terminal pipeline (killed-run check, `recordSkillLog`, gates, progression, halt).
- **D2** — In `declared-output-window.test.ts`, replace the test at :710 (`Skill async launch leaves the declared-output window open`) with one posting the same `tool_response` (`isAsync: true`, `status: 'async_launched'`) and asserting the window for `HANDOFF_PATH` is closed and `pending_log_reads` is empty.
- **D3** — In `posttool-skill.test.ts`, update the test at :126 (`async receipt sets the pending entry and keeps the window open`) to assert the terminal outcome: exit 0, `pendingPaths()` empty, `windowOpen()` false, stdout contains `pending-log-cleared-missing` and not `agent-launch-deferred`. The declared log is never written, so the receipt takes the killed-run path. This file is outside the design's owned-surfaces list but inside `hooks:selftest` scope; it asserts the deleted behavior and cannot stay. Noted for review.
- **D4** — Touch nothing else: `DECLARED_OUTPUT_WINDOW_TTL_MS` (hook-state-tracking.ts:19) stays as backstop; `reconcilePendingLogReads`, `setPendingLogRead`, pretool-skill window opening, and pending-log semantics on terminal returns are unchanged.

## Read-first

1. `issues/open/skill-return-lifecycle/terminal-skill-return/brief.md`
2. `issues/open/skill-return-lifecycle/terminal-skill-return/design.md`
3. `.claude/hooks/posttool/posttool-skill.ts` — helper at :418, branch at :492, terminal pipeline below it
4. `.claude/hooks/tests/declared-output-window.test.ts` — fixture at :710, helpers `writeAdapterHandoff`/`adapterHandoff`/`authority`/`readState`/`runPosttool`
5. `.claude/hooks/tests/posttool-skill.test.ts` — fixture at :126, helpers `runHook`/`openWindow`/`pendingPaths`
6. `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DECLARED_OUTPUT_WINDOW_TTL_MS`, `setPendingLogRead`, `clearPendingLogRead`, `reconcilePendingLogReads`
7. `.claude/hooks/infrastructure/hook-logger.ts` — `tool_response` object is JSON-stringified into `toolOutput` (:145-150), so an async receipt reaches `resolveSkillLogPath` with no `Log:` match and no log on disk → killed-run path

## Interfaces

- `closeDeclaredOutputWindow(normalizedHandoffPath)` — already called unconditionally after the branch; removing the branch makes it reachable for async receipts.
- `clearKilledSkillRun(resolvedLogPath, handoff)` — existing path that clears pending entries for both candidate paths and emits `pending-log-cleared-missing`; this is what an async receipt now hits.
- `readState().pending_log_reads` — `Record<string, PendingLogReadState> | undefined`; assert empty/undefined in the new fixture.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/hooks/posttool/posttool-skill.ts` | Delete `isAsyncSkillLaunch` and the `if (isAsyncSkillLaunch(hookData.raw))` block including the `agent-launch-deferred` emit | 1 |
| 2 | `.claude/hooks/tests/declared-output-window.test.ts` | Replace test at :710: same spawn with `tool_response: { isAsync: true, status: 'async_launched', agentId: 'fixture' }`; assert exit 0, window closed, `pending_log_reads` empty | 2 |
| 3 | `.claude/hooks/tests/posttool-skill.test.ts` | Update test at :126 to assert terminal outcome (pending empty, window closed, `pending-log-cleared-missing` emitted, no `agent-launch-deferred`) | 2, 3 |
| 4 | — | Run verification commands below | 3, 4 |

## Verification

```bash
grep -n 'isAsyncSkillLaunch\|async_launched\|agent-launch-deferred' .claude/hooks/posttool/posttool-skill.ts   # prints nothing
bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts
bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts
bun run hooks:selftest && bun run hooks:typecheck && bun run hooks:parity
```

Note: `bun test` paths need the `./` prefix or they match zero tests green (lesson 2026-09-13).

## Open limitation

A real async Skill receipt (none exists today — the Skill tool has no background mode) would be treated as a killed run: window closed, pending entries cleared, `pending-log-cleared-missing` emitted. Accepted per design; the 60-minute TTL remains the backstop for a single call longer than an hour.
