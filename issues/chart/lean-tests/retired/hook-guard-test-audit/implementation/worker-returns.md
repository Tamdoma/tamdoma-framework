# Worker returns (folded into report.md at the end)

## T1-U1 (2026-12-05)
- Verdict file verdicts/t1-u1.md. 4 files, 33 cases: KEEP 27, TEXT 3, DUP 3. No whole-file delete. 3 plants (path-security 1 and 2, scan-section-shape-alignment 1), each with candidate red, catcher red and control green.
- Weak keep for the objection pass: T01c in typed-entry. The fixtures in handoff-inputs-checked are also read by validate-handoff-schema.test.ts.

## T2-U1 (2026-12-05)
- Verdict file verdicts/t2-u1.md. 15 files, 140 cases: KEEP 124, DUP 6, TEXT 4, NOFAIL 1. No whole-file delete. 6 valid plants. The partner-identity-1 logs are void: the sed edit matched nothing and they are not cited.
- Out-of-scope findings recorded for the report, not acted on:
  - override-validator.ts, recipe-validator.ts and run-manifest-validator.ts have no caller except their own tests.
  - validate-handoff-fixtures.ts is called only by its test.
  - design-create-mockup/subroutines/prep/variant-planner.md:111 is stale since e75f340a3e.

## R1 (2026-12-05)
- Commit 72c4dcac4e, cherry-picked to the lane. Changes git-ops.test.ts only. `check lane-r1-gitops: 0 implementation/check-lane-r1-gitops-1796454902689-373722.log`, 11 pass.
- T-H cause: the facts log was written once, before three admissions, so any admission more than 100 ms later read it as stale (NO_LOG predates this run). The fix already existed in 175c1bb938 (2026-11-25 22:18), which writes the log after each admission. All 9 rescues come before it.
  - Forced red under the old order: `check r1-th-forced-red: 1 …-1796454581021-278454.log`.
  - Forced green on HEAD: `check r1-th-forced-green: 0 …-1796454574938-277352.log`.
- git-ops timeout cause: `git add` of 300 files (about 2.7 ms) can finish before Bun's late 1 ms kill. Fix: an fsmonitor hook in the case's private repo blocks `git add`, so the deadline always fires first.
  - Forced red: `r1-gitops-forced-red: 1 …-1796454772105-319663.log`.
  - Forced green: `…-1796454772282-319804.log`.
  - Ignored-timeout break goes red: `…-1796454781609-320729.log`.
  - 200 reruns pass: `…-1796454795643-322802.log`.
- A's judgment on the `sleep 3` inside the fsmonitor hook: it is not a retry, wait or widened timeout, because the case still returns in milliseconds. It makes the planned deadline deterministic, so flaky 1a is not violated. The orphaned `sleep` lives at most 3 s.
- Verdicts in verdicts/r1.md:
  - unit-verdict-blocks: KEEP 9.
  - git-ops: KEEP 9, DUP 1 (risk data loss, plant done), NOFAIL 1 ("empty list is a no-op", no risk tag; O1 should judge whether it is risk-area).

## O1 (2026-12-05)
- r1.md: 3 objections, 1 reversal. git-ops "empty list is a no-op" NOFAIL became KEEP with risk data loss, because commitPhaseClose stages an empty list when every changed path is a deletion (step-commit.ts:653-685).
- t1-u1.md: 7 objections, 0 reversals.
- Limitation noted: deleting T05 leaves the `--json` CLI wrapper covered only by `sections:scan` in cheap. Nothing reads `--json`.

## T2-U2 (2026-12-05)
- verdicts/t2-u2.md: 137 cases, 33 deletes, 104 KEEP. 11 plants, each with candidate red, catcher red and control green.
- motion-probe-judgment is a whole-file delete (NOFAIL 7, CAUGHT 2).
- writer-proof and video-intake-recordings: replay cases are NOFAIL because they compare committed recording files with no product code. Tier-pin cases are CAUGHT by media-intake-spine (checkChildTier). Skill and log cases are CAUGHT by validate-yaml-frontmatter (extractFrontmatter).
- Limitations: the checkChildTier plant edited session-trace.ts in scratch only, never in the worktree. Unused logs plant-t2-u2-browser-policy-1-* and plant-t2-u2-context-pages-1-* stayed green with weak defects and are not cited. Deleting motion-probe-judgment orphans fixtures/motion-probe-judgment/, so F1's brief was extended to cover orphans of deleted tests.

## T2-U3 (2026-12-05)
- verdicts/t2-u3.md: 165 cases, 44 deletes, 121 KEEP. 22 plants, each with candidate red, catcher red and control green.
- secret-field-registry is a whole-file delete (DUP 2). Its catchers are pack-registry cases that this unit keeps.
- For O3:
  - 6 paths cases are GONE on dead exports (resolveDeliverable and resolveInWorkspace still exist but have no caller).
  - The Windows matrix case is NOFAIL because it only registers on win32.
  - The skill-invocation-guard plant restores a rule file deleted in 5627bf0424.

## X1 (2026-12-05)
- X1 commit 8909e90d0b, cherry-picked. A amended the pick to also narrow the stale header comment of handoff-inputs-checked.test.ts, so the script-written X1 trailer covers it. Lane commit is c765fb1975.
- 4 files edited, 7 cases removed (DUP 4, TEXT 3), 0 whole-file deletes, 1 reversed row skipped.
- Junit counts before and after: git-ops 11→10, handoff-inputs-checked 4→1, path-security 40→38, scan-section-shape-alignment 8→7. hooks:typecheck 0.
- Header-check run on the lane: `check lane-x1-hic-header: 0 …-1796455562773-582249.log`.
- A7 yield: implementation/yield-first-batch.md.
- X2 and X3 briefs now say that comments describing only removed cases are narrowed in the same edit.

## T2-U4 (2026-12-05)
- verdicts/t2-u4.md: 68 cases, 16 deletes (TEXT 14, NOFAIL 1, DUP 1), 52 KEEP, no whole-file delete.
- 1 plant (admission-skill-catalog): candidate red, catcher red, control green.
- analytics "apply script configures existing resources only" is KEEP with risk outside service: it is a text scan, but no plant could meet A2.
- strategy-output-relocation behavior cases are KEEP with risk data loss.
- blueprint-resolution is all-keep, so the wiring tokens stay.
- Noted for O3: two TEXT rows are loop-non-empty guards.
