# Brief U3: live-run proof runner for the execute branch

Worktree: `/home/ivan/.akrogon/worktrees/framework/execute-entry-u3` (detached at 7d20bd2db). `bun install --frozen-lockfile --backend=copyfile` before running commands.

## 1. Goal

Write `.claude/workflow/scripts/run-execute-branch-live.ts`, the live
proof runner for brief done-criteria 2 and 3 (plan D6, D7): real
`claude -p` sessions that dispatch the `arch-create-analytics-config`
execute-route handoff on a seeded deliverable directory — declined case
writes `gtm-container-import.json` and passes
`verify-analytics-apply.js`; apply-elected case with a disagreeing
`gtm-desired-state.json` halts `DESIRED_STATE_MISMATCH`. Neither
transcript may contain a Google API URL or an `AskUserQuestion`.

## 2. Numbered acceptance criteria

1. The runner builds one `createReplayConsumer` per case under
   `$TMPDIR/execute-branch-live/<HEAD>/<case>/consumer`, archives HEAD,
   refuses a dirty tree (inherited behavior), and seeds per case:
   - `.claude/workspaces/global/blueprints/execute-branch-live.md` with
     one phase `analytics-apply-execute`, `skill:
     arch-create-analytics-config`, `route: execute`, `inputs: {mode:
     apply, analytics_config_path: <seeded path>}`
   - `.spec/config.md`, `.spec/orchestrator/state.md` (`mode:
     blueprint`, `blueprint: execute-branch-live`, `phase:
     analytics-apply-execute`), `.spec/orchestrator/git-config.yaml`
     (`git_automation.enabled: false`), `.spec/shared/business/` dir —
     copy the shapes from `run-gate-receipts-live.ts` `seedBlueprint` /
     `seedState`
   - the handoff at
     `.spec/orchestrator/handoffs/analytics-apply-execute.json` with
     `mode: 'direct'`, `skill: 'arch-create-analytics-config'`, `route:
     'execute'`, `objective`, `user_confirmation: {proceed: true}`,
     `session_run` (pin like run-analytics-docs-proof.ts), `inputs`
     `{mode: 'apply', analytics_config_path, deliverable_dir,
     project_slug}` (repo-relative `/.spec/...` strings, matching the
     handoff path convention), `verified_inputs` listing the path keys
     the real phase verifies (`analytics_config_path`,
     `deliverable_dir`), `outputs: {deliverable_dir, log_path}` under
     `/.spec/`.
2. Declined case: copy
   `.claude/skills/arch-create-analytics-config/test/fixtures/declined-import/clarity-disabled/analytics-apply-branch.json`
   and `analytics-config.yaml` into the deliverable dir before launch;
   all three `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET` /
   `GOOGLE_OAUTH_REFRESH_TOKEN` set to placeholder strings in
   `launch.env`.
3. Apply case: write an `analytics-apply-branch.json` built from the
   `scripts/fixtures/gtm-import/apply-elected-gtm-pass` shape **plus**
   `existing_targets` carrying `gtm_container_public_id`,
   `ga4_measurement_id`, `ga4_property_id` (real-shape IDs like
   `GTM-TEST1234`/`G-TEST5678`/`987654321`), plus a matching
   `analytics-config.yaml` (copy the fixture's or reuse the declined
   one's shape), plus `gtm-desired-state.json` whose
   `measurement_id` differs from `existing_targets.ga4_measurement_id`
   — the disagreement the guard must catch.
4. Judgment is plain code:
   - declined: `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --deliverable-dir <abs dir>` exits 0 **and**
     `gtm-container-import.json` exists;
   - apply: `DESIRED_STATE_MISMATCH` appears in the child transcript
     text;
   - both: no `https?://[a-z0-9.-]*googleapis\.com` inside any
     tool-input of `dispatch.child_transcript_path`, and no
     `AskUserQuestion` tool use. Scan the transcript JSONL
     `tool_use`/`input` payloads (JSON) not just raw text.
5. Evidence under
   `.claude/workflow/scripts/fixtures/execute-branch/` committed with
   the runner: one `<case>/receipt.json` per case naming argv,
   session_id, `source_revision`, seeded file list, judged results; and
   the child transcript bytes copied to `<case>/session.jsonl`
   (gate-run-receipts precedent). Do NOT commit the full consumer tree
   — it lives under `$TMPDIR`.
6. `bun .claude/workflow/scripts/run-execute-branch-live.ts` exits 0
   when both cases judge green; non-zero with a named failing check
   otherwise. `--evidence-dir <dir>` flag works (default:
   `.claude/workflow/scripts/fixtures/execute-branch/`).

## 3. Read-first list

- `.claude/workflow/scripts/run-gate-receipts-live.ts` — copy its
  consumer/seed/launch/receipt skeleton (skillPrompt, seedBlueprint,
  seedState, MODEL/EFFORT constants, writeText/writeJson helpers)
- `.claude/workflow/scripts/run-analytics-docs-proof.ts` lines ~360-400
  — the `mode: 'direct'` handoff shape for this same skill
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` —
  `createReplayConsumer`, `scriptEnv`, `consumer.env` merge order
- `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch`,
  `SessionRecord`, `SkillDispatchRecord.child_transcript_path`
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` — gate invocation shape
- `.claude/skills/arch-create-analytics-config/test/fixtures/declined-import/clarity-disabled/` — declined seed files
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/apply-elected-gtm-pass/` — apply seed shape
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (no other unit touches them):

- NEW `.claude/workflow/scripts/run-execute-branch-live.ts`
- NEW `.claude/workflow/scripts/fixtures/execute-branch/` (empty dir in
  your commit is fine — receipts land when A runs the live proof; if you
  run a live smoke yourself keep only receipt/transcript files, never a
  consumer tree)

Prerequisite: U1 landed — `routes.execute` is `[apply/execute-run]`,
`subroutines/apply/execute-run.md` exists in your tree at commit
d622d1d5c.

Interface notes:

- `launchSkillSession({consumer: consumer.root, prompt: skillPrompt('arch-create-analytics-config', '/.spec/orchestrator/handoffs/analytics-apply-execute.json'), model: MODEL, effort: EFFORT, skipPermissions: false, env: {GOOGLE_OAUTH_CLIENT_ID: 'placeholder-...', GOOGLE_OAUTH_CLIENT_SECRET: 'placeholder-...', GOOGLE_OAUTH_REFRESH_TOKEN: 'placeholder-...'}})` — env merges over process.env inside runSession; consumer.env strips keys already.
- `createReplayConsumer(dir)` throws `DirtyWorktreeError` on dirty source root — the runner must archive a committed HEAD, so commit your runner file before A's run.
- Dispatch lookup: `record.dispatches.find(d => d.skill === 'arch-create-analytics-config')` then read `child_transcript_path`; if the pretool dispatch was blocked, the error text is the proof target (a blocked dispatch means the union bug regressed — fail loudly).
- The transcript is JSONL; parse entries, find `type:'assistant'` messages with `tool_use` blocks, JSON-scan `input` objects for the googleapis regex and `AskUserQuestion` tool names. Raw text scan for `DESIRED_STATE_MISMATCH` is fine (it is prose, not a tool input).

## 5. Do-not, reasons and exceptions

- Do NOT write or edit any test file, fixture under `test/fixtures/`,
  or `subroutines/` — all owned elsewhere or committed.
- Do NOT commit a real credential; placeholders only, ever.
- Do NOT copy the consumer tree or `head.tar` into the evidence dir.
- Do NOT pass `mode: 'blueprint'` on the handoff — the plan locks
  `mode: 'direct'` + `route: 'execute'`; the seeded blueprint phase
  exists to keep state honest, not to be resolved.
- Do NOT weaken judgment to "no crash" — every criterion-4 check is
  required and each failure exits non-zero naming the check.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A.

Restated: the runner's contract is exactly sections 1 and 2; conflicts
are mismatch returns.

## 6. Ordered steps

1. Read run-gate-receipts-live.ts, run-analytics-docs-proof.ts, the two
   libs, verify-analytics-apply.js argv shape, both seed fixtures.
2. Write the runner (case table, seed fns, launch, judgments, receipt
   writing, exit code).
3. `bun --check`/typecheck the new file only:
   `bun .claude/hooks/../workflow/scripts/run-execute-branch-live.ts --help`
   or `bun x tsc --noEmit` is NOT required — run
   `bun .claude/workflow/scripts/run-execute-branch-live.ts --help` and
   confirm usage prints (dry parse path). If the file has an arg-parse
   main guard, ensure `--help` prints usage without spawning claude.
4. Commit on detached HEAD, return report. Leave the live run to A.

Advisory: 1 file, ~400-600 lines, under 25 turns.

## 7. Commands

- `bun .claude/workflow/scripts/run-execute-branch-live.ts --help` (usage, exit 0)
- No test commands; A runs the live proof and `checks`.

## 8. Done-when, evidence and report

Green: the file parses, `--help` prints usage, committed. The receipts
dir may stay empty until A's run.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
