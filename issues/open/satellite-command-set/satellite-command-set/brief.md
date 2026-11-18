# Brief: satellite-command-set

## What

1. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` drops its hand lists `satelliteSkillNames` and `satelliteAliases`. The public command set is every `admin-satellite-*` skill whose front matter says `user-invocable: true`, read from the skill folders at run time. (B,C,D)
2. Checks that become true by construction (the skill exists, it is user-invocable) are removed. The check that each skill's front matter `name` equals its folder stays, over the derived set. (B,D)
3. One check stays that the operator header, rendered by the exported `renderNetworkHeader`, and the public set's primary `satellite-*` aliases name the same commands, both ways. (B,D)
4. The `learnings/LESSONS.md` line for `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md` is removed, and that history file gets `Applied <date> by <commit>: the blueprint test derives satellite commands from skill front matter`.

## Why

#664: the test's lists hold 11 names and miss `admin-satellite-republish`, so a new operator command is never checked. The skill registry and front matter already define the set; the hand lists are copies. `admin-satellite-network-decommission` is an internal handoff worker without `user-invocable: true` and is not an operator command.

## Done-criteria

1. The blueprint test passes on the unmodified tree, with `admin-satellite-republish` in the derived set and no hand list. Proof: `bun run test:satellite-network-blueprint` passes on the leaf's head. (A,B,C,D,E)
2. A new public skill missing from the header, and a header command no public skill provides, each fail the test by name. Proof: the leaf report runs the test in the leaf worktree with uncommitted edits, first adding a synthetic `admin-satellite-*` skill with `user-invocable: true` that the header lacks, then adding a header-only command, shows each failure naming the command, and restores the files. (B,D)
3. The lesson stops: its `learnings/LESSONS.md` line is gone and the history file carries the Applied line. Proof: the diff.
