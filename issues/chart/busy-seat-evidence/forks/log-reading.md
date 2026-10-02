# Log reading

## Question
Q1. How does the watch read a busy seat's log, given a raw 60-line tail is 108-235 KB?
- 1a: a new `scripts/log-tail.ts <path>` prints the last tool calls of any of the three formats as one short line each (tool, command or target, result or first error line), and the watch judges loops from that.
- 1b: the watch reads the raw tail itself with `tail`/`jq` on each fire.

Q2. What does observe print for a busy seat with no usable log (no `agent_session`, or a path not written yet)?
- 2a: `logA=-`; the watch then judges from `--source visible` and reports "no log".
- 2b: observe exits non-zero for that fire.

### Carries
- busy-evidence 1a and 2a (operator 2026-10-02, "1a | 2a |").
- No clock or elapsed trigger. Loop judgment stays with the watch agent, not code.

## Findings
- See forks/busy-evidence.md Findings for the size measurement, the pi probe and the missing-session observations.
- Research, better-than-training: claude and codex logs are found by id (claude `~/.claude/projects/<cwd with non-alphanumerics as ->/<id>.jsonl`, codex `~/.codex/sessions/<Y>/<M>/<D>/rollout-<ts>-<id>.jsonl`), pi by the path herdr gives.
- Operation proof, fixture capture per harness, 2026-10-02, operator's existing local logins (no env keys), each run in a fresh scratch cwd with prompt "Run the shell command `false` three times, one at a time, then run `echo done`. Reply with one word.":
  - claude 2.1.287: `claude -p "<prompt>" --model claude-haiku-4-5-20251001 --allowedTools Bash`, exit 0. Log at `~/.claude/projects/<cwd, each non-alphanumeric as ->/<session-id>.jsonl`. Assistant `tool_use` items carry `input.command` (`false` x3, `echo done`); user `tool_result` items carry `is_error` true with "Exit code 1" for the three `false` calls and false for `echo done`.
  - codex 0.160.0: `codex exec -s workspace-write --skip-git-repo-check "<prompt>"`, exit 0. Log at `~/.codex/sessions/2026/10/02/rollout-<ts>-<id>.jsonl`. Tool calls are `response_item` payloads `custom_tool_call` named `exec` whose `input` is code wrapping `tools.exec_command({cmd:"false",...})`; `custom_tool_call_output.output[1].text` is JSON with `exit_code` 1 x3 then 0.
  - pi 1.0.0: `pi -p "<prompt>"`, exit 0. Log at `~/.pi/agent/sessions/--<cwd>--/<ts>_<id>.jsonl`. `toolCall` named `exec` with `arguments.code` wrapping `tools.exec_command({cmd:"false",...})`; `toolResult.isError` is false for all four, and `content[0].text` is JSON with `exit_code` 1 x3 then 0.
  - Cleanup: the three session logs or folders and the scratch cwds were deleted and confirmed absent.
  - Limits: proves the current log shapes for one shell tool per harness and that non-interactive runs write the same session folders interactive seats use. Does not prove shapes for other tools (file edits, reads), which the leaf captures with the same commands, nor shapes of older harness versions.
- Operation proof, claude capture with file tools, 2026-10-02, claude 2.1.287, operator's local login: `claude -p "<prompt incl. read and edit note.txt>" --model claude-haiku-4-5-20251001 --allowedTools Bash,Read,Edit` in a scratch cwd, exit 0, note.txt edited to "bye". Log held `Bash` x4 (`false` x3, `echo done`), `Read` and `Edit` with `input.file_path`. Cleanup: session folder and scratch cwd deleted and confirmed absent. Limits: one run, current version only.
- Consequence for log-tail: on codex and pi a failed shell command is not a tool error; the exit code sits inside the `exec` output JSON. The script must read it there or it reports every failing command as ok.

## Taken
Operator 2026-10-02, verbatim: "1a | 2a |"
- Q1 1a: a new `skills/watch-issues/scripts/log-tail.ts <path>` prints the last tool calls of a claude, codex or pi session log as one short line each (tool, command or target, result or first error line); the watch judges loops from those lines. Reason: a raw 60-line tail is 108-235 KB per seat per fire, in three formats. Foreclosed: 1b, raw tail read by the watch. The script summarizes only and never judges "stuck".
- Q2 2a: observe prints `log<seat>=-` for a busy seat with no `agent_session` or an unwritten path; the watch judges that seat from `herdr agent read <pane> --source visible` and reports "no log". Reason: a missing log is an observed normal state, and one seat must not stop the fire. Foreclosed: 2b, failing the whole observe run.
