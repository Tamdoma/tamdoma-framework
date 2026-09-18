# Review B: subagent-stop-completion

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Reviewed head: `b6409209f` (branch `subagent-stop-completion`)

## Verification evidence

- `bun run hooks:selftest` — 1454 pass / 0 fail (includes new `subagent-stop-completion.test.ts`, 11 cases).
- `bun run hooks:parity` — 13 pass / 0 fail. `bun run contracts:verify` — ok (pre-existing warns). `bun run hooks:typecheck` — clean.
- Diff inspected in full: state layer, pretool identity, `skill-completion.ts` extraction, receipt branch, both new hooks, settings.json, userprompt drain/dedup, parallel.md deadline, tests, checksums regenerated last.
- AREA.md check: `.claude/hooks/AREA.md` names no per-file posttool entries; nothing in the diff breaks its listed paths. No AREA.md in the diff.

## Criteria sweep

1. Dispatch identity recorded atomically with the window — met (D1, `openDeclaredOutputWindow` single mutation).
2. Forked receipt binds `agentId`, window stays open, sync path unchanged — met (2a, 2i green; extraction is verbatim).
3. SubagentStop resolves `(session_id, agent_id)`, closes only its window, foreign id does nothing — met (2b, 2e).
4. Reversed order held/drained, idempotent claim — met (2c, 2d).
5. Log contract is success authority; evidence vetoes — met (2f, 2g).
6. Launch failure before agent — implemented via `PostToolUseFailure`, spawn-tested (2h), but the host event is unmeasured; see F1.
7. Round deadline contract in parallel.md — doc landed, but "the real fork stopped" was never exercised; see F1.
8. One operator line per run — queued notice + drain + dedup implemented and tested (3a, 3b).
9. Test coverage + parity/contracts — met.

## Findings

### F1 — Fix: mandated live run not performed (criteria 6, 7; design interpretation)

The design states verification is "hook tests plus one live run (B: including a launch failure and a short-deadline TaskStop) in a scratch consumer capturing real PreToolUse, PostToolUse and SubagentStop payloads as artifacts... the live run is the evidence." Criterion 6 requires "PostToolUseFailure or the measured equivalent terminal event" and criterion 7 requires "the real fork stopped, terminal cleanup observed before grant expiry." Neither was run: the report lists them unverified, and the implementation assumes the `PostToolUseFailure` event name and payload shape. If the host fires a different event, launch failures silently leak windows — the same class of bug this leaf exists to fix. Claude Code 2.1.276 is installed (`claude --version` works), so the run is agent-runnable: scratch consumer dir, a `context: fork`/`background: true` skill, `claude -p` session, capture payloads (e.g. `TAMDOMA_CAPTURE_SKILL_RESPONSE=1` plus a capture line in the new hooks or a debug settings entry), one induced launch failure, one short-deadline TaskStop. Artifacts become fixtures per the design.

### F2 — Nit: held-stop drain depends on PostToolUse `session_id`

`posttool-skill.ts` drains `pending_skill_stops` only when `hookData.sessionId` is non-null; the dispatch record's own `session_id` (written at pretool) is available via `resolveDispatchByWindowKey` but unused as a fallback. If a PostToolUse payload ever lacks `session_id`, a held stop leaks to TTL and completion never runs. One-line fallback; not a defect under observed payloads.

### F3 — Nit: notification dedup suppresses a repeat notification for the same log path

`clearPendingNoticeForLog` returns `drained` for any dispatch with a `notice_line` and no `notice_pending`, including one cleared by an earlier notification — a second `<task-notification>` for the same log path is then suppressed. Bounded and cosmetic; the brief-3 double-emit race it guards is likely unreachable anyway since the host delivers task-notifications after the stop hook runs.

## Verdict

`fix` — F1 blocks: criteria 6 and 7 carry mandatory live-run evidence that does not exist.
