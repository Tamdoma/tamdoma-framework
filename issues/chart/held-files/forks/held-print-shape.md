# Held print shape

## Question

This round decides what the automatic held-file messages look like. The held list is the framework's record of output files a step could not prove it owns, so it did not commit them (built for #580, where billable records were lost silently). Today every held path is printed as its own line each time a checkpoint is answered, a completion notice is delivered or a phase advances; 363 paths made a 114 KB message that Claude Code moved to a file, hiding the checkpoint answer.

### 1 · What do the automatic messages print?

The four print points are `userprompt-controls.ts` `handleCheckpoint` and `handleCheckpointOverride`, `hook-state-tracking.ts` `takeCompletionNotices` (used by the prompt, PreToolUse, PostToolUse and PostToolUseFailure hooks) and `advance-phase.ts` after an advance. The reader command `bun .claude/hooks/scripts/held-files.ts` prints the full list on request. No code parses `held:` lines; people and agents read them.

Research: better-than-training · inspected code at 38d6fe113 and the closed leaf `issues/closed/hold-report/held-file-list/design.md` (read 2026-11-18) · the binding says readers "print the live list" so "a skill no longer reads only passed while files are held" · the purpose holds with a grouped form, the per-path wording is what #699 shows wrong. model-knowledge · searches for a published Claude Code hook-output size limit found only the reporter's observed "Output too large (101.9KB)" · no source gives a byte number, so no option rests on a byte threshold.

- **1a (recommended)** One line per group of held paths sharing reason, step and skill. A group with one path prints today's line unchanged. A group with several prints the reason, the count, the deepest shared folder, step and skill. When any group has several paths, one last line names the reader command. All four automatic points use the same helper; the reader command keeps every path. Wins because size now follows the number of steps, not files, and a lone billable file still shows by name. Cost: tests that assert the full list at the print points are rewritten.
- **1b** Full list while small, count only above a byte budget. Cost: two forms, a byte number with no source, and above the budget a new single billable hold loses its reason and step.
- **1c** Print only the current walk's holds. Cost: hides another walk's billable files, the #580 failure.

```text
1a (363 holds)
held: changed since baseline: untracked — 318 paths under
  seo/satellite-network/<net>/ (step content-review, skill
  write-review-copy)
held: outputs never frozen — 43 paths under seo/<site>
  (step seo-spider-crawl, skill test-audit-technical-seo)
held: commit pending at phase close — <one path> (step ..)
held: changed since baseline: dirty-tracked — <one path> ..
full list: bun .claude/hooks/scripts/held-files.ts
```

Pitfalls avoided: a group count hiding a billable path is removed by single-path groups keeping the full line and the reader command still printing every path (done-criterion); the summary skipping the pruning read is removed by building it from `readLiveHeldFiles()` entries (design); tests pinning text are removed by asserting the property: output size does not grow with paths in one group, every group's reason, step and count appear, and the reader still lists all (signpost 4a); empty list prints nothing, as today (done-criterion).

### 2 · Does advance-phase stdout get the summary too?

`advance-phase.ts` output returns to the agent as Bash tool output, the same context the hooks fill. The binding asked advance-phase and the notice to call the same helper.

- **2a (recommended)** Yes, same summary. One form at every automatic point.
- **2b** Keep it full. Cost: one flood path stays, and two forms exist.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: a practitioner could say changing a closed leaf's binding wording without the operator is overreach. The change keeps the binding's stated purpose and its four print points, and #699 is the seed showing the per-path form wrong; the amendment is recorded here for the operator. B dissents on both: B keeps the full list below a byte budget and leaves advance-phase stdout full, citing the literal per-path wording. C proposed a 10-group cap; D and E accept a cap only with a closing remainder line, and 1a needs none because groups are bounded by steps times reasons.

### Carries

Signposts 2a, 3a, 4a, 7a (forks/signposts.md). Held-file-list bindings (issues/closed/hold-report/held-file-list/design.md): one list by path, liveness at read time with pruning, printed at four points, an ignored path stays listed, `held-files.ts` is the runnable reader.

## Findings

- Reproduced at head (A,B,C,D,E): 363 holds gave 364 lines, 42 to 109 KB by path length (B, C, D, E).
- No code acts on `held:` lines (B, C, D, E). `takeCompletionNotices` feeds four hook channels (C).
- Tests asserting the full list at print points: `.claude/hooks/tests/held-files.test.ts` (C6 and neighbours), `checkpoint-skip.test.ts`, `step-commit-baseline.test.ts` (B, C, D, E).
- Lock note: 1a amends the readers wording of the held-file-list Taken, keeping its purpose (D G4, E K2).
- Merged notes: slots/map-merged.md; rebuttals slots/rebuttal-{B,C,D,E}.md.

## Taken

A's picks under full autopilot, not operator words: `1a 2a`.

- 1a: decided by signpost 2a (removal over adding: no new state, no threshold) and the operator value of simplicity: one form, size bounded by steps, lone paths named. Group key: reason, step, skill. Single-path group keeps today's line. Multi-path group: reason, count, deepest shared folder, step, skill. Closing reader-command line when any group is collapsed. No group cap. Reader command unchanged and full. Rejected 1b (two forms, unsourced byte number, hides reason), 1c (#580 failure). Standing dissent: B (full list under a byte budget).
- 2a: decided by one form at every automatic point and the binding's shared-helper line (H6). Rejected 2b. Standing dissent: B.
- Recorded for the operator: this amends the held-file-list readers wording ("print the live list") to a grouped live list at the automatic points; the purpose and the four points stay.
- Final-shape check, 2026-11-18 (slots/final-check-{B,C,D,E}.md): all accept with corrections, adopted as binding (peer findings, no new mechanism):
  - P1 (B, C, D, E): an entry marked missing never collapses into a group; it prints its own full line with ` (missing)` on the read that marks it, keeping the shown-once binding.
  - P2 (B, C, D, E): growth claim corrected. Output grows with the number of distinct (reason, step, skill) groups, not with paths inside a group. Reasons that carry error text (`freeze failed: <error>`, `<reason>; enumeration failed: <error>`) can make one group per distinct error; recorded as a named limit, no fixed ceiling claimed, no cap.
  - P3 (C, D): when a group's paths share no folder, the line prints the count with no folder.
  - P4 (B): the grouping reads the typed entries of the one pruning read; the returned entry type carries its path.
  - Standing dissent after the check: B keeps a project-owned byte budget with a reader pointer on overflow (F3).
- Leaf review, 2026-11-18 (slots/leaf-review-{B,C,D,E}.md), corrections adopted as binding (peer findings, no new mechanism):
  - L1 (B): the growth statement counts groups plus newly missing paths; no fixed ceiling is claimed.
  - L2 (D): the missing case is for untracked paths; a deleted tracked file shows as a change and stays listed, as today.
  - L3 (C, D, E): the helper is re-exported through `hook-state.ts`, the facade its callers import; existing single-path print assertions stay, new cases are added.
