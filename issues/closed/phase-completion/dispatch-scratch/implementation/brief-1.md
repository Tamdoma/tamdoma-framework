# Brief-1: fork Edit capture fixture (dispatch-scratch unit 1)

## 1. Goal

Produce the recorded fork Edit payload the R6 replay needs. Plan D8, acceptance AC5-setup. No code changes in this unit.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/fixtures/window-caller-identity/worker-edit.json` exists and is a fork Edit payload carrying both `agent_id` and `scratchpad_dir`, with `hook_event_name` PreToolUse and `tool_name` Edit.
2. Provenance is recorded in the worker return: Claude Code version from `claude --version`, method used (genuine capture or authorized fallback with reason), and field-set comparison against `worker-interactive.json` (same set, or the exact differing keys when the capture wins).
3. Existing fixtures (`worker-interactive.json`, `main-interactive.json`, `worker-print.json`) are byte-identical to before.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/window-caller-identity/worker-interactive.json` (identity-field shape to match; copy this pattern)
- `.claude/hooks/posttool/dispatch-costs.ts` (captureHookStdin, lines 15-27: env gate, output path)
- `implementation-brief-skill-folder/ponytail.md` is at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read it before editing
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Create one file: `.claude/hooks/validation/../tests/fixtures/window-caller-identity/worker-edit.json`, i.e. `.claude/hooks/tests/fixtures/window-caller-identity/worker-edit.json`.
- Payload shape (from the live `worker-interactive.json`): `session_id`, `transcript_path`, `cwd`, `scratchpad_dir`, `prompt_id`, `permission_mode`, `agent_id`, `agent_type` (general-purpose), `effort`, `hook_event_name`, `tool_name`, `tool_input`, `tool_use_id`. For Edit, `tool_input` is `{file_path, old_string, new_string}` targeting a path under the scratchpad.
- Capture mechanics: with `TAMDOMA_CAPTURE_HOOK_STDIN=1` the Write/Edit entry calls `captureHookStdin('pretool-write', raw)`, which writes `.temp/hook-capture/pretool-write-<tool_use_id|agent_id>.json` under the repo the session runs in.

## 5. Do-not, reasons and exceptions

- Do not modify any existing fixture; the replay compares field sets against them, and silent edits void the comparison. Exception: none in this unit.
- Do not invent a new identity shape; sibling-fork derivation in the later test unit assumes the recorded identity fields. The only authorized deviation is a genuine live capture whose field set differs, which per the design replaces the fixture shape and must be recorded key by key. Exception: none beyond that.
- Do not change scope or any interface; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing the change.
- Do not run the full suite (`hooks:verify`, `hooks:selftest`); run only the section 7 command. Exception: none.
- Restated: no existing-fixture edits because the comparison must stay valid; no invented identity shape because the test unit derives siblings from it (genuine differing capture excepted and recorded); scope/interface changes go back as a mismatch unless B revises the brief; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criterion 2) Record `claude --version` output first.
2. (Criteria 1-2) Attempt a genuine capture: in a temp dir (mkdtemp, never the live worktree), export `TAMDOMA_CAPTURE_HOOK_STDIN=1`, run one interactive `claude --dangerously-skip-permissions` session that dispatches one fork performing one Edit of a file under the printed scratchpad, then collect the `pretool-write-*.json` capture. Bound this attempt to about one third of the turn budget.
3. (Criteria 1-2) Authorized fallback when genuine capture is infeasible here: copy `worker-interactive.json` to `worker-edit.json`, set `tool_name` to Edit and `tool_input` to the Edit shape against a scratchpad path, keep every identity field identical, and state in the return that the fixture is derived and why capture failed.
4. (Criterion 2) Diff top-level keys of the new fixture against `worker-interactive.json`; record same-set or the differing keys.
5. (Criterion 3) `git status --short` shows exactly one new file; `git diff --stat` shows no modification to existing fixtures.
6. Run the section 7 command and paste results.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command for this unit.

## 8. Done-when, evidence and report

Done when the new fixture exists with Edit shape and both identity fields, provenance plus the field-set comparison is recorded, existing fixtures are untouched, and the section 7 command result is pasted. No end-to-end artifact beyond the fixture path. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
