# Brief 4: hook entrypoints plus preflight and reconcile CLIs

## 1. Goal

Insert the pre-dispatch guard, pass evidence through stop paths, defer inline completion, and ship the two CLIs. Covers plan D2, D3, D4, D6, D8 and steps 9-12, 14-15.

## 2. Numbered acceptance criteria

1. `pretool-skill.ts` reconciles pending inline completions for the session first, then guards framework skills before slot claim, appends a decision record on allow and block, stores launch-time `expected_pin`, and exits 2 with the reason code and fix line on block ("restart the Claude Code session" for below-floor). Verified by manual fixture run plus brief 5 tests.
2. `subagentstop-skill.ts` reads `agent_transcript_path` and `effort.level`, waits up to 5 s for completeness, and passes evidence to `completeDispatch` and `holdPendingStop`. Verified by brief 5 tests.
3. `posttool-skill.ts` drains held evidence into `completeDispatch` on the early-stop path, and replaces the inline sync `completeDispatch` with `openPendingInlineCompletion`. Verified by brief 5 tests.
4. `posttool-taskstop-skill.ts` derives `<dirname(transcript_path)>/<session_id>/subagents/agent-<agent_id>.jsonl` and passes it as evidence. Verified by brief 5 tests.
5. `effort-preflight.ts --transcript --session-id --tool-use-id` prints JSON with `env_override`, `caps[]`, `available_models[]`, `unreadable_sources[]`, `running_version`, `installed_version`, `floor: 2.1.280`, exits 0, reports `unknown` without an attributable entry. Verified by direct CLI run.
6. `effort-evidence-reconcile.ts` with no args upgrades each latest `unverified` record from persisted `transcript_path`/`interval` against launch-time `expected`, appends `source: cli-reconcile` with `supersedes`, clears only that `dispatch_id`, and applies deferred work once. Verified by direct CLI run on a temp spec root.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/pretool/pretool-skill.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/posttool/posttool-skill.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/posttool/skill-completion.ts`
- Pattern to copy: `readRequiredHookStdinJson`, `exitAllow`, `exitBlock` in `hook-logger.ts`, plus `specPath` appends.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit or create only:

- `.claude/hooks/pretool/pretool-skill.ts`
- `.claude/hooks/posttool/subagentstop-skill.ts`
- `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/hooks/posttool/posttool-taskstop-skill.ts`
- `.claude/hooks/scripts/effort-preflight.ts`
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`

Binding behavior:

- Guard order in pretool: after `getSkillByName` and non-framework allow, before `claimSlotDispatch` and `runEnforcement`. Read pin from frontmatter at `SkillInfo.path` with `extractFrontmatter`. For slot skills read worker pin from `invocation.handoff.skill` the same way. Call `evaluateDispatch` with env, caps, running version (via `findRunningVersion` on `transcript_path` from raw stdin), and model lists. Append decision record to `specPath("orchestrator","effort-guard-decisions.jsonl")` with `slot_claimed: false` on block. On allow with a handoff dispatch, the expected pin is available for the later `openDeclaredOutputWindow` dispatch record; store it via the new state field.
- Inline reconcile at pretool start: for each pending inline completion in this `session_id`, use `findInlineInterval` with end at this call's `tool_use_id` (wait up to 3 s), take atomically, append the record, then call `completeDispatch` once with stored ctx plus `effortEvidence`.
- SubagentStop wait: poll the child transcript up to 5 s total for `stop_reason: end_turn` on the last matching assistant entry. Never compare text to `last_assistant_message`.
- TaskStop derive: `transcript_path` from raw plus `session_id` and `agent_id`; path is `<dirname>/<session_id>/subagents/agent-<agent_id>.jsonl`. Missing file means `unverified`.
- Preflight CLI: parse `--transcript`, `--session-id`, `--tool-use-id`. `installed_version` from `claude --version` stdout, fallback `unknown`. Always exit 0.
- Reconcile CLI: read `effort-evidence.jsonl`, find each `dispatch_id` whose latest record is `unverified`, re-read persisted source, append superseding record, on `verified` call `clearEffortFailure(dispatch_id)` and `takeDeferredProgression` or `takePendingInlineCompletion` then `completeDispatch` once. Never-closed inline appends `unverified` with `interval.end: null` and applies no effects.

## 5. Do-not, reasons and exceptions

- Do not touch Read, Write, Edit, Bash matchers or `.claude/settings.json`. Reason: explicit exclusion. Exception: none.
- Do not write to personal, project, or managed settings. Reason: design forbids it. Exception: none.
- Do not edit skill frontmatter pins, `make-batch-slots.sh`, `contracts-verify.ts`, or `write-satellite-content`. Reason: owned by sibling leaves. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no matcher/settings-hook changes, no settings writes, no pin/generator edits, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Implement `effort-preflight.ts` plus a direct CLI run on a fixture transcript. File plus AC5.
2. Implement `effort-evidence-reconcile.ts` plus a direct CLI run on a temp spec root with an `unverified` record. File plus AC6.
3. Wire `subagentstop-skill.ts` and `posttool-taskstop-skill.ts` evidence passing. Files plus AC2, AC4.
4. Wire `posttool-skill.ts` early-stop drain and inline deferral. File plus AC3.
5. Wire `pretool-skill.ts` reconcile-first plus guard-before-claim. File plus AC1.
6. Run typecheck, both CLIs, and the changed-test gate. Advisory size: 6 files, under 24 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun ./.claude/hooks/scripts/effort-preflight.ts --transcript <fixture> --session-id <id> --tool-use-id <id>
bun ./.claude/hooks/scripts/effort-evidence-reconcile.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted CLI output. List the exact stdin fields read and the decision-record shape for brief 5.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair notes (check.fix round 1)

- Review-A F1: positional skills need launch-time pins. Posttool sync defers with `dispatch?.expected_pin ?? frontmatter pin`; fork bind stores `expected_pin`; reconcile treats claimed-or-missing dispatches via the pruned path; `bindDispatchAgent` replaces claimed records instead of mutating. Share one `getSkillEffortPin` helper (no duplicated frontmatter readers). Criteria unchanged, AC3/AC4 gain positional cases.
