# Design: effort-dispatch-guard

## Binding decisions, verbatim

From `forks/effort-enforcement.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3a"

- N2-A: preflight reports env overrides and readable caps. Pre-dispatch blocks a skill when an effort override differs from its pin or a known cap is lower than its pin; a higher cap is fine. Model restrictions are checked separately. A mismatch seen after launch keeps the evidence and stops the result from advancing. The framework never edits personal or managed settings. Foreclosed: warn and continue (B).
- N3-A: every framework dispatch records the effective model and effort with host version: child transcript and hook `effort.level` for forks, the attributable main-transcript interval for inline model runs, an explicit "no model request" class for pure script runs. Checked before completion is accepted, including on the early-stop path. Confirmed mismatch fails; missing evidence is "unverified", never a pass. Slots are released regardless. The satellite generator records outgoing model and effort and the returned model. Foreclosed: sampled proof only (B).

From `forks/slot-execution.md`, Taken:

Operator 2026-09-23: "1a"

- X1-A: `make-batch-slots.sh` writes `model: claude-opus-5-5` and `effort: medium` into all 5 slots. Dispatch is blocked when a `batch:` worker's pin differs from the slot pin (check owned by effort-enforcement). A future worker on another tier needs an explicit pool decision. Verified by regeneration keeping the pins, a mismatched worker rejected, and one scratch run from a different session model/effort showing opus-5-5/medium. Foreclosed: tiered slot pools (B).

From `forks/fable-review.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- Y2-A: the N2-A preflight blocks dispatch below Claude Code 2.1.280 (the Opus 5.5 minimum, code.claude.com/docs/en/model-config). It checks the running session's version from transcript evidence, not only `claude --version`, and a stale session is restarted (B D6). It reads `availableModels` when settings are readable.

From `forks/fable-review.md`, Notes (no decision), constraining here:

- CS3 with B D4: N2-A runs on the Skill hook and N3-A on SubagentStop plus the inline-interval path, with nothing added to the Read, Write or Bash hooks. Missing or lagging transcript evidence stays "unverified" until reconciled.

Excluded here:
- X1-A generator side (slot pins written by `make-batch-slots.sh`, regeneration test, scratch run showing opus-5-5/medium) and N1-A contracts-verify oracle are owned by `opus-effort-pins`.
- The N3-A sentence "The satellite generator records outgoing model and effort and the returned model" is owned by `satellite-generator-opus`.
- W1-A to W5-A, H-A, S-A and Y1-A are owned by `opus-effort-pins` (skill pins) and `satellite-generator-opus` (API generator).
- CS2 and D5 are notes only and have no work in this leaf.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests. The hook tests run the real hook entry points on fixture stdin payloads and real temp hook-state files, following the pattern of the existing `pretool-skill.test.ts` and `subagent-stop-completion.test.ts`. No mocked state layer. The pure rule module is unit-tested with literal inputs. Every block has a failing case and an allowed neighbour case. No vanity tests.
- Negative and edge cases:
  - Mismatched env override. A lower cap, an equal cap, a higher cap, and several caps where the lowest applies.
  - Host versions below, at and above the floor. An unreadable version.
  - A managed model list overriding the user list.
  - A slot/worker mismatch. A missing pin.
  - A transcript that lags or is missing (unverified). A mismatching transcript.
  - The early-stop and TaskStop paths.
  - An inline interval with zero assistant entries, and one not yet closed.
  - The slot is released on every outcome.
  - Transcripts with trailing versionless metadata, and resumed sessions with older host entries. (B)
  - A killed worker without a log. Ordinary gates passing alongside an effort mismatch. (B)
  - Two concurrent effort failures, an unrelated success, and single-dispatch reconciliation. (B)
  - An inline skill with several tool round trips. Repeated reconciliation. An operator-prompt boundary. A never-closed interval. (B)
  - Fresh-process reconciliation after the pending-stop state is drained. Frontmatter changed after launch. (B)
  - A complete multi-block final response. An actually lagging transcript. (B)
- End-to-end verification artifact. The scratch-consumer live runs write `.temp/effort-dispatch-guard/live-run.json`. `bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root <dir> --receipts <runs.json>` exits non-zero unless every run receipt is matched: one verified fork record, and three blocks proven by the guard decision record, the host's error `tool_result` and the absence of a slot claim. `.temp/` and `.spec/` are gitignored. (B)
- Human prerequisites: none. The live run uses the operator's logged-in `claude` CLI, which is 2.1.280 on this host today.
- Secrets: none.

## Leaf architecture

Owned surfaces:
- New `.claude/hooks/infrastructure/effort-guard.ts`. It holds the pure rules, and file and transcript reads are passed in as values.
  - `EFFORT_ORDER = ['low','medium','high','xhigh','max']`, `HOST_VERSION_FLOOR = '2.1.280'`.
  - `evaluateDispatch(input): { allow: true } | { allow: false; reason: GuardReason; detail: string }`.
  - `classifyEvidence(expected, observed): EvidenceStatus`.
  - The version comparator.
- New `.claude/hooks/infrastructure/effort-settings.ts`. It reads settings files and `CLAUDE_CODE_EFFORT_LEVEL`. It never writes.
  - Readable sources: `~/.claude/settings.json`, `<project>/.claude/settings.json`, `<project>/.claude/settings.local.json`, and the OS managed file plus `managed-settings.d/*.json`. Paths: Linux/WSL `/etc/claude-code/`, macOS `/Library/Application Support/ClaudeCode/`, Windows `C:\Program Files\ClaudeCode\`.
  - Unreadable sources, always listed in `unreadable_sources`: `--settings` (command line), server-managed settings, MDM, and the org effort cap.
- New `.claude/hooks/infrastructure/effort-evidence.ts`. It resolves the transcript path, reads the transcript, classifies completeness, builds the record, and appends to `specPath('orchestrator','effort-evidence.jsonl')`. (B)
- New `.claude/hooks/infrastructure/transcript-host.ts`. It finds the running host version and the inline interval boundaries in a main transcript. (B)
- `.claude/hooks/pretool/pretool-skill.ts` (163 lines).
  - Insert the guard for framework skills after `getSkillByName` (line 49) and the non-framework allow. It must run before the slot claim at lines 112-125 (`isSlotSkillName` / `claimSlotDispatch`), so a block leaves no slot record.
  - The pin comes from the frontmatter at `SkillInfo.path`. For a slot dispatch, the worker is `invocation.handoff.skill` and its pin is read the same way.
  - On a block, exit 2 with the reason code and a fix line. For `host-version-below-floor`, the fix line is "restart the Claude Code session". (B)
  - Every guard decision, block or allow, is appended to `specPath('orchestrator','effort-guard-decisions.jsonl')` before exit (see Interfaces). (B)
  - On allow, the launch-time expected pin is stored with the dispatch: `SkillDispatch.expected_pin` for handoff dispatches, and `pending_inline_completions[dispatch_id].expected` for inline ones. (B)
  - First step, before the guard and before `runEnforcement`: reconcile pending inline completions for this session (see Interfaces). The closing boundary is this PreToolUse's own `tool_use_id`, so completion effects land before phase enforcement runs. (B)
- `.claude/hooks/posttool/subagentstop-skill.ts` (63 lines).
  - Read `agent_transcript_path` and `effort.level` from `raw` (today only lines 34-38 read ids and `last_assistant_message`).
  - Pass them to `completeDispatch` and to `holdPendingStop`.
  - Wait up to 5 s total for the child transcript to become complete (see "Completeness" in Interfaces). The hook timeout is 8 s (`.claude/settings.json:152-160`). There is no text-equality check against `last_assistant_message`. (B)
- `.claude/hooks/posttool/posttool-skill.ts` (140 lines).
  - Early-stop drain at 115-122 passes the held evidence fields. (B)
  - The sync/inline path at 127-132 today calls `completeDispatch` as soon as the Skill tool returns. For an inline (non-fork) skill, this is before the skill's model work runs. Replace that call with `openPendingInlineCompletion`, which stores the original completion context (`skillName`, `argsPath`, `toolOutput`, `dispatch_id`, `transcript_path`, start `tool_use_id`). `completeDispatch` then runs once, from reconciliation, after the interval closes. (B)
- `.claude/hooks/posttool/posttool-taskstop-skill.ts` (162 lines). At the `completeDispatch` call (line 148), derive `<dirname(transcript_path)>/<session_id>/subagents/agent-<agent_id>.jsonl`.
- `.claude/hooks/posttool/skill-completion.ts`. (B)
  - `CompleteDispatchContext` (44-50) gains `effortEvidence: EffortObservationInput`. That is the transcript path, agent id, hook `effort.level`, or the inline interval. (B)
  - In `completeDispatch` (line 52), classify and persist the evidence record right after `claimDispatch` (53-57). This comes before the killed-worker return at 71-77 and before every other terminal branch, so the missing-log branch also leaves a record. (B)
  - When the status is `mismatch` or `unverified`, write an `effort_failures` entry keyed by `dispatch_id`. Do not use `setPendingVerificationGate`. (B)
  - The progression condition at 91 becomes `logPath && !verificationGatesFailed && !hasHaltOrFailedEarly && effortEligible`. `effortEligible` is true only for `verified` or `no-model-request`. (B)
  - On `unverified`, store the progression context (`skillName`, `logPath`, `handoff_path`) in `deferred_progressions[dispatch_id]`. A later `verified` reconciliation applies it exactly once. On `mismatch`, nothing is deferred, and a re-run is required. (B)
  - The ordinary gate resolution at 408 and 466 (`resolveVerificationGate`) touches only `pending_verification_gate`. So a passing ordinary gate cannot clear an effort failure. (B)
  - `finalizeDispatchRecord` (100-113, release at 111) still runs on every branch, so the slot is always released. (B)
- `.claude/hooks/infrastructure/hook-state-core.ts`. (B)
  - `SkillDispatch` (97-113) gains `expected_pin: { model: string; effort: string }`. (B)
  - `PendingSkillStop` (115-121) gains `agent_transcript_path?: string` and `effort_level?: string`. (B)
  - `HookStateData` (131) gains `pending_inline_completions`, `effort_failures` and `deferred_progressions`, each a `Record<dispatch_id, ...>`. (B)
- `.claude/hooks/infrastructure/hook-state-tracking.ts`. (B)
  - `holdPendingStop` (:269) and `drainPendingStop` (:290) carry the new fields. (B)
  - Add keyed helpers: `openPendingInlineCompletion`, `takePendingInlineCompletion` (atomic remove, so completion effects apply exactly once), `setEffortFailure`, `clearEffortFailure(dispatch_id)`, `listEffortFailures`, `putDeferredProgression` and `takeDeferredProgression`. (B)
  - The single-slot `setPendingVerificationGate` / `resolveVerificationGate` (627-655) stay as they are for ordinary gates. (B)
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`. (B)
  - Extend the rule to also check every outstanding `effort_failures` entry, not just the one `pending_verification_gate`. (B)
  - A Skill spawn is blocked while any effort failure exists, unless it is a re-run of the failed dispatch's skill and phase (and handoff path, when present). (B)
  - The block message lists every outstanding failure. (B)
  - A `verified` record for that re-run clears only the failure it retried. (B)
- New CLIs:
  - `.claude/hooks/scripts/effort-preflight.ts` (JSON report, exit 0)
  - `.claude/hooks/scripts/effort-evidence-reconcile.ts`. It needs no arguments. For every `dispatch_id` whose latest record is `unverified`, it re-reads the persisted `transcript_path` or interval, checks it against the persisted `expected`, and appends a superseding record. On `verified`, it clears only that `dispatch_id`'s `effort_failures` entry and applies its deferred progression or pending inline completion exactly once. (B)
  - `.claude/workflow/scripts/run-effort-guard-live.ts`. It runs the four scratch runs and writes one receipt per run. (B)
  - `.claude/workflow/scripts/check-effort-guard-live.ts --scratch-root <dir> --receipts <runs.json>`. This is the live-run check. (B)
- Tests:
  - `.claude/hooks/tests/pretool-skill.test.ts`
  - `slot-dispatch.test.ts`: its fixture slot and worker gain pins.
  - `subagent-stop-completion.test.ts`
  - `posttool-skill.test.ts`
  - new `effort-guard.test.ts`
  - new `effort-evidence.test.ts` (B)
  - new `transcript-host.test.ts` (B)
  - `verification-gate-failure` coverage in `enforcement-parity.test.ts` or a new `effort-failures.test.ts` (B)
  - `harness/fixtures/pretool-skill-baseline.json`: the slot cases around 123-180 (`allowed_slot_dispatch_writes_record`, `meta-batch-slot-1` → `write-batch`) need pinned fixtures and a running-version transcript.

Interfaces:
- Frontmatter read by this leaf. These are the same keys `opus-effort-pins` writes: `model`, `effort`, and `batch:` (marks a worker). Slot names match `isSlotSkillName` (`hook-state-tracking.ts:96`, `meta-batch-slot-<n>`). This leaf does not import the contracts-verify oracle.
- Guard reason codes: `host-version-below-floor | host-version-unknown | effort-override-mismatch | effort-cap-below-pin | model-not-available | slot-worker-pin-mismatch | effort-pin-missing`.
- Running version. Not every transcript entry carries `version`. In the main transcript `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5ed8dd1c-b045-489d-a0aa-4c1b9ef39afc.jsonl`, `queue-operation`, `file-history-delta`, `frame-link`, `mode`, `last-prompt` and other metadata entries have none (for example lines 186, 266 and 1752). (B)
  - The running version is the `version` of the assistant entry whose `message.content` holds the `tool_use` with this PreToolUse's `tool_use_id`, filtered to `sessionId` equal to the payload `session_id`. The running host wrote that entry for this very call. (B)
  - The hook waits up to 3 s for that entry, because transcripts lag. (B)
  - If the entry is not found, the version is `unknown`, and the result is the `host-version-unknown` block. Earlier entries, including those from a resumed session under an older host, are never used as a substitute. (B)
  - The installed version from `claude --version` is reported only. (B)
- Model check. The model is permitted when the effective readable `availableModels` includes the pinned full id or an alias that resolves to it. A managed list applies alone. When no list is readable, the model check allows.
- Effort override. Only `CLAUDE_CODE_EFFORT_LEVEL` counts, because frontmatter overrides `--effort` and `/effort` (docs below). The hook inherits the parent environment.
- Evidence record, one JSON line in `specPath('orchestrator','effort-evidence.jsonl')` (under gitignored `.spec/`):
  ```
  { schema: "effort-evidence/v1", recorded_at, session_id,
    dispatch_kind: "fork" | "inline" | "no-model-request",
    skill, worker: string|null, handoff_path: string|null, tool_use_id: string|null, agent_id: string|null,
    expected: { model, effort },
    observed: { models: string[], efforts: string[], hook_effort_level: string|null, host_versions: string[], assistant_messages: number },
    status: "verified" | "mismatch" | "unverified" | "no-model-request",
    reason: string|null,
    source: "subagentstop" | "early-stop" | "taskstop" | "inline-reconcile" | "cli-reconcile" }
  ```
  - The record adds these fields: (B)
    - `record_id` (uuid) (B)
    - `dispatch_id` (`<session_id>:<tool_use_id>`, stable from launch) (B)
    - `transcript_path` (the actual child transcript path for forks, the main transcript for inline) (B)
    - `interval: { start_tool_use_id, end: { kind: "skill_tool_use", tool_use_id } | { kind: "operator_prompt", uuid } | null } | null` (inline only) (B)
    - `supersedes: record_id | null` (B)
  - `expected` is the launch-time pin taken from `SkillDispatch.expected_pin` or the pending inline completion. It is never re-read from current frontmatter. (B)
  - For a slot dispatch, `expected` is the worker pin, which also equals the slot pin. (B)
  - Completeness for a fork, with no text-equality requirement: (B)
    - The child transcript exists. (B)
    - Every assistant entry has `agentId` = `agent_id` and `sessionId` = `session_id`. (B)
    - The last assistant entry has `message.stop_reason` = `end_turn` (the terminal request). (B)
    - A final response split across several assistant entries or text blocks is still complete. (B)
  - `verified` needs completeness, and every assistant entry must show `message.model` = expected model, `effort` = expected effort, and `version` ≥ floor, with `hook_effort_level` equal where present. (B)
  - Any disagreement on complete evidence is `mismatch`. (B)
  - These are `unverified`: a missing transcript, a transcript still ending on `stop_reason: tool_use` after the wait (lagging), or zero assistant entries on a fork. (B)
- Inline interval and deferred completion. (B)
  - PostToolUse(Skill) for a non-fork dispatch stores the original completion context in `pending_inline_completions[dispatch_id]` = `{ session_id, skill, start_tool_use_id, transcript_path, expected, ctx: { skillName, argsPath, toolOutput } }`. It does not call `completeDispatch`. (B)
  - The interval starts at the `tool_result` for `start_tool_use_id`. It includes every later assistant entry and every tool round trip. User-role `tool_result` records do not close it. (B)
  - It closes at the first of these: (B)
    - the assistant entry holding the next Skill `tool_use`. At the next Skill PreToolUse, this is that call's own `tool_use_id`, waited for up to 3 s. (B)
    - a real operator prompt: `type: "user"`, `isSidechain: false`, `isMeta` not true, `isCompactSummary` not true, and no `tool_result` content block. (B)
  - Reconciliation runs at the next Skill PreToolUse in that session and in the reconcile CLI. (B)
    1. It atomically takes the pending entry. (B)
    2. It classifies the interval against the stored `expected` and appends the record with the interval boundaries. (B)
    3. It then calls `completeDispatch` once with the stored context, and the evidence status decides progression. (B)
    - A repeated reconciliation finds no pending entry and does nothing. (B)
  - A closed interval with zero assistant entries → `no-model-request`. `lane: script` alone never implies it. (B)
  - A never-closed interval stays pending. The reconcile CLI records it as `unverified` with `interval.end: null`, writes an `effort_failures` entry, and applies no completion effects. (B)
- Effort failures: `effort_failures[dispatch_id] = { skill, phase, handoff_path, status: "mismatch" | "unverified", record_id }`. They are keyed per dispatch, so concurrent failures coexist. Only a `verified` record for the same `dispatch_id` (reconcile) or for its re-run (same skill, phase and handoff path) clears an entry. (B)
- Guard decision record, one JSON line in `specPath('orchestrator','effort-guard-decisions.jsonl')`: (B)
  ```
  { schema: "effort-guard-decision/v1", recorded_at, session_id, tool_use_id, skill, worker: string|null, (B)
    decision: "allow" | "block", reason: GuardReason | null, detail: string, slot_claimed: boolean } (B)
  ```

End-to-end (live scratch runs):
1. Create the scratch consumer `.temp/effort-dispatch-guard-live/`, following `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` (read only). Copy `.claude/`, add fixture fork worker `test-live-batch` pinned `claude-opus-5-5` / `medium` with `batch:`, and give the slots the same pins.
2. Run `bun .claude/workflow/scripts/run-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live`. It performs four `claude -p --output-format json '<invoke meta-batch-slot-1 with a handoff naming test-live-batch>' --dangerously-skip-permissions` runs: (B)
   - Run 1 (verified fork): no override. (B)
   - Run 2 (env override): `CLAUDE_CODE_EFFORT_LEVEL=high` → expected `effort-override-mismatch`. (B)
   - Run 3 (lower cap): `{"maxEffortLevel":"low"}` in the consumer's `.claude/settings.local.json`, deleted after the run → expected `effort-cap-below-pin`. (B)
   - Run 4 (slot/worker mismatch): the handoff names a fixture worker pinned `low` in a slot pinned `medium` → expected `slot-worker-pin-mismatch`. (B)
   - For each run, it writes a receipt to `.temp/effort-dispatch-guard/runs.json`: `{ run, argv, env_overrides, settings_local, session_id, expected: "verified" | GuardReason }`. The `session_id` comes from the JSON result. (B)
3. Run `bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live --receipts .temp/effort-dispatch-guard/runs.json`. For each run, it correlates by `session_id`. (B)
   - Verified run: an `effort-evidence.jsonl` record with `status: "verified"`. (B)
   - Block runs, which need all three of these: (B)
     - a `effort-guard-decisions.jsonl` record with `decision: "block"`, the expected `reason`, the blocked `skill` and `slot_claimed: false` (B)
     - the host's hook result: in the consumer main transcript, the `tool_result` for that `tool_use_id` has `is_error: true` and its content names the reason code (B)
     - no `SlotDispatch` for that session in the consumer hook state (B)
   - A raw hook-capture input that contains an override never counts as proof of a block. (B)
   - It writes `.temp/effort-dispatch-guard/live-run.json` and exits 0 only when all four runs match. (B)
7. The below-floor host block is proved by fixture tests only. The host is 2.1.280 and no older binary is installed.

Exclusions:
- Nothing under `issues/`.
- No new hooks or per-call work on the Read, Write, Edit or Bash matchers. `.claude/settings.json` hook entries stay unchanged.
- No writes to personal, project or managed settings. The live run's consumer `settings.local.json` is scratch data inside `.temp/`.
- No edits to skill frontmatter pins, `make-batch-slots.sh` or `contracts-verify.ts`. Those belong to `opus-effort-pins`.
- No edits under `.claude/skills/write-satellite-content/`.
- No UserPromptSubmit hook changes. Reconcile runs at the next Skill PreToolUse and through the CLI.

Dependencies: blocked-by `opus-effort-pins` (merge prerequisite). Today's 5 slots and 2 retired notices have no pin until that leaf lands, so merging this guard first would block every slot dispatch with `effort-pin-missing`. (B)
- Implementation and fixture tests stay independent. The fixtures carry their own pins, so this leaf can be built and tested before `opus-effort-pins` merges. It must not merge or release before it. (B)

Credentials: none.

Docs relied on (read 2026-09-23):
- code.claude.com/docs/en/model-config:
  - Session effort resolves from `CLAUDE_CODE_EFFORT_LEVEL` / `--effort` / `/effort`, then settings, then the model default.
  - "Frontmatter effort applies when that skill or subagent is active, overriding the session level but not the environment variable. A `maxEffortLevel` or organization effort cap still limits the level the skill or subagent runs at."
  - The clamp is silent in background agents.
  - An excluded skill `model` is ignored and the skill runs on the session model. An excluded subagent model falls back.
  - A managed `availableModels` applies alone.
  - "Opus 5.5 requires Claude Code v2.1.280 or later."
- code.claude.com/docs/en/settings: the lowest `maxEffortLevel` from any scope applies, including `--settings` (v2.1.267+). Precedence is managed > command line > `settings.local.json` > project `settings.json` > user `settings.json`.
- code.claude.com/docs/en/managed-settings: the file locations above. Server-managed and MDM sources are not files.
- code.claude.com/docs/en/hooks:
  - Common input includes `effort.level` (also `$CLAUDE_EFFORT`) and `transcript_path`, which is "Written asynchronously and may lag".
  - SubagentStop adds `agent_transcript_path` and `last_assistant_message`.
  - PreToolUse exit 2 blocks. A timed-out hook does not block.
  - Hooks inherit the parent environment.
- code.claude.com/docs/en/cli-reference: `--effort` sets "the effort level for the current session".
