# Host probes: dispatch-records

Claude Code 2.1.302 (`~/.local/share/mise/installs/claude/2.1.302/claude`), 2026-10-17, local Claude Max login of the operator's machine (no keys used or stored), model claude-haiku-5-5, `--setting-sources project`, scratch project with only the logging hook in [project/settings.json](project/settings.json) and [project/log-hook.ts](project/log-hook.ts). Probe skills: [probe-skill](project/probe-skill.SKILL.md), [probe-fork](project/probe-fork.SKILL.md), [probe-bgbash](project/probe-bgbash.SKILL.md), [probe-nest](project/probe-nest.SKILL.md). `-p` runs used [project/run.sh](project/run.sh) or the same command form, and interactive runs used a tmux session per probe, killed by exact name after the run. Nothing was written outside the session scratchpad. A secret-pattern grep over this folder found nothing.

Row numbers are line numbers in `hook-logs/<probe>.log`. Transcript rows are in [transcript-extracts.txt](transcript-extracts.txt), binary strings in [binary-extract.txt](binary-extract.txt), and denial counts in [denial-kinds.txt](denial-kinds.txt) and [auto-denials.txt](auto-denials.txt).

Recordings for leaf proofs: the hook logs keep a field subset of each event's stdin ([log-hook.ts](project/log-hook.ts)): ids, `permission_mode`, `background_tasks` whole, `tool_response` as a JSON string cut at 400 characters and `last_assistant_message` cut at 200. They drop `effort`, `cwd` and `session_crons`, which the captured fixture `.claude/hooks/tests/fixtures/subagent-stop-completion/run-a-subagentstop.json` shows. [transcripts/](transcripts/) holds the unmodified transcripts, gzipped, named `<probe>-<role>-<agent id>`: p6, p10, p11 and p12 forks and children, the p14 subagent, and the p5 and p8 main transcripts. They were copied 2026-10-17 from `~/.claude/projects/<scratch project>/`, and a secret-pattern grep over them found nothing.

| Probe | Mode | What ran |
|---|---|---|
| p1, p2 | `-p`, default | typed `/probe-skill hello`, p2 with a block reply |
| p5 | `-p`, dontAsk | main-lane Skill call denied by mode |
| p6 | interactive, auto | fork with one background Agent child |
| p7 | interactive, auto | typed `/probe-skill hello` |
| p8 | interactive, default, `ask` rule on Skill | operator chose "No" |
| p9 | interactive, auto | p6 again with the meta reader (lost rows, see limits) |
| p10 | interactive, auto | fork with one background Bash shell |
| p11 | interactive, default, tools allowed | p6 again without handback |
| p12 | interactive, auto | fork, child, grandchild, all background Agents |
| p13 | `-p`, dontAsk | Skill call inside a subagent (it ran, no denial) |
| p14 | `-p`, deny rule `Skill(probe-skill)` | Skill call inside a subagent, denied |

## Facts

- H1 typed entry. p1 rows 1-3 and p7 rows 1-2: UserPromptSubmit, then UserPromptExpansion with `command_name: probe-skill`, `command_args: hello`, `command_source: projectSettings`, `expansion_type: slash_command`. p2 replied `{"decision":"block","reason":…}` (log-hook.ts lines 23-24) and its result ([p2-typed-block.out.json](hook-logs/p2-typed-block.out.json)) is `num_turns: 0` with "UserPromptExpansion operation blocked by hook:\nprobe: typed skill refused, dispatch through the Skill tool\n\nOriginal prompt: /probe-skill hello". p2 has no event after row 2. The interactive block display was seen in the p7 pane but not saved.
- H2 denials. A denied call fires PreToolUse and then no PostToolUse or PostToolUseFailure (p5 rows 2-3, p8 row 2, p14 row 4). Its tool_result entry in the calling transcript is `is_error: true` and carries the host field `toolDenialKind`: `permission-rule` (p5 line 23 with `permissionDecision.reasonType: mode`, p14 agent transcript line 16 with `reasonType: rule`) and `user-rejected` (p8 line 23).
  - The host defines the field (binary-extract.txt): "non_execution_kind is the harness-stamped reason an is_error:true result did not carry the tool's own execution output (user-rejected / permission-rule / automode-* / interrupted / cancelled); absent means the tool ran to completion." The enum is `user-rejected`, `permission-rule`, `automode-blocked`, `automode-unavailable`, `automode-parsing-error`, `interrupted`, `cancelled`. `interrupted` and `cancelled` are set by `cQe` on an abort, which can happen mid-execution, and `interrupted` text says "its outcome is unknown".
  - This machine's transcripts hold 3292 stamped entries from 2.1.263 to 2.1.302, all `is_error: true`, including 1972 in subagent transcripts (denial-kinds.txt). Skill calls carry `permission-rule` (551), `cancelled` (4), `interrupted` (3) and `user-rejected` (1). No `automode-*` stamp on a Skill call was found. 142 `automode-blocked` stamps exist on other tools.
  - A Skill call inside a subagent writes its result to that agent's transcript, not the main one (p14). The hook event carries the main `transcript_path` plus `agent_id` (p6 rows 5, 7, 10).
- H3 forks stop many times. Every turn end fires SubagentStop for that agent: waiting stops (p6 row 9, p10 row 8, p11 row 9, p12 rows 9 and 13), stops after a child's report (p6 rows 14 and 16), stops after the worker's own handback (p6 row 20, p10 row 14, p12 rows 27 and 34), and stops after a resume that followed the handback (p12 rows 35 and 38). SubagentStart fires with the same `agent_id` on each resume caused by a report or notification (p6 rows 12 and 15, p10 row 11, p11 row 17, p12 rows 22, 26, 28 and 36). The handback-enforcement re-prompt fires none: p6 row 16 (stop without handback) is followed directly by row 17 (the handback call).
  - A worker resumes after its own handback when a late child notification arrives. p12 child `ad2ef0edec8c32125` handed back at row 25, stopped at row 27, resumed at row 28, and its second handback was refused at row 31 ("Nothing was sent: your report was already delivered"). Fork `a51b1a3611114e9dc` handed back at row 32, stopped at row 34, resumed at row 36 and stopped at row 38.
  - A worker can resume after a stop with no running child and no handback (p6 row 14 then row 15, 21 ms later), as B's rebuttal X3 shows.
  - Without handback (p11, default mode) the fork resumed when its child stopped (row 16, then row 17), wrote its file (rows 18-19) and stopped at row 20 with `end_turn` (transcript line 34).
- H4 receipts and the running list. An async Agent launch is PostToolUse Agent with the launcher's `agent_id` and `tool_response {isAsync:true, status:"async_launched", agentId:<child>}` (p6 row 7, p11 row 7, p12 rows 7 and 12). A background Bash is PostToolUse Bash with the launcher's `agent_id` and `tool_response.backgroundTaskId` (p10 row 6). A foreground Agent's PostToolUse comes after the child finished (`status: completed`, p14 row 6).
  - SubagentStop and Stop `background_tasks` are session-wide `{id, type: subagent|shell, status, …}` and list the stopping agent itself as running (p6 rows 13 and 20, p12 row 38). The background shell was listed running at the fork's waiting stop and gone at its final stop (p10 rows 8 and 14).
  - A waiting agent can be missing from the list: the main Stop at p10 row 10 omits the waiting fork `a9d813455d4e72a30` (B's rebuttal F1). A resumed agent was listed while it ran (p12 row 34 lists `ad2ef0edec8c32125`).
  - `agent-<id>.meta.json` `finished` turns true at waiting stops too (p9 19:02:09, p11 rows 10-16), so it is not a terminal marker.
- H5 handback. The binary gates it on auto mode plus a flag: `function YPs(e){return e.mode==="auto"&&dpt()}`, where `dpt` reads `CLAUDE_CODE_SENDMESSAGE_HANDBACK` or the flag `tengu_lively_waffle` (default true). A run that ends without it is re-prompted with "[handback-send-enforce]" at most 3 times (`ZPs=3`, p6 row 16 then 17). A successful handback is PostToolUse SubagentHandback with the worker's `agent_id` and `tool_response.success: true` (p6 rows 11 and 18, p10 row 13, p12 rows 21, 25 and 32). The stop right after it has an empty `last_assistant_message` (p6 row 20, p10 row 14, p12 row 34), and the run's last assistant entry is the handback tool_use with `stop_reason: null`, followed by its result with `toolEndsTurn: true` (transcript-extracts p6 lines 40-41, p12 fork lines 32-33). Non-auto runs have no handback (p11 transcript, p3).
- H6 a tool event inside a subagent carries the main session's `transcript_path` plus `agent_id` (p6 rows 5-18). The framework already derives the agent transcript as `<dirname(transcript_path)>/<session_id>/subagents/agent-<agent_id>.jsonl` (`.claude/hooks/posttool/posttool-taskstop-skill.ts:102-107`), and SubagentStop carries `agent_transcript_path` with that value (p6 rows 9-20).
- H7 the fork transcript wait polls for `end_turn` (`effort-evidence.ts:405-422`, added 2026-09-23 in `60c6d09b9`).
- Parent notifications (p10 transcript lines 43 and 66): the waiting stop gives "Agent … is waiting on its own background work", and the final one gives "A task-notification fires each time this agent stops with no live background children of its own. The user can send it another message and resume it, so the same task-id may notify more than once."

## Limits

- One host version, one model, one machine. `toolDenialKind`, `background_tasks` and the handback gate are undocumented host internals. They can change in a later version.
- p6 and p9 logged by read-modify-write and lost rows. p9 lacks the fork's last stop. p10 to p14 used append-only writes.
- No `automode-*` denial of a Skill call was captured. The field is present on 142 `automode-blocked` results for other tools.
- No interactive run with the handback flag off was made.
- One nested chain (p12) at depth 3. Background kinds other than Agent and Bash (Monitor, Workflow) were not probed.
- Docs: in non-interactive mode "the launching subagent doesn't wait", so a `-p` fork does not resume when its children end.
