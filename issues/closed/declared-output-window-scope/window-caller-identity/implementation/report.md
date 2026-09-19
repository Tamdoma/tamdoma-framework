# Implementation report: window-caller-identity

Base: `2eb1853642f01131b633efaa1c8d46a9b0d9360c` (`add issues`)
Head: `f2d68eccd` `window-caller-identity: require agent_id for declared-output window writes`

## Changed files and reasons

- `.claude/hooks/types/index.ts` — `HookStdinData` gains `agentId: string | null` and `agentType: string | null` (D1).
- `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData()` parses `agent_id`/`agentId` and `agent_type`/`agentType` via `firstString`; absent/empty/malformed → `null` (D1).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — new `WriteCaller`; `validateWritePath` admits a skill-output Write only when `caller.agentId` is a non-empty string AND `matchDeclaredOutputWindow` matches (D2); `formatBlockMessage` emits `caller` in meta and `caller=<main|agent_id>` in the message (D3); header comment updated.
- `.claude/hooks/index.ts` — `captureHookStdin('pretool-write', stdinResult.data.raw)` after the stdin-ok guard (D4); `preWriteValidation` context gains `caller`; stdin branch passes `{ agentId: stdinResult.data.agentId }` (D2/D4).
- `.claude/hooks/tests/declared-output-window.test.ts` — `runWriteLane` `agentId` option; in-window allow assertions pass an id; baseline block message gains `caller=main`; new caller-matrix verdict test and fixture parse test (D6, D7).
- `.claude/hooks/tests/fixtures/window-caller-identity/{worker-print,worker-interactive,main-print,main-interactive}.json` — verbatim captured PreToolUse Write stdin, `tool_input.content` stripped (done-criterion 1).
- `.claude/hooks/checksums.json` — regenerated last (D8).

## Live capture (done-criterion 1)

Evidence: `implementation/live-run.md` (this leaf folder). Consumer `.temp/live-consumer/` in the worktree, hooks invoked via absolute `bun` commands. Result: forked worker Write stdin carries `agent_id` in print (`aca62a587d02e3675`) and interactive (`ac4151387db34ef94`) modes; main-session Write stdin has no `agent_id` in either mode. Halt gate passed; the rule shipped.

## Commands run

- `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — 2 new tests red before code, 28 pass after.
- `bun run hooks:typecheck` — pass.
- `bun run hooks:selftest` — 1540 pass, 0 fail (full suite, run by B).
- `AKROGON_BASE=2eb1853642f01131b633efaa1c8d46a9b0d9360c bun run hooks:parity` — 17 pass.
- `bun run contracts:verify` — ok (pre-existing warnings in `test-audit-backlink-portfolio` fixtures only).
- `bun .claude/hooks/scripts/generate-checksums.ts` — 218 checksums, run after the last hook edit.

## Worker returns

- Brief-1 (capture wire + live capture): wire landed (+3 lines in `index.ts`), four fixtures, `live-run.md`; parity/contracts/typecheck pass. Noted: a handoff `log_path` without `YYYY-MM-DD-` prefix is blocked by the existing spec-path lane (worker HALTed after its deliverable Write; capture still fired); first print run needed a forced Write-tool prompt because the model used Bash.
- Brief-2 (identity + admission + tests): all six criteria green; checksums regenerated last.

## Known limitations

- Admission checks `agent_id` presence only, never equality with the dispatch's bound id (locked exclusion: `-p` workers write before the receipt binds).
- Manual `bun .claude/hooks/index.ts <path> <content>` invocation has no stdin, so caller defaults to main — fail-closed, intended.

## Unverified criteria

None.
