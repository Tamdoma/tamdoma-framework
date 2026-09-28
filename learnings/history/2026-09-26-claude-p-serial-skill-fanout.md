# 2026-09-26: claude -p runs one turn's Skill calls sequentially

## Case

batch-lane-trace trial run `d8ba21d-20260926T180905Z` emitted all five `meta-batch-slot-N` Skill calls in one model turn (tool_use stamps within ~2.5s) in a single `claude -p` session. The five pretool hook captures landed ~3 minutes apart (20:19:15 / 20:22:15 / 20:25:22 / 20:28:34 / 20:31:28, one session id), each immediately after the previous worker's result. Every forked receipt embedded the worker's final `result` with no `background` field. Overlap computed from hook mtimes was negative (start > end).

## Evidence

- Consumer captures: `issues/worktrees/batch-lane-trace/.temp/batch-lane-trace/d8ba21d-20260926T180905Z/consumer/.temp/hook-capture/pretool-toolu_*.json` (run worktree, gitignored).
- Host: `claude -p` 2.1.280, subscription, five distinct `background: true` slot skills.
- The passing trace used five concurrent `claude -p` processes instead (one slot each) and measured ~3 minutes of genuine five-way overlap.

## Learning

In `claude -p`, parallel tool_uses in one turn resolve sequentially: each forked Skill receipt arrives after its worker finishes, so in-session dispatch overlap is unmeasurable from hook events. The 2026-09-18 fork-concurrency lesson (distinct skill names launch together) describes interactive routing, not `-p`. A live harness needing genuine simultaneity must fan out across processes, one launcher session per slot, and derive overlap from cross-session hook timestamps on the same host clock.
