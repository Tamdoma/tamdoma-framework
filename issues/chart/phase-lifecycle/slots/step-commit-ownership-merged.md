# Step commit ownership: merged notes

## Q1 options
- **Baseline + frozen list (A).** Record per-path state and content hash under the declared outputs at admission (`-uall`). At verified completion freeze the files new or changed since baseline. Commit only that list. Works for every writer with no writer changes. Cost: admission capture, dispatch-record storage, three callers changed.
- **Writer file lists + baseline (B).** Candidates come from exact declared files, unit outputs and log `inventory`. A directory-shaped output commits only files the writer listed. Baseline protects earlier work. Cost: `inventory` becomes mandatory for automatic commits, every directory-output writer (Bash and scripts too) must report. Until updated, those commits hold.
- **Baseline only, rescanned at commit (rejected, A,B).** Absorbs edits made after completion and concurrent writers.
- **Writer lists only (rejected, A,B).** Whole-file commits absorb earlier dirt in the same file.
- **Write/Edit event journal (rejected, A,B).** Misses Bash and scripts.
- **Narrower `deliverable_dir` only (rejected, A,B).** C4 removes `/seo/`, but a run folder can still hold old files.

## Agreed mechanisms (A,B)
- Admission baseline with content identity, not status letters or mtimes.
- Freeze the commit set with hashes at verified completion. Checkpoint approval and `advance-phase` commit that frozen set, never a fresh scan. Drift holds.
- A file dirty or untracked at baseline and changed during the step holds. No patch splitting.
- Directory pathspecs never reach `git add`. Exact files only.
- Hold is its own result. It does not consume the commit key (`step-commit.ts:139-147` marks the key first today).

## Q2 (A,B)
Hold the commit with reason and paths. Leave worktree and index untouched. Phase progression unchanged, matching the delivered contract (`issues/closed/phase-commits/step-commits/brief.md` criterion 4). Never commit ambiguous files with a warning.

## Evidence
- `step-commit.ts:66-88` work items else whole `deliverable_dir`, `:157-180` status, stage, commit (A,B).
- `skill-completion.ts:342-351`, `hook-state-checkpoint.ts:333-338,380`, `advance-phase.ts:850-869,919` rescan at commit time (A,B).
- `hook-state-core.ts:285-293` windows hold roots and times, no baseline (A,B).
- `log-facts.ts:451-452` `units[].outputs` and `inventory` are optional (A,B).
- Delivered brief criteria 1 and 3 allowed the whole-directory shortcut, so the new rule replaces it explicitly (B).
- Only 3 skills declare directory-shaped `outputs_written`, but most phases commit via `deliverable_dir` because they have no work items (A).

## Where slots differ
- Concurrent writers in one folder. A: detect overlapping open dispatch windows on the same roots and hold the overlapping files. B: baseline cannot attribute concurrent writes, so require writer lists and reject known overlap.
- Cost of B's pick. A: mandatory `inventory` stops auto commits for most skills until each writer reports. B: the self-report is a trusted contract that bounds candidates, worth the writer changes.
