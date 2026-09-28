# Brief-6: activate capture fixture (session-lease unit 6)

## 1. Goal

Produce the recorded `admin-activate-workspace` PreToolUse payload the R5 replay needs. Plan D10, acceptance 12 setup. No code changes.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json` exists and is a Skill PreToolUse payload with `tool_name` Skill, `tool_input.skill` `admin-activate-workspace`, plus `session_id`, `tool_use_id`, and `transcript_path`.
2. Provenance is recorded in the worker return: Claude Code version from `claude --version`, method used (genuine capture or authorized fallback with reason), and field-set comparison against `run-a-pretool.json` (same set, or the exact differing keys when the capture wins).
3. Existing fixtures in `subagent-stop-completion/` are byte-identical to before.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/subagent-stop-completion/run-a-pretool.json` (shape to match; copy this pattern)
- `.claude/hooks/posttool/dispatch-costs.ts` `captureHookStdin` (env gate, output path)
- `.claude/skills/admin-activate-workspace/SKILL.md` frontmatter (positional skill name)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Create one file: `.claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json`.
- Payload shape from `run-a-pretool.json`: `session_id`, `transcript_path`, `cwd`, `prompt_id`, `permission_mode`, `effort`, `hook_event_name` PreToolUse, `tool_name` Skill, `tool_input` `{skill,args}`, `tool_use_id`. For activate, `tool_input.skill` is `admin-activate-workspace` and `args` is the positional input string.
- Capture mechanics: with `TAMDOMA_CAPTURE_HOOK_STDIN=1` the pretool entry calls `captureHookStdin('pretool',raw)`, writing `.temp/hook-capture/pretool-<tool_use_id>.json` under the repo the session runs in.

## 5. Do-not, reasons and exceptions

- Do not modify any existing fixture; the replay compares field sets against them. Exception: none.
- Do not invent a new payload shape; sibling derivation assumes the recorded fields. The only authorized deviation is a genuine live capture whose field set differs, recorded key by key. Exception: none beyond that.
- Do not change scope or any interface; return a mismatch with evidence instead. On auth failure return a mismatch naming the operator login action instead of inventing payloads. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: no existing-fixture edits because the comparison must stay valid; no invented shape because the test derives siblings from it (genuine differing capture excepted and recorded); auth failure returns as mismatch naming login, never invented payloads, unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criterion 2) Record `claude --version` output first; probe auth with a trivial `claude --print` prompt from the worktree.
2. (Criteria 1-2) On auth success attempt genuine capture: in a temp dir (mkdtemp, never live worktree), export `TAMDOMA_CAPTURE_HOOK_STDIN=1`, run one interactive session dispatching `admin-activate-workspace`, collect the `pretool-*.json` capture. Bound to about one third of the turn budget.
3. (Criteria 1-2) Authorized fallback when capture is infeasible: copy `run-a-pretool.json`, set `tool_input.skill` to `admin-activate-workspace` and `args` to a positional string, keep every other field identical, state derived plus why.
4. (Criterion 2) Diff top-level keys against `run-a-pretool.json`; record same-set or differing keys.
5. (Criterion 3) `git status --short` shows exactly one new file; no modification to existing fixtures.
6. Run the section 7 command and paste results.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command for this unit.

## 8. Done-when, evidence and report

Done when the new fixture exists per criterion 1, provenance plus the field-set comparison is recorded, existing fixtures are untouched, and the section 7 result is pasted. No end-to-end artifact beyond the fixture path. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
