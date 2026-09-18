# Review A: subagent-stop-completion

- Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` (AKROGON_BASE)
- Reviewed head: `b6409209f` (`subagent-stop-completion: per-worker Skill dispatch completion via SubagentStop`)
- Debate artifacts: none (`debate: no`; none expected)

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` → 11 pass, 0 fail (all criterion-9 cases: forked receipt, sibling isolation, reversed order, duplicated stop, foreign agent + TTL prune, killed run, residue/HALT veto, launch failure, sync path, notice drain, notification dedup).
- `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/hook-syntax.test.ts` → 56 pass, 0 fail; `testConfiguredHookScripts` passes with both new settings.json entries.
- `bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warns only).
- `bun run hooks:typecheck` → clean.
- `bun run hooks:selftest` → 1454 pass, 0 fail across 100 files.
- Checksums: re-ran `generate-checksums.ts`; only the `_generated` timestamp differs — all 216 file hashes current (D10 satisfied).
- AREA.md check: no AREA.md files in the reviewed diff; nothing to verify.
- Sync-path parity: `!skill` early exit preserved in `posttool-skill.ts` main; terminal block extracted verbatim into `skill-completion.ts`; `drainAndExitAllow()` tail unchanged.
- Window-key normalization: `normalizePath` in `declared-output-window.ts` is an import alias of `normalizeRepoRelative`, so open (`.spec/...`), close, and dispatch-resolve keys all agree. Verified live: `normalizeRepoRelative('/.spec/x')` → `.spec/x`.
- D1 atomicity: window + dispatch written in one `mutateHookStateStrict`; `preserveStrictOwnedState` extended for both new maps.
- D2 receipt branch: `{status:"forked", background:true, agentId}` binds, drains held stop, skips terminal path; every other shape falls through.
- D3 claim-first idempotency: `claimDispatch` inside the strict mutation; duplicated stop no-ops (test 2d).
- D4 stop hook: `(session_id, agent_id)` match; unbound/foreign stops held with TTL prune (test 2e); always exit 0.
- D5 failure hook: resolves by `tool_use_id` then normalized `args` window key; pre-agent → veto completion (test 2h); bound-agent → `failure_evidence` + defer.
- D6 pruning: `opened_at + TTL` unclaimed / `completed_at + TTL` claimed; `received_at + TTL` for held stops; session-keyed, no foreign sweep.
- D7 `parallel.md`: `round_started_at`, per-batch `task`, 45m deadline < 60m TTL, TaskStop step, pending-units rule, no TTL renewal.
- D8 notice: `notice_pending`/`notice_line` on agent-bound completions; `drainCompletionNotices` at top of `dispatchPrompt`, session-scoped, clears flag; task-notification dedups via `clearPendingNoticeForLog` (tests 3a/3b).
- Report claims verified against live runs; known limitations (60m mid-write cutoff, notification-before-stop double-emit) match the code.

## Findings

### Fix

None.

### Nits

- N1 — `failure_evidence` is recorded on bound-agent failure but never consumed; the stop path completes on `last_assistant_message` alone. The plan declares the field, so this is conformant, but it is dead state unless slot-pool-dispatch or a later leaf reads it.
- N2 — A killed background run (no log on disk) still emits `Batch <label> complete — log: <declared path>` pointing at a log that does not exist. Informational only; the unit correctly does not progress.
- N3 — Documented race: a `<task-notification>` arriving before the worker's SubagentStop double-emits the completion line (notification emits, then the queued notice drains). Bounded, listed in the report's known limitations.
- N4 — A self-healed dispatch (pretool write missing) has `skill: ''`; a pre-agent failure on it runs `completeDispatch` with an empty skill name, skipping gates and enqueuing git signals labeled `''`. Requires a failed pretool mutation plus a failure event — practically unreachable.

## Verdict

`nits` — all nine acceptance criteria verified with live evidence; no Fix-level defects.

## Re-check after check.fix (round 1)

- Prior reviewed head: `b6409209f`; repair head: `000290c69` (`subagent-stop-completion: live-run evidence, TaskStop completion hook, review F1-F3 repairs`).
- Scope: repair diff only.

### Repair verification evidence

- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` → 18 pass, 0 fail (7 new cases: live-a/a2/b/d fixture replays, taskstop-synth/unknown/space).
- `bun run hooks:selftest` → 1462 pass, 0 fail.
- `bun run hooks:parity` → 13 pass, 0 fail. `bun run contracts:verify` → ok (pre-existing warns). `bun run hooks:typecheck` → clean.
- Checksums: regenerated output differs only in entry ordering and `_generated`; all file→hash mappings identical.
- Live-run artifacts (`implementation/live-run/`): real captured payloads for runs a/a2/b/c/d plus `live-run.md`. Run-a measured a `-p` receipt with `status:"forked"` and no `background` field — the `asForkedReceipt` relaxation is evidence-driven, not speculative. Run-b confirms `PostToolUseFailure` verbatim with top-level `error`. Run-c measured the TaskStop leak (no SubagentStop in 2.1.276); run-d proves the new `PostToolUse` matcher `TaskStop` hook closes it (window closed, claimed/completed, no progression).
- B's F2 repaired: `sessionId` falls back to the dispatch record's `session_id`. B's F3 repaired: `notice_emitted` marker replaces notice_line-presence as the drained signal.
- `resolveDispatchByTaskId` is session-scoped (`session_id === ''` self-heal records match any session; foreign sessions excluded). Candidate extraction is broad but id-keyed; false positives require a literal agent/task id collision.
- `posttool-taskstop-skill.ts`: exit-0, first-match completes, `terminalEvidence: 'stopped by TaskStop'` hits the killed-run branch when no log exists and progresses on a complete log — correct.

### Earlier findings

- N1 (dead `failure_evidence`), N2 (misleading killed-run notice — now also emitted on the TaskStop path), N3 (pre-stop notification double-emit race), N4 (empty-skill self-heal) — all stand unchanged; none are defects.

### New findings

- N5 — `posttool-taskstop-skill.ts` extracts candidate ids via regex over arbitrary response text; safe only because agent/task ids are host-unique. Cosmetic robustness note, not a defect.
- N6 — A notification-cleared notice is not marked `notice_emitted`, so a second `<task-notification>` for the same log emits again. Requires duplicate notifications; cosmetic.
- N7 — `pretool-skill.ts` imports `captureHookStdin` from `../posttool/dispatch-costs` — cross-directory import for a debug util. Layering smell only.

### Re-check verdict

`nits` — repair satisfies the blocking finding with real measured evidence; no defect introduced by the repair.

## Merge evidence (slot A)

- Rebase target: `origin/main` `05d63de6a` (AKROGON_BASE refreshed to `05d63de6a9c0d34b23d13a106d6a851627241872`).
- Prior reviewed head: `000290c69`; resolved head: `3efb589c3` (two commits: `9017ffd5b`, `3efb589c3`).
- Conflicts: `.claude/hooks/infrastructure/hook-state.ts` (upstream `listDeclaredOutputWindowHandoffPaths` vs our dispatch-helper exports — kept both) and `.claude/hooks/checksums.json` (regenerated last against the rebased tree, amended into the repair commit).
- `git range-diff 3f7b9b6e..000290c69 origin/main..HEAD`: both commits apply cleanly; deltas confined to the checksums.json regeneration and the hook-state.ts export merge.
- Post-rebase checks on `3efb589c3`: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing warns), `hooks:selftest` 1458 pass / 0 fail (99 files — upstream removed one suite), `hooks:typecheck` clean.
