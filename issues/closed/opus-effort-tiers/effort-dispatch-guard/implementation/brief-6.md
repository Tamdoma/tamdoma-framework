# Brief 6: live scripts plus checksums

## 1. Goal

Ship the scratch live-runner, the live-run checker, and regenerate checksums last. Covers plan D10, D11 and steps 16-17, 27.

## 2. Numbered acceptance criteria

1. `run-effort-guard-live.ts --scratch-root <dir>` builds the scratch consumer (copies `.claude/`, adds fork worker `test-live-batch` pinned `claude-opus-5-5`/`medium` with `batch:`, pins slots the same), runs four `claude -p --output-format json` dispatches of `meta-batch-slot-1`, and writes one receipt per run to `.temp/effort-dispatch-guard/runs.json` with `{ run, argv, env_overrides, settings_local, session_id, expected }`.
2. The four runs are: no override expecting `verified`; `CLAUDE_CODE_EFFORT_LEVEL=high` expecting `effort-override-mismatch`; consumer `.claude/settings.local.json` with `maxEffortLevel: low` expecting `effort-cap-below-pin` (file deleted after the run); handoff naming a `low`-pinned worker expecting `slot-worker-pin-mismatch`.
3. `check-effort-guard-live.ts --scratch-root <dir> --receipts <runs.json>` correlates by `session_id`, requires one `verified` evidence record plus three blocks each with a decision record (`block`, expected reason, `slot_claimed: false`), an error `tool_result` naming the reason, and no `SlotDispatch` for that session, writes `.temp/effort-dispatch-guard/live-run.json`, and exits 0 only on full match. Raw captured input with an override never counts.
4. `.claude/hooks/checksums.json` is regenerated after all hook writes and `bun run hooks:verify` passes. `.claude/settings.json` has no new Read, Write, or Bash hook entry.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/workflow/scripts/contracts-verify.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/scripts/generate-checksums.ts`
- Pattern to copy: workflow script with `--scratch-root` arg parsing and JSON receipt writes under `.temp/`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit or create only:

- `.claude/workflow/scripts/run-effort-guard-live.ts`
- `.claude/workflow/scripts/check-effort-guard-live.ts`
- `.claude/hooks/checksums.json`

Binding facts:

- Scratch root default `.temp/effort-dispatch-guard-live/`. Receipts default `.temp/effort-dispatch-guard/runs.json`. Live output `.temp/effort-dispatch-guard/live-run.json`. All under gitignored `.temp/`.
- Runner prompt: `invoke meta-batch-slot-1 with a handoff naming test-live-batch`. Use `claude -p --output-format json '<prompt>' --dangerously-skip-permissions` with cwd set to the scratch root. `session_id` comes from the JSON result.
- Each run needs a fresh handoff JSON under the consumer `.spec/orchestrator/handoffs/` naming the worker and a dated log path with `YYYY-MM-DD-` prefix.
- Checker inputs: scratch consumer hook state, `effort-evidence.jsonl`, `effort-guard-decisions.jsonl`, and the consumer main transcript JSONL under `~/.claude/projects/`. Match blocks by `session_id` then `tool_use_id`. Error proof is `tool_result` with `is_error: true` whose content includes the reason code.
- Checksums: run `bun .claude/hooks/scripts/generate-checksums.ts` as the final write to the hook tree.

## 5. Do-not, reasons and exceptions

- Do not commit `.temp/` or `.spec/` artifacts. Reason: gitignored scratch data. Exception: none.
- Do not edit hook sources in this unit. Reason: checksums must be the last hook-tree write. Exception: none; return a mismatch if a hook bug blocks the live run.
- Do not use a below-floor host run. Reason: host is 2.1.280 with no older binary; fixtures prove that path. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no scratch commits, no hook-source edits, no below-floor live run, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Implement `run-effort-guard-live.ts` and run it once to produce `runs.json`. File plus AC1, AC2.
2. Implement `check-effort-guard-live.ts` and run it against the receipts to produce `live-run.json`. File plus AC3.
3. Regenerate checksums, verify `git status` shows no `.claude/settings.json` hook change, run the changed-test gate. File plus AC4.
4. Advisory size: 3 files, under 14 turns. Live `claude -p` runs may take minutes; use generous timeouts.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun ./.claude/workflow/scripts/run-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live
bun ./.claude/workflow/scripts/check-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live --receipts .temp/effort-dispatch-guard/runs.json
bun run hooks:typecheck
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted output and the paths to `runs.json` and `live-run.json`. Note any live-run flake and its retry.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
