# Brief: effort-dispatch-guard

## What
A framework Skill dispatch is blocked before launch when it cannot run at its frontmatter pin. The blocking cases are:
- the running Claude Code session is below 2.1.280 or its version is unreadable
- `CLAUDE_CODE_EFFORT_LEVEL` differs from the pin
- a readable `maxEffortLevel` is lower than the pin
- a readable `availableModels` excludes the pinned model
- a batch slot's pin differs from its worker's pin
- the pin is missing

A preflight CLI prints the same inputs as a JSON report. It lists the env override, every readable cap and model list, the running and installed host version, and the sources it cannot read.

Every framework dispatch then gets one evidence record with the effective model, effort and host version. A fork's evidence comes from its transcript and the hook `effort.level`. An inline run's evidence comes from its main-transcript interval. A run that made no model request gets an explicit "no model request" record.

The evidence is checked before completion is accepted, on every terminal branch. This covers the SubagentStop, early-stop, TaskStop and killed-worker paths, and inline completion is deferred until its interval closes. A confirmed mismatch records a per-dispatch effort failure that blocks progression and new spawns until the dispatch is re-run. Missing evidence is recorded as "unverified", which is never a pass. A later reconciliation can upgrade it and apply the deferred progression once. The slot is released in every case. Nothing is added to the Read, Write or Bash hooks. (B)

## Why
Frontmatter effort is not always what runs. `CLAUDE_CODE_EFFORT_LEVEL` beats skill frontmatter, and `maxEffortLevel` or org caps clamp it, silently in background agents. `availableModels` can swap a skill or subagent onto another model. Opus 5.5 needs host 2.1.280, and an old session keeps running the old version.

Today the hooks record slot and worker identity but no model or effort (`pretool-skill.ts:112-125`). SubagentStop drops `effort` and `agent_transcript_path` (`subagentstop-skill.ts:34-38`). The early-stop hold keeps only the final text (`PendingSkillStop`, `hook-state-core.ts:115-121`). So nothing proves or enforces the effective tier.

## Done-criteria
1. Unit tests for `.claude/hooks/infrastructure/effort-guard.ts` cover each case below. Each case asserts the named result.
   - `CLAUDE_CODE_EFFORT_LEVEL=high` with pin medium → `effort-override-mismatch`.
   - `CLAUDE_CODE_EFFORT_LEVEL=medium` with pin medium → allow.
   - Readable cap `low` with pin medium → `effort-cap-below-pin`.
   - Readable cap `high` with pin medium → allow.
   - Cap equal to the pin → allow.
   - Two caps where the lowest is below the pin → block.
   - Running version `2.1.276` → `host-version-below-floor`.
   - Running version `2.1.280` → allow.
   - Running version `2.2.0` → allow.
   - Unreadable running version → `host-version-unknown`.
   - `transcript-host.test.ts`: the running version is read from the assistant entry holding this call's `tool_use_id`, filtered by `session_id`. Its cases are: (B)
     - Trailing metadata entries without `version` (`queue-operation`, `file-history-delta`, `frame-link`) after that entry → that entry's version. (B)
     - A resumed session with older entries at `2.1.276` and the current tool_use entry at `2.1.280` → `2.1.280`. (B)
     - The reverse (older `2.1.280`, current `2.1.276`) → `2.1.276`. (B)
     - No entry for this `tool_use_id`, with only historical version-bearing entries present → `unknown`. (B)
   - `availableModels: ["sonnet"]` with pin `claude-opus-5-5` → `model-not-available`.
   - An `availableModels` list that includes the pinned model → allow.
   - A managed `availableModels` that excludes the model while the user list includes it → block (the managed list applies alone).
   - Slot pin medium with worker pin low → `slot-worker-pin-mismatch`.
   - Missing `effort` → `effort-pin-missing`.
   - Unreadable sources (`--settings`, server-managed, org cap) → reported as `unknown` and never block.
2. `.claude/hooks/tests/pretool-skill.test.ts` runs the real hook process on fixture payloads. It asserts:
   - Exit 2 for an env-override mismatch, a lower cap in a fixture `.claude/settings.local.json`, a transcript whose current tool_use entry has `version: "2.1.276"`, and a slot handoff whose worker pin differs from the slot pin. (B)
   - Each exit-2 case appends an `effort-guard-decisions.jsonl` record with `decision: "block"`, the reason code and `slot_claimed: false`. (B)
   - When a slot dispatch is blocked, no `SlotDispatch` record remains in hook state.
   - Exit 0 for a matching pinned dispatch and for a non-framework skill.
3. `.claude/hooks/tests/subagent-stop-completion.test.ts` covers the completion paths below. Each run appends exactly one record to `specPath('orchestrator','effort-evidence.jsonl')`, and the slot is released in every case.
   - Fork with a complete matching child transcript → `status: "verified"`, no `effort_failures` entry, progression applied. (B)
   - Fork whose complete final response spans several assistant entries or text blocks, rendered differently from `last_assistant_message` → still `verified`. (B)
   - Fork whose transcript shows `effort: "low"` against pin medium → `status: "mismatch"`, an `effort_failures` entry for that `dispatch_id`, no progression. (B)
   - Fork whose transcript is missing, or still ends on `stop_reason: "tool_use"` after the wait (lagging) → `status: "unverified"`, an `effort_failures` entry, and a `deferred_progressions` entry. (B)
   - Killed worker with no log on disk → an evidence record is still persisted, the slot is released, and there is no progression. (B)
   - Valid log, ordinary verification gates pass, effort `mismatch` → no progression, and the ordinary gate resolution does not clear the effort failure. (B)
   - Early stop (SubagentStop before the forked receipt) → the evidence is kept through `holdPendingStop` / `drainPendingStop` and gives the same statuses.
   - TaskStop → the record is derived from the inferred subagent transcript path, or `unverified` when that file is absent.
4. Inline tests in `posttool-skill.test.ts` or a new `effort-evidence.test.ts`: (B)
   - PostToolUse(Skill) for an inline skill no longer calls `completeDispatch`. It stores a `pending_inline_completions` entry with the original context. (B)
   - An inline skill whose interval holds several tool round trips, with user-role `tool_result` records between `claude-opus-5-5` / medium assistant entries, closed by the next Skill tool_use → `verified`, and `completeDispatch` runs once. (B)
   - Running reconciliation a second time → no new record, and completion effects are not applied again. (B)
   - An interval closed by a real operator prompt (not a `tool_result` record) → reconciled at that boundary. (B)
   - A closed interval with zero assistant entries → `no-model-request`. (B)
   - A never-closed interval → stays pending. The reconcile CLI records `unverified` with `interval.end: null`, and no completion effects are applied. (B)
   - `lane: script` with assistant entries present → not `no-model-request`. (B)
5. Effort-failure tests: (B)
   - Two concurrent failures (two `dispatch_id`s) both block a new Skill spawn, and the block message lists both. (B)
   - An unrelated successful completion clears neither. (B)
   - Reconciling one to `verified` clears only that one. (B)
   - A re-run of the failed dispatch's skill and phase is allowed through. (B)
6. `bun .claude/hooks/scripts/effort-preflight.ts --transcript <fixture> --session-id <id> --tool-use-id <id>` prints JSON with `env_override`, `caps[]`, `available_models[]`, `unreadable_sources[]`, `running_version`, `installed_version` and `floor: "2.1.280"`. It exits 0. A test asserts those keys. Without an attributable tool_use entry, `running_version` is `"unknown"`. (B)
7. A reconcile CLI `bun .claude/hooks/scripts/effort-evidence-reconcile.ts` upgrades an `unverified` record to `verified` once the fixture transcript is complete. It appends a new record with `source: "cli-reconcile"`, the same `dispatch_id` and `supersedes` set to the earlier `record_id`, and never edits earlier lines. (B)
   - It runs in a fresh process after the hook's pending-stop state has been drained. It works only from the persisted `transcript_path`, `interval` and `expected`, then applies the deferred progression once. (B)
   - When the skill's frontmatter changes after launch (pin medium → low), reconciliation still checks against the launch-time `expected` (medium). (B)
8. `bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live --receipts .temp/effort-dispatch-guard/runs.json` writes `.temp/effort-dispatch-guard/live-run.json` and exits 0. (B)
   - It shows one verified fork record. (B)
   - It shows three blocks, each matched to its run receipt by `session_id`. Each block needs a guard decision record with the expected reason and `slot_claimed: false`, a host `tool_result` with `is_error: true` naming that reason, and no `SlotDispatch` for that session. (B)
   - A captured raw input containing an override does not count as a block. (B)
9. `bun run hooks:verify`, `bun run hooks:typecheck` and `bun run lint` pass. `hook-runtime-overhead.test.ts` and `enforcement-parity.test.ts` stay green. `.claude/settings.json` gains no new Read, Write or Bash hook entry.
