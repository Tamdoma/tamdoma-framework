## A7 first-batch yield (R1 + T1-U1)

- Date: 2026-12-05. Commit: 8909e90d0b.
- Audited: 6 files, 53 cases (R1: unit-verdict-blocks 9, git-ops 11; T1-U1: handoff-inputs-checked 4, path-security 15, scan-section-shape-alignment 8, typed-entry 6).
- Whole-deleted files: 0.
- Edited files: 4 (git-ops, handoff-inputs-checked, path-security, scan-section-shape-alignment).
- Cases deleted: 7. DUP 4 (git-ops 1, path-security 2, scan-section-shape-alignment 1), TEXT 3 (handoff-inputs-checked). CAUGHT, GONE, NOFAIL 0.
- Cases kept: 46 (one reversed from NOFAIL to KEEP by objection: git-ops `gitStageFiles: empty list is a no-op`).
- Cases cause-fixed (R1 `fix` fields): 2. unit-verdict-blocks T-H (fixed earlier at 175c1bb938, proven by forced red/green logs) and git-ops `gitStageFiles: timeoutMs is honored and failures never throw` (b8c13cabc9).
