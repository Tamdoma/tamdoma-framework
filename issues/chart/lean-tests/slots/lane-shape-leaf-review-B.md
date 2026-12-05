# lane-shape leaf review, slot B (2026-12-05)

## 1. Defects

- X1. `verify-area-lanes` criterion 2, "exactly one `--sequential` member". Core holds eight today: `core-lane-a..c`, `rest-a..d` and `test:meta-content-coverage`. This leaf owns only `core-lane-b`, so it cannot pass. Fix: "one new `--sequential` member, the heavy chain, whose direct children are the two serial area scripts".
- X2. `verify-area-collapse` criterion 9, same phrase. A light lane holding a root plus custom runners needs a wrapper script, and a `--sequential` wrapper is a second sequential member. Fix: "exactly one heavy chain", and a light area lane is one direct member that may sequence its root and runners.
- X3. Collapse criterion 9 makes the leaf record wall time. Its design `Exclusions` calls the same record a door step after landing. Fix: drop wall time from `Exclusions`.
- X4. Both leaves, "under the live `akrogon-land.slice` quota". A leaf's own runs sit in the leaf slice, the land run comes after the report, and V1 is a trial with a revert step. Fix: both runs in a transient scope carrying the quota the slice has that day, value recorded.
- X5. Both designs copy wiring 1a, 2a and T2 verbatim ("a few folder roots, one serial group", "run as one list"). `forks/wiring.md` holds no lane-shape correction, so two binding texts conflict. Fix: one correction entry there, copied into both designs.
- X6. Blocker `hook-guard-test-audit` sits at `implement`, stopped 12-05, in neither the salvage nor the retired list of cut-rule. Confirm it resumes, or drop it from `blocked-by` and `Consumes`.

## 2. Dropped by accident

- Y1. The old collapse brief said the serial members are decided "by script". Both new briefs drop it. A light root is a folder prefix, so a new heavy test lands there unseen. Restore it in lanes criterion 1 and collapse criterion 9.
- Y2. Old lane-split criterion 2 recorded core's longest script. New criterion 3 records only the new scripts. Restore it.

## 3. Verdict

Hand off after X1 to X4 and Y1. X5 and X6 are door fixes before handoff.
