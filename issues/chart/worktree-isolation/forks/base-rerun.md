# Base rerun placement

## Question
Q1. Seats build base-rerun worktrees by hand from skill text (check-issue SKILL.md:63, merge-issue SKILL.md:73) in mktemp dirs, and one leaked (/tmp/akrogon-1000/base3-WyLx). Should akrogon own a verb that creates the base checkout at the store, installs, runs the command and removes it in finally, with the baseline commit supplied and recorded by the caller?

### Carries
- boundary Taken 2a (stack and base reruns use the same store and guard). migration Taken 2a (reconciler sweeps leafTemp).
- slots/migration-C.md P7, Q-b. slots/migration-rebuttal-B.md R6: baseline choice stays with the lifecycle caller. Which baseline (old leaf base vs current main) is the akrogon main-health chart's question (sources/main-health-from-framework/addendum-stale-base.md).

## Findings
Sources: slots/rerun-{A,B,C}.md, rerun-merged.md, rerun-rebuttal-{B,C}.md (2026-10-10).
- base3-WyLx: registered, detached at 5cb74c3c6, 2.0 GB, clean, made 16:08 by the dist-capture-disk review seat; on tmpfs, so a full RAM copy (C).
- Seven /tmp/akrogon-1000/batch-* dirs (2026-10-06) are akrogon test debris: in-process tests do not set AKROGON_LEAF_TEMP_ROOT (C P7).
- Base checkouts are made and removed by seat prose (check-issue:63, merge-issue:73); 14 records show differing paths and cleanup. No akrogon outflow reaches them (A,B,C).
- Exact command, args and relative cwd are required; a config check name cannot express single-file scope (B F1, C R1).
- merge-attempts.jsonl is append-only in akrogon and its schema has merge-only fields, so base runs get a sibling `issues/base-runs.jsonl` (C R2).
- The leaf folder is outside every worktree and already holds and retains logs, so base logs go to `<leaf>/implementation/base-<id>.log` (C R3, B F3).
- Command completion and verified removal are separate facts; the record tracks the checkout until absence is confirmed, and a dead pid alone never authorizes deletion over migration 2a's safety rules (B F4).
- Location guard before allocation, own-node_modules guard after setup (B F5).

## Taken
- 1a: `akrogon base-run` owns the base checkout: record line in `issues/base-runs.jsonl` written before `worktree add` (repo, leaf, slot, parent attempt if any, supplied base sha, exact command, args, relative cwd, pid, boot_id, start), location guard before allocation, detached checkout in the store, copyfile setup and constructed env with the leaf's current `.env` generation, own-node_modules guard after setup, AKROGON_BASE set to the base, log at `<leaf>/implementation/base-<id>.log`, end and exit status recorded, removal in finally and removal confirmation recorded. The migration 2a reconciler removes an unconfirmed base entry only under its safety rules. Caller supplies and judges the baseline; the verb never chooses it. Both skill paragraphs become one command line. akrogon in-process tests set AKROGON_LEAF_TEMP_ROOT inside their fixture. Operator, 2026-10-10.
- Foreclosed: 1b prose plus reconciler, named-check form, persistent base checkout, base inside leaf scratch.

## Interface with akrogon red-base-wait (2026-10-10)
Consumer contract: caller supplies the baseline (pre-merge: the leaf's AKROGON_BASE, merge: the exact stack target), exact command, args and scope. The verb runs fresh every time and prints the log path and completion status on stdout. Matches 1a. Open point for leaf writing: a merge-time run belongs to a merge attempt, not one leaf, so the log location and `leaf` field take the attempt's issue folder there.
