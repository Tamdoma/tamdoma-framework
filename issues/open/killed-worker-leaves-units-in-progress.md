# Seeded Issue

## Observed Behavior

When the operator stopped the five execution workers, each had one unit marked `in_progress` in `manifest.yaml` with no page file on disk:

- commercial-cleaning-elmwood-park-nj
- commercial-cleaning-franklin-lakes-nj
- commercial-cleaning-hasbrouck-heights-nj
- commercial-cleaning-leonia-nj
- commercial-cleaning-little-ferry-nj

Manifest state after the kill: 40 complete, 5 in_progress, 143 pending. Pages on disk: 40. The two agree only because every worker happened to mark `complete` after the Write, not before.

`batch-writer.md` Recovery Pattern says a re-run "skips units that are already complete or failed" and "only pending units are processed". Step 2.1 checks `status !== 'pending'` and skips. An `in_progress` unit is therefore skipped forever on re-run, even though nothing was written. The manifest has no way to distinguish "being written by a live worker" from "abandoned by a killed worker", and there is no completion event for async agents (learnings L1) that could reset it.

There is also no check that a `complete` entry has a file behind it, or that a file on disk has a `complete` entry. Status and artifact can drift in both directions and nothing reconciles them.

## Expected Behavior

Re-running a batch after a kill writes exactly the units that have no page file, and nothing else.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, after the operator stopped all five workers.

## Reproduction Context

Start a batch-writer, kill it after its first `in_progress` update and before its Write, re-dispatch the same batch.

## Urgency

High for the next step of this project: the operator wants to re-run only what is not written yet, and the manifest cannot express that.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Step 2.1, "Recovery Pattern"
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `unit-not-pending` block for unit execution
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` — L1, L5
