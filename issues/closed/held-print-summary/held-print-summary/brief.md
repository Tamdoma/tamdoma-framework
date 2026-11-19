# Brief: held-print-summary

## What

One pure render helper beside `readLiveHeldFiles` in `.claude/hooks/infrastructure/step-commit.ts` turns the live entries of one pruning read into the automatic held print:

- Entries are grouped by reason, step and skill. An entry marked missing on this read never joins a group: it prints today's full line with ` (missing)`.
- A group with one path prints today's full line unchanged.
- A group with several paths prints one line: `held: <reason> — <N> paths under <deepest shared folder> (step <step>, skill <skill>)`, or the count with no folder when the paths share none.
- When any group has several paths, one last line names `bun .claude/hooks/scripts/held-files.ts` for the full list.
- An empty live list prints nothing.

The four automatic print points use it instead of `readLiveHeldFiles().lines`: `.claude/hooks/userprompt/userprompt-controls.ts` `handleCheckpoint` and `handleCheckpointOverride`, `.claude/hooks/infrastructure/hook-state-tracking.ts` `takeCompletionNotices`, and `.claude/workflow/scripts/advance-phase.ts` after an advance. `.claude/hooks/scripts/held-files.ts` keeps printing every entry's full line. The entry type `readLiveHeldFiles` returns carries its path. The held-line sentence in `.claude/workflow/orchestrator/invoke-contract.md` says the automatic points print the grouped list and the reader prints every path. What holds, what commits, pruning, the stored list and every block stay as they are.

## Why

Tamdoma/tamdoma-framework#699: each checkpoint answer and each drained completion notice appended the whole held list, one line per path; 363 paths (318 from one paused walk) made 114 KB of hook context that Claude Code moved to a file, so the checkpoint message showed only in a 2 KB preview. The list exists so a skill never reads only "passed" while files are held (#580); a grouped list keeps that purpose with one line per group of held paths sharing reason, step and skill, plus one per newly missing path; there is no fixed ceiling. (B)

## Done-criteria

1. With 318 held paths sharing one reason, step and skill plus one path in another group, the checkpoint hook output (approve and skip), a drained completion notice and advance-phase stdout each print the primary message, one group line with count 318 and its shared folder, the single path's full line and the reader-command line, and each prints the same number of held lines with 3 or 318 paths in the big group. Before the change each prints 319 held lines.
2. A lone held path prints exactly today's full line at the four points, and no reader-command line is printed when no group has several paths. A group whose paths share no folder prints its count with no folder. (B)
3. Two sibling untracked paths deleted from disk while held (D) both print as full lines with ` (missing)` at the automatic point that first reads them, and neither prints on the next read.
4. With the list empty, none of the four points prints any held text, and a call that drains no notice adds none.
5. `bun .claude/hooks/scripts/held-files.ts` still prints every held path as a full line with the same 318-plus-one state.
