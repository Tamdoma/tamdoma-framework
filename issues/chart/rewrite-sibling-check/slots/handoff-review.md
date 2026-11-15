# Handoff review: rewrite-sibling-check (#617)

Written and answered by A under autopilot (operator switch-on 2026-11-13, CHART.md Autopilot), 2026-11-14. Destination framework (/home/ivan/Work/infra/tamdoma/framework), `akrogon pull` ok (7 open issues), `akrogon preflight` exit 0, HEAD 5ea2048d4a (changes since the charting facts at 10d79e7a75 touch only batch-lane.ts type declarations, none of the leaf's lines).

## Tree

```
issues/open/rewrite-sibling-check/
  ISSUE.md   (slots a, b: claude, claude-opus-5-5, medium; N1)
  rewrite-copy-review/{brief.md, design.md, readiness.yaml, state.yaml}
```

One leaf, one outcome: the removal and the review step land together, since removal alone leaves the rewrite lane with no repeat check (map, A,B,C,D). blocked-by: none. sources: [Tamdoma/tamdoma-framework#617] (completion closes it).

## Audit

- Forks: sibling-owner (Q1 operator, Q2 to Q5 A's picks, corrections 1 to 3), selection-scope (folded), recording (A's picks). Fog: none.
- Criteria in ownership, no test file, assertion, count or merge_checks command. Live-run criteria 3 to 6 name their fresh-run property (3: review between writer sync and extraction; 4 and 5: a planted cross-page repeat and create after review; 6: the lane sentence is the changed input and the asserted plant); serial order is named in the brief (clean committed HEAD, one fixture tree).
- Key parts per criterion:
  1. Rewrite item equals create item: batch-lane-rewrite test 4 (11 pass at 10d79e7a75).
  2. None (grep).
  3. Proofs:
     - VALID with `unit_ids`: K5.
     - `--units` record and check: B's run, 3 pass.
     - Earlier-phase admission: K10. Stale completion: K11.
     - The overlay draft: K12.
     - `reviewHandoff` passes `unit_ids` through: D's read of capture-review.ts:304-309.
  4. `what-to-expect` bodies reach page JSON: D's read of the recorded sports-injury.json. Snapshot keys become `hashes-<key>.json`: C's read of `writeRecording`. Selected-only structure guard: B's run.
  5. Create emits exactly edited units: K9. The recorded create prints nothing: capture-website.ts:799-801.
  6. Kept recordings stay valid: the free check (recording Findings) and the write-batch key check (design).
  7. Text only.
- Stale writer records block nothing: K4 restated (completion-check.md:44) plus K1.
- Grant: N1 consumer detail 2026-11-14 in forks/signposts.md `## Needs`.
  - At most 1 rewrite capture (7 sessions) and 1 review/website capture (2 sessions). 9 sessions, about USD 5.1, inside N1.
  - Temporary trust entries are removed by each capture, with an absence check.
  - Free preflight before the first paid run.
- Human prerequisites: none.
- Peer leaf review: B, C, D (slots/leaf-review-*.md) and one recheck (slots/leaf-recheck-*.md). Every finding was applied.

## Answer (A)

Hand off as drafted.
