# Implementation brief: terminal-skill-return

## 1. Goal

Remove the async-launch branch from the Skill post-hook so every Skill `tool_response` is terminal: window closes, killed-run check, gates, progression and halt handling all run. Plan decisions D1-D4.

## 2. Acceptance criteria

1. `grep -n 'isAsyncSkillLaunch\|async_launched\|agent-launch-deferred' .claude/hooks/posttool/posttool-skill.ts` prints nothing.
2. A test posts a Skill `tool_response` with `isAsync: true` and `status: 'async_launched'` and asserts the declared-output window is closed and no `pending_log_reads` entry was created by the post-hook.
3. Existing terminal-return tests (DONE, failed, HALT, empty) still pass unchanged.
4. `bun run hooks:selftest`, `bun run hooks:typecheck` and `bun run hooks:parity` exit 0.

## 3. Read-first

- `issues/open/skill-return-lifecycle/terminal-skill-return/plan.md` (in the registered checkout, not this worktree)
- `.claude/hooks/posttool/posttool-skill.ts` — helper at :418-423, branch at :492-503
- `.claude/hooks/tests/declared-output-window.test.ts` — fixture at :710; helpers `writeAdapterHandoff`, `adapterHandoff`, `authority`, `readState`, `runPosttool`
- `.claude/hooks/tests/posttool-skill.test.ts` — fixture at :126; helpers `runHook`, `openWindow`, `pendingPaths`, `windowOpen`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `setPendingLogRead`, `clearPendingLogRead`, `DECLARED_OUTPUT_WINDOW_TTL_MS`
- `.claude/hooks/infrastructure/hook-logger.ts:145-150` — an object `tool_response` is JSON-stringified into `toolOutput`
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/posttool/posttool-skill.ts`: delete `isAsyncSkillLaunch` (lines 418-423) and the `if (isAsyncSkillLaunch(hookData.raw)) { ... drainAndExitAllow(); }` block (lines 492-503). Nothing replaces them; execution falls through to `closeSkillDeclaredOutputWindow(argsPath)`.
- `.claude/hooks/tests/declared-output-window.test.ts`: replace the test at :710. Keep the same spawn shape (`tool_response: { isAsync: true, status: 'async_launched', agentId: 'fixture' }`, `writeAdapterHandoff(adapterHandoff(), HANDOFF_PATH)`, `openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority('async-launch'))`). New assertions: exit 0; `readState().active_declared_output_windows?.[normalizePath(HANDOFF_PATH)]` is `undefined`; `readState().pending_log_reads` is empty or `undefined`.
- `.claude/hooks/tests/posttool-skill.test.ts`: update the test at :126 (`async receipt sets the pending entry and keeps the window open`) to assert the terminal outcome: exit 0, `pendingPaths()` equals `[]`, `windowOpen()` is `false`, stdout contains `pending-log-cleared-missing` and does not contain `agent-launch-deferred`. Rename it to describe the terminal behavior (e.g. `async receipt is processed as a terminal return`).

Mechanism: the async receipt carries no `tool_output` string and the declared log is never written, so after the branch is gone the hook takes the existing killed-run path (`clearKilledSkillRun`), which clears pending entries for both candidate paths and emits `pending-log-cleared-missing`.

## 5. Do-not, reasons and exceptions

- Do not touch `DECLARED_OUTPUT_WINDOW_TTL_MS`, `reconcilePendingLogReads`, `setPendingLogRead`, `clearPendingLogRead`, pretool-skill, or pending-log semantics on terminal returns — design exclusions; the TTL stays as backstop.
- Do not add a completion path for async Skill receipts — foreclosed by the locked design.
- Do not edit any other test or hook file — scope is the three files above.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because the design pins the TTL and pending-log semantics, and scope is fixed; the only escape is a revised brief from B.

## 6. Ordered steps

Advisory size: 3 files, under ~15 turns.

1. `declared-output-window.test.ts` — rewrite the :710 test per section 4 (criterion 2). Run `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts`; the new test must FAIL (red evidence: window still open under current code).
2. `posttool-skill.test.ts` — update the :126 test per section 4 (criteria 2, 3). Run `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts`; the updated test must FAIL (red evidence).
3. `posttool-skill.ts` — delete the helper and branch (criterion 1). Re-run both test files; all green.
4. Run the section-7 command.

## 7. Commands

```bash
AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 && bun run hooks:parity && bun run contracts:verify
```

Targeted test runs use `bun test --isolate ./.claude/hooks/tests/<file>` — the `./` prefix is required or bun matches zero tests green.

## 8. Done-when, evidence and report

All four acceptance criteria verified with pasted command output: the grep printing nothing, both test files green, and the section-7 command exiting 0. Red-then-green evidence for the two rewritten tests included.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
