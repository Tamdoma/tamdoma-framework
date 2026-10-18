# Typed skill entry

## Question
Q1: When the operator types a handoff skill as a slash command, which skips the Skill pretool, what happens?
- Refuse before any work and point the operator to the Skill tool (A,B).
- Register it at prompt submit so the declared-output window opens as usual (C).

### Carries
- Keep skill-fork-lifecycle's per-worker completion lock (B).

## Findings
- Only `pretool-skill.ts:375-381` opens the declared-output window (openDeclaredOutputAuthority, `declared-output-window.ts:16`). Typed slash commands skip it, and `validate-log-route.ts:92-99` blocks the log write at the end (A,B,C).
- A refusal at log-write time comes after the work is done (B).
- Before choosing: one real host probe showing which hook sees a typed slash command and with what payload (B).
- Host documentation (raw quotes in [INTAKE.md](../INTAKE.md) Agent findings): a typed `/skill` bypasses PreToolUse and fires UserPromptExpansion with `command_name` and `command_args`, and `decision: "block"` stops it before it expands. No hook can rewrite it into a Skill call. A refusal can come before any work, which answers B's timing concern. The real host probe is still owed before handoff.
- Line `pretool-skill.ts:375-381` above is from 2026-10-15. Re-locate by function (`openDeclaredOutputAuthority`) at `e5c0d452d`.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md). Option "Refuse before any work" (A,B). C's register-at-submit option is rejected below.

1. Block at UserPromptExpansion when `command_name` resolves, aliases included, to a registered skill whose argument kind is handoff (`skill-registry.ts:242`, `:331`, `:381`). The reason tells the operator to have the agent dispatch it through the Skill tool. No record and no window are opened. Positional, setup and unrelated commands pass (A,B).
2. Rejected (A,B): registering at UserPromptSubmit. That hook cannot replace the prompt (docs), and a typed command never reaches the Skill pretool that opens the window.
3. Limit (A): the interactive block display was seen in the p7 pane but not saved. The `-p` block (p2) is captured, and p7 shows the same expansion payload in auto mode.

Dissent: none open.

### Probes
Record: [EVIDENCE.md](../probes/EVIDENCE.md) H1.
- Commands: p1 `claude -p "/probe-skill hello" --setting-sources project --model claude-haiku-5-5 --output-format json`, p2 the same with the hook replying `{"decision":"block","reason":"probe: typed skill refused, dispatch through the Skill tool"}` to UserPromptExpansion, and p7 interactive in auto mode typing `/probe-skill hello`.
- Identity: the operator's local Claude Code login. Version 2.1.302. Date 2026-10-17.
- Result: UserPromptExpansion carries `command_name`, `command_args`, `command_source` and `expansion_type: slash_command` (p1, p2, p7). The block ends p2 with `num_turns: 0` and "UserPromptExpansion operation blocked by hook: …", and no event follows.
- Cleanup: files only in the session scratchpad, logs copied to `probes/`.
- Limits: item 3, one host version.
