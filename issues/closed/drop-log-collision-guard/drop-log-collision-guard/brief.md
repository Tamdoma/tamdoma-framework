# Brief: drop-log-collision-guard

## What

Delete the `log-collision` PreToolUse guard in `pretool-skill.ts`. A Skill dispatch whose declared log path already holds a DONE log is admitted, and posttool still credits only a log written after that dispatch opened.

## Why

The guard refused legal re-dispatches: drifted batch units in #995, the documented rerun in #957, and earlier #433 and #496. Posttool's stale-log rule (`isStaleLog`) already refuses to credit an old log to a new dispatch, so the guard is a duplicate veto.

## Done-criteria

1. A Skill dispatch whose declared `log_path` holds a DONE log is admitted by the pretool Skill hook.
2. When that second dispatch completes without rewriting the log, its completion is blocked with the `NO_LOG` evidence that the log predates the run, and the phase does not advance. (C) When it rewrites the log, the dispatch completes once and the phase advances once.
3. A PreToolUse refusal in one worktree is still recorded in the shared block ledger. (C)
4. No code path emits the `log-collision` code, and no comment under `.claude/` gives the guard as a reason for current behavior. History under `issues/` and `learnings/` stays. (B,C)
