# Brief 4 (repair round 1): subagent-stop-completion — live run evidence + nit repairs

## 1. Goal

Repair review findings F1 (blocking), F2, F3 from `issues/open/batch-slot-pool/subagent-stop-completion/review-B.md`. F1: perform the design-mandated live run — a scratch consumer project, real `claude` 2.1.276 session, real forked Skill dispatch, captured PreToolUse/PostToolUse/SubagentStop payloads as artifacts, one induced launch failure, one short-deadline TaskStop — and turn the recorded payloads into test fixtures. F2: held-stop drain needs a `session_id` fallback. F3: notification dedup suppresses repeat notifications.

## 2. Numbered acceptance criteria

1. Env-gated stdin capture: a helper (extend `posttool/dispatch-costs.ts` or a sibling) writing the raw hook stdin JSON to `.temp/hook-capture/<event>-<id>.json` when `TAMDOMA_CAPTURE_HOOK_STDIN=1`, called from `pretool-skill.ts`, `posttool-skill.ts`, `subagentstop-skill.ts`, `posttool-failure-skill.ts`. Off by default; no behavior change when unset.
2. Live run artifacts under the leaf's `implementation/live-run/` (registered checkout): the captured payload JSONs plus `live-run.md` recording exact commands, the consumer layout, which host events fired (names verbatim), and outcomes. Evidence must show: (a) forked receipt kept the window open and SubagentStop completed the dispatch; (b) a launch failure — record which event the host actually fires (if `PostToolUseFailure` does not exist/fire, that is a mismatch: return it, do not silently pick another event); (c) a TaskStop on a running fork → SubagentStop → dispatch completed.
3. Recorded payloads become fixtures: `.claude/hooks/tests/fixtures/subagent-stop-completion/*.json` (real captured payloads, secrets-free) plus test case(s) in `subagent-stop-completion.test.ts` replaying them through the spawned hooks and asserting the same state transitions as the synthetic cases.
4. F2: in `posttool-skill.ts`, when `hookData.sessionId` is null, fall back to the bound dispatch's `session_id` for `drainPendingStop`.
5. F3: `clearPendingNoticeForLog` returns `drained` only when the notice was consumed by the drain path, not when `notice_pending` was cleared by an earlier notification — e.g. distinguish via a `notice_emitted` marker or equivalent; a second `<task-notification>` for the same log path still emits.
6. `bun run hooks:selftest` green; `bun run hooks:typecheck` clean; checksums regenerated after the last hook-tree write.

## 3. Read-first list

- `issues/open/batch-slot-pool/subagent-stop-completion/review-B.md` — findings F1-F3 verbatim.
- `issues/open/batch-slot-pool/subagent-stop-completion/design.md` — "Interpretation" paragraph: the live-run contract is binding.
- `.claude/hooks/posttool/dispatch-costs.ts` — existing env-gated capture pattern to mirror.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — fixture skills/handoffs shapes (`writeHandoff`, `adapterHandoff` in `declared-output-window.test.ts`) for the consumer skill.
- `.claude/hooks/tests/declared-output-window.test.ts` — what a minimal consumer needs: `.claude/skills/<name>/SKILL.md`, `.spec/config.md` from `.claude/workflow/.spec-template/config.md`, `.claude/schemas/operator-invariant.schema.yaml`, a handoff JSON.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `clearPendingNoticeForLog`/`drainCompletionNotices` for F3.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/posttool/dispatch-costs.ts` (or new small module) — `captureHookStdin(event: string, raw: Record<string, unknown>)`, env-gated; wire one call into each of the four hook entry files.
- `.claude/hooks/posttool/posttool-skill.ts` — F2 fallback: `const sessionId = hookData.sessionId ?? resolveDispatchByWindowKey(windowKey)?.session_id ?? null` (or equivalent) before `drainPendingStop`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — F3: track emission (e.g. `notice_emitted: true` set by whichever path emits; `drained` only when that marker exists).
- `.claude/hooks/infrastructure/hook-state-core.ts` — add the marker field to `SkillDispatch` if used.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` + `tests/fixtures/subagent-stop-completion/` — replay fixtures.
- `.claude/hooks/checksums.json` — regenerate last.
- Scratch consumer at `.temp/live-consumer/` (gitignored): `.claude/settings.json` with hook commands pointing at ABSOLUTE worktree hook paths, `.claude/skills/test-live-batch/SKILL.md` (`context: fork`, `background: true`, `agent: general-purpose`, minimal `allowed-tools`, inputs manifest matching the handoff), `.spec/config.md`, required schemas, a handoff JSON.

Live run shape (adapt as needed, record actuals):
```bash
cd .temp/live-consumer
TAMDOMA_CAPTURE_HOOK_STDIN=1 TAMDOMA_CAPTURE_SKILL_RESPONSE=1 \
  claude -p "Invoke the Skill tool with skill \"test-live-batch\" and args \"<handoff path>\". Then stop." \
  --dangerously-skip-permissions
```
The worker skill body should instruct a short observable task (write its log, return). For TaskStop: prompt the session to dispatch then TaskStop the task. For launch failure: a variant that fails before an agent exists (e.g. bad `agent:` type or a failing `!` line) — observe and record which hook event the host fires.

## 5. Do-not, reasons and exceptions

- No mocks of the host — the live run is the evidence; fixtures must be real captured payloads.
- If `PostToolUseFailure` never fires on a real launch failure, return a mismatch naming the observed event — do not rewire settings.json yourself.
- Do not weaken any criterion or existing test to pass.
- Do not commit — B commits after review of the repair.
- Do not write into the worktree's `issues/` tree; artifacts go to the registered checkout path given above (B will copy them) — actually: write live-run artifacts to `.temp/live-run-artifacts/` in the worktree and B moves them.
- Keep the consumer out of git (`.temp/` is ignored); no secrets in fixtures — redact anything session-specific that looks sensitive (paths are fine).

Restated: real host only, report a mismatch if the failure event differs, never weaken tests, no commits, artifacts under `.temp/`, no secrets.

## 6. Ordered steps

1. Criterion 1 capture helper + wiring; typecheck.
2. Build the consumer; iterate until `claude -p` dispatch works end-to-end (pretool allows, fork launches, SubagentStop completes — check `.temp/hook-capture/` and `.spec/orchestrator/.hook-state.json` in the consumer).
3. Run the launch-failure variant; record the fired event name(s).
4. Run the TaskStop variant; record stop→completion.
5. Copy payloads to fixtures; add replay test(s); F2 + F3 code fixes.
6. Regenerate checksums; run section-7 commands; write `.temp/live-run-artifacts/` (payloads + draft live-run.md) and your report.

Advisory size: ~8 files plus consumer scratch, under 60 turns (live runs are slow — budget for them).

## 7. Commands

```bash
AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/userprompt-controls.test.ts
bun run hooks:typecheck
bun run hooks:selftest
```

## 8. Done-when, evidence and report

Live-run artifacts exist with real captured payloads proving (a) stop-completion, (b) the launch-failure event name, (c) TaskStop→completion; fixtures replay green; F2/F3 fixed; full suite green; checksums current.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
