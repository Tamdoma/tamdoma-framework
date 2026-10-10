# Base rerun merged notes, 2026-10-10

Sources: slots/rerun-{A,B,C}.md.

## Stock (A,B,C)
- base3-WyLx: registered, detached at 5cb74c3c6, 2.0 GB (1.4 GB node_modules), clean, made 16:08 by the dist-capture-disk review seat (C: report.md:61). On tmpfs, so a full RAM copy (link count 1) (C).
- Seven /tmp/akrogon-1000/batch-* dirs from 2026-10-06 are akrogon test-fixture debris; their gitfiles point into deleted test repos, not registered here (A,B,C). In-process akrogon tests do not set AKROGON_LEAF_TEMP_ROOT (C P7, helpers.ts:47).
- Inflow: seats from skill prose (check-issue:63, merge-issue:73); 14 records describe base reruns with differing paths and cleanup (C). Outflow: same seat's last prose step only. cleanupMerged and removeLeafTemp are keyed to the leaf and never reach a base checkout (A,B,C).
- Class: checkout lifetime is owned by a seat turn (C, A, B).

## Pick (A,B,C): one akrogon verb owns create, setup, run, record, remove
- Placement: the store (boundary 2a), detached at the caller's `--base` sha, recorded, never chosen (A,B,C). Copyfile reflink at the store costs ~0 B vs 1.4 GB RAM on tmpfs today (C).
- Inputs: same constructed env and setup as leaf checks (A,B,C); the base gets the leaf's current dispatch `.env` generation, not a fresh root copy (A,B).
- Guard: same ancestor and own-node_modules guard, after setup (B D2, C Q-d).
- Record before `worktree add` with pid and boot_id; finally removes; the migration 2a reconciler sweeps a base entry whose record has no end and a dead pid or other boot_id (C P1, B D3, A).
- Seat cites the record instead of describing the run; both skill paragraphs shrink to one line (A,B,C).
- Caller judges cause and lifecycle ending; the verb returns evidence only (B R7, C P4).

## Where slots differ
1. Command form: exact caller command, args and cwd (A, B Q6: skills require exact-command reruns) vs a named check from config (C).
2. Record home: sibling `issues/base-runs.jsonl` (C Q-a, safer than merge-attempts which mergeTurn reads) vs a general record not tied to merge attempts (B E9). A silent.
3. Log home: leaf folder (C) vs outside the checkout, owner and retention defined (B Q5).

## Rejected (A,B,C)
Prose plus reminder; reconciler only (cannot tell a running base from a leak without an owner record); create-only verb; persistent shared base checkout; base inside leaf scratch; runner choosing the baseline.

## Pitfalls
- Kill between add and finally: record-first plus reconciler (C P1).
- Historical base lacks copyfile bunfig: runner applies the install policy (B R3); setup already comes from root config (migration Findings).
- test_changed on base needs AKROGON_BASE: verb sets it (C P4).
- akrogon tests leak into real leafTemp: tests set AKROGON_LEAF_TEMP_ROOT (A, C P7).
