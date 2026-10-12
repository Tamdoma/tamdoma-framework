# Step commit ownership: notes, Slot A

Read 2026-10-12 at HEAD `23cd3d8c9`. Baseline pick formed before B returned; the frozen list and overlap hold were refined after reading B.

## Q1 pick
Dispatch-start baseline scoped to the step's declared output paths, with content identity. At admission record, for every path under the declared outputs, whether it was absent, clean tracked, dirty tracked or untracked, with a content hash for the non-clean ones. Use `-uall` enumeration so an untracked directory is listed file by file. At verified completion compute the files new or changed since that baseline and freeze that list with content hashes in the dispatch record. Commit only that frozen list. Checkpoint approval and `advance-phase` commit the frozen list, never a fresh scan. A file dirty or untracked at baseline and changed during the step is held, since a whole-file commit cannot split the earlier author's changes.

Reason: works for every writer (Write, Edit, Bash, scripts) with no writer changes. Most phases commit through `deliverable_dir` because they have no work items (`step-commit.ts:66-88`), so a rule that needs writer-supplied file lists would stop automatic commits for nearly every skill until each writer is updated. Only 3 skills declare directory-shaped `outputs_written` entries, and the log `inventory` is optional (`log-facts.ts:451-452`).

Cost: capture at admission (pretool-skill output-window open), persist baseline plus frozen list in the dispatch record, change all three commit callers to read the frozen list.

## Q1 rejected
- Writer-supplied file lists as the only source: optional today, self-reported, and Bash/script writers must remember to report. Making it mandatory stops auto commits for most skills until every writer is updated.
- Write/Edit event journal: misses Bash and scripts.
- Narrower `deliverable_dir` only: C4 removes the `/seo/` trigger but a run folder can still hold old files.

## Q1 evidence (better-than-training, 2026-10-12)
- `step-commit.ts:66-88` work items else whole `deliverable_dir`; `:157-166` status intersect; `:175-180` stage and commit.
- Callers: `skill-completion.ts:342-351`, `hook-state-checkpoint.ts:333-338` + `:380` (rescans at approval, possibly much later).
- Output windows hold roots and times, no file baseline `hook-state-core.ts:285-293`.
- Verification already resolves route `outputs_written`, unit outputs and log inventory `deliverable-verification.ts:286-290`.

## Q1 pitfalls
- Another dispatch writes into the same declared folder during the window: detected at commit by comparing open dispatch windows with overlapping roots and times, and the overlapping files are held.
- Approval long after completion absorbs later edits: frozen list plus hash check at commit, drift holds.
- Hook deadline: baseline scoped to declared roots and blocklist; capture failure holds the commit, never downgrades.

## Q2 pick
Hold the commit with a named reason and the affected paths, leave worktree and index untouched, keep phase progression unchanged. A hold is a distinct result from disabled, duplicate, nothing-changed and git failure, and does not consume the commit key.

## Missing question
None beyond B's Q3-Q5, which this pick answers: pre-dirty file edited holds, overlap is detected and held (not forbidden), hold does not block progression.
