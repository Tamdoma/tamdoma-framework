# Brief: pending-log-semantics

## What
The pending-log rule stops wedging after a killed fork, ignores in-flight forks, clears only on a full read, and errors on log collisions.

## Why
Intake A57, A87, A78, A84. `hooks/infrastructure/enforcement/rules/pending-log-read.ts` blocks at five calls with no cancel path; `posttool-read.ts:23-49` clears on any Read of the path, even partial; `pretool-skill.ts` allows a DONE log to be overwritten.

## Done-criteria
1. Killing a fork clears its window and pending entry in `hook-state-tracking.ts`; forks still running are exempt from the block.
2. `posttool-read.ts` clears the entry only when the Read covered the log frontmatter (no `limit`/`offset` excluding it); `skill-log-template.md` frontmatter carries a `result` block so a frontmatter read is enough.
3. `pretool-skill.ts` rejects a handoff whose log path already holds a DONE log.
4. Tests for the four behaviors live in `.claude/hooks/tests/` next to the modules they cover; hooks:verify passes.
