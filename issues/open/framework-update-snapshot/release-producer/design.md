# Design: release-producer

## Binding decisions, verbatim
- Ownership, Q2: "ship it, it's the only thing that makes /seed-issue send to the correct upstream" (2026-09-21). Release stays main minus issues/. akrogon.yaml, CLAUDE.md, README.md, learnings/, .github/ ship. muse-audit.md is deleted from the framework ("that was temporary"). Foreclosed: producer strip list beyond issues/, per-file ownership table, JSON merging of root files. Carry: one-time LF normalization of framework files at the producer, now an evidenced check with renormalization only where CRLF is found. (B: P2, the live index shows 6,276 `i/lf`, 19 `i/none`, no CRLB)
- Ownership, round 2 Q2: "2a". Removal of retired top-level paths belongs to snapshot-updater; this leaf only retires muse-audit.md.
- Excluded: Mechanism Q1, Local edits Q3, Gates Q4, Spec boundary Q5, Transition Q6 and round 2 Q1, Measurement Q7, and the architecture document rule (moved to snapshot-updater because `test/root-artifacts.fixtures.ts:540` asserts the protected-root list in that document and snapshot-updater deletes that test). (B: P4)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no user-visible flow, no secrets, no auth. Tests are the existing repository checks. Negative case: the eol check is run and its output recorded whether or not it finds anything; a no-op is a valid recorded result. (B: P2)

## Leaf architecture
Owned surfaces: `muse-audit.md` (deleted), any tracked file naming it outside `issues/`, and the line endings of tracked files outside `issues/` that the check reports as CRLF or mixed. (B: P1) No other file.
Interfaces: none. `release-branch.yml` is read, not changed (lines 30-38 publish main minus issues/).
Exclusions: no change to the updater skill or its tests, no change to `.gitattributes`, no architecture document change, no consumer repo touched, nothing under `issues/`.
Dependencies: none. Runs in parallel with snapshot-updater.
