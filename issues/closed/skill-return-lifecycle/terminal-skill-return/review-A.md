# Review A — terminal-skill-return (check.review, initial)

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: 1865e8bd3a710f20a6ecdc0a2d3cce3b2ccf5507
Debate: off (no positions/rebuttal artifacts expected or present)

## Verification evidence

- Criterion 1: `grep -n 'isAsyncSkillLaunch\|async_launched\|agent-launch-deferred' .claude/hooks/posttool/posttool-skill.ts` prints nothing (exit 1).
- `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts`: 24 pass, 0 fail — includes the rewritten `Skill async launch receipt is processed as a terminal return`.
- `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts`: 3 pass, 0 fail — includes the rewritten `async receipt is processed as a terminal return`.
- `bun run hooks:selftest`: 1316 pass, 0 fail across 90 files.
- `bun run hooks:typecheck`: exit 0.
- `bun run hooks:parity`: 13 pass, 0 fail.
- `AKROGON_BASE=786aead6... bun run contracts:verify`: ok (pre-existing warns on unrelated test-audit fixtures).
- No AREA.md files in the diff; the area-path existence check is vacuous for this leaf.

## Findings

### Traced against plan/brief

- D1: `isAsyncSkillLaunch` helper and the `if (isAsyncSkillLaunch(hookData.raw))` block deleted verbatim; nothing replaces them. Execution falls through from `parseHandoff` to `closeSkillDeclaredOutputWindow(argsPath)` unconditionally, then the killed-run check. `setPendingLogRead` import still used at :54; `drainAndExitAllow` still used at :472/:480/:494/:514 — no dead imports.
- Async receipt path verified end to end: an object `tool_response` is JSON-stringified into `toolOutput` (hook-logger.ts:145-150), so `resolveSkillLogPath` gets no `Log:` match and no log exists on disk → `clearKilledSkillRun` clears pending entries for both candidate paths, emits `pending-log-cleared-missing`, exits allow. Matches plan D3 mechanism and the open-limitation note.
- D2: the :710 fixture keeps the same spawn shape (`isAsync: true`, `status: 'async_launched'`, `agentId: 'fixture'`) and now asserts exit 0, `active_declared_output_windows[HANDOFF_PATH]` undefined, and `pending_log_reads` empty/undefined. Asserts the new contract, not the deleted behavior.
- D3: the :126 fixture renamed to `async receipt is processed as a terminal return`; asserts `pendingPaths()` `[]`, `windowOpen()` false, stdout contains `pending-log-cleared-missing` and not `agent-launch-deferred`. File was outside design owned-surfaces but inside scope per plan; the change is required because it asserted deleted behavior.
- D4: `DECLARED_OUTPUT_WINDOW_TTL_MS`, `reconcilePendingLogReads`, `setPendingLogRead`, `clearPendingLogRead`, pretool-skill untouched — confirmed by the 3-file diff stat.
- Tests exercise real spawned hook processes and real state files; no mocks of the unit under test, no prose-wording assertions beyond fixed emit names that run literally.

### Nits

None.

## Verdict

ready — all four acceptance criteria verified by command output and traced code; no Fix findings.

## Merge evidence (slot A)

Rebase onto origin/main 786aead6e0516fe5179605fb257bfde36dfab394: already up to date, no conflicts. Post-rebase checks: `bun run hooks:parity` 13 pass / 0 fail; `bun run contracts:verify` ok (pre-existing warns on unrelated test-audit fixtures); `bun run hooks:selftest` 1316 pass / 0 fail.
