# Window admission rule

## Question

### Q1 · Who may write inside a live declared-output window?

Today any Write whose path sits under a live window's `deliverable_dir` is admitted, whoever issues it. Seed #32 saw the orchestrator write `core-pages/services.md` because a worker's window still covered the directory. Closing windows on SubagentStop (#30) narrows the time, not the rule.

### Carries
- Lock (chart output-path-guards, impeccable-placement): the window grants only `log_path` and `outputs.deliverable_dir`; `run_root` grants nothing.
- Lock (chart batch-dispatch-lane, R15): `deliverable_dir` is the skill's parent dir and the skill mints its run directory beneath it, so descendants must stay covered for the worker.
- Related: `subagent-stop-completion` binds `agent_id` to the dispatch on the forked receipt.

## Findings
- `validate-orchestrator-work.ts:306-317` admits on `matchDeclaredOutputWindow` alone; `hook-logger.ts:152` parses only `session_id` from hook stdin, no agent fields.
- Host (better-than-training, https://code.claude.com/docs/en/agent-sdk/hooks, read 2026-09-19): "`agent_id` and `agent_type` are populated when the hook fires inside a subagent"; absent for main-session calls. Not yet captured live from the CLI in this repo: `captureHookStdin` (dispatch-costs.ts:18) already looks for `raw.agent_id`, but no capture exists under `.temp/hook-capture`.
- Timing (learnings/history/2026-09-18-forked-receipt-...md): in `-p` mode the worker can act before the receipt binds its agent id, so matching a write to its own dispatch by id cannot be required at write time; presence of any agent id can.
- Batch handoffs carry per-unit `output_path` (make-batch-handoffs.sh:106,140); direct handoffs carry only `deliverable_dir`.

## Taken
Operator 2026-09-19: "let's do it" accepting the recommended A.
A window admits a write only when the hook input carries an agent_id; main-session writes into skill output trees are always refused. The leaf starts with a live CLI capture proving forked worker writes carry the id. Foreclosed: per-unit path windows (B), leaving the rule as is (C).
