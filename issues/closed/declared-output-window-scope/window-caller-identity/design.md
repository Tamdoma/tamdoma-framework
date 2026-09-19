# Design: window-caller-identity

## Binding decisions, verbatim

### Window admission rule (issues/chart/declared-output-window-scope/forks/window-admission.md)
Q1 · Who may write inside a live declared-output window?
Operator 2026-09-19: "let's do it" accepting the recommended A.
A window admits a write only when the hook input carries an agent_id; main-session writes into skill output trees are always refused. The leaf starts with a live CLI capture proving forked worker writes carry the id. Foreclosed: per-unit path windows (B), leaving the rule as is (C).

### Carried locks
- Chart output-path-guards, impeccable-placement: the declared-output window grants only `log_path` and `outputs.deliverable_dir`; `run_root` grants nothing. This leaf does not change what a window covers, only who it admits.
- Chart batch-dispatch-lane R15: `deliverable_dir` is the skill parent dir and descendants stay covered.
- Leaf subagent-stop-completion: agent id binds to the dispatch on the forked receipt. Excluded here: matching the write's `agent_id` to its own dispatch record, because in `-p` mode the worker writes before the receipt binds (learnings/history/2026-09-18-forked-receipt-background-optional-taskstop-no-subagentstop.md).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or secrets are involved. Mandatory negative tests are the main-session-inside-window and worker-outside-window cases. The user-visible flow is the hook verdict itself; the end-to-end verification is the live capture in done-criterion 1, whose artifact is the committed fixture. Any host-behavior assumption needs a live capture before it becomes a matcher (LESSONS.md 2026-09-18).

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/hook-logger.ts` `readHookStdinJson` (line 152 area): add `agentId: string | null` and `agentType: string | null` from `raw.agent_id` / `raw.agent_type`.
- `.claude/hooks/validation/validate-orchestrator-work.ts` `validateWritePath` (306-317) and `formatBlockMessage` (247-258): thread the caller identity in; admit only `window && agentId`; message gains `caller=`.
- The PreToolUse entry that calls `validateOrchestratorWork` passes the parsed identity through.
- `.claude/hooks/tests/` new or extended test file for the four verdict cases plus the orchestrator-owned path case; fixtures under `.claude/hooks/tests/fixtures/`.
- Capture procedure: set `TAMDOMA_CAPTURE_HOOK_STDIN=1` (dispatch-costs.ts:16-21 writes `.temp/hook-capture/<event>-<id>.json`) in a scratch consumer, dispatch one forked skill, then perform one main-session Write; copy the two PreToolUse captures into fixtures. `captureHookStdin` is only wired into posttool events today, so the leaf adds the same capture call to the PreToolUse Write path or captures through a temporary hook, discarded after.

Literal interface:
```ts
interface HookStdin { sessionId: string | null; agentId: string | null; agentType: string | null; ... }
validateWritePath(filePath: string, caller: { agentId: string | null }): OrchestratorWorkResult
// block message: [tamdoma][BLOCK][orchestrator-write] ... path=<p> type=<t> windows=<list|none> caller=<main|agent_id> owning_route=none
```

Exclusions:
- No change to `declared-output-window.ts`, `windowCoversPath`, TTL, or completion hooks.
- No per-unit path authority.
- No change to Bash guard allow-lists (chart output-path-guards, bash-output-allowlist).

Dependencies: none. `bun test ./.claude/hooks/tests/<file>` with the `./` prefix (LESSONS.md 2026-09-13).
