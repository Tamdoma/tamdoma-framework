# Brief: typed-entry-refusal

## What
When the operator types a slash command that resolves, by name or alias, to a registered skill whose argument kind is `handoff`, the framework refuses it at UserPromptExpansion before the skill expands. The reason tells the operator to have the agent dispatch it through the Skill tool. No record and no window are opened, and every other command expands as before.

## Why
Only the Skill pretool opens a dispatch record and its declared-output window. A typed `/skill <handoff>` bypasses PreToolUse, so the skill runs its work and then every write of its declared log is refused with `log-facts-context-missing`. When an earlier agent call had registered the same handoff, the typed run leaves that record open and a later agent rerun is refused by the DONE-log collision guard (#241).

## Done-criteria
1. Typing a handoff skill with its handoff path, by its name or by an alias, is refused before the skill expands: no model turn runs, no dispatch record or output window is written, and the refusal tells the operator to have the agent dispatch it through the Skill tool.
2. A typed positional skill, a skill with no valid argument kind, and a command that names no registered skill expand as before.
