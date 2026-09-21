# Transition

## Question
Q6 How does a consumer on an older updater reach the new one?

### Carries
2026-09-18 lock (issues/closed/framework-update-single-skill/chart/forks/transition.md): "this has to be inside of one command", forwards at every old path for one release, two-line bootstrap foreclosed. Operator 2026-09-21: architecture reopened.

## Findings
(A 2026-09-21) Consumer generations: All American Carpet Cleaning has the single-skill runner and the remote; clinique-la-roya, corporate-site, north-fork-radiance have the five-skill chain and no tamdomasource remote; website has the five-skill chain and the remote. The single-skill runner imports every module statically at startup (run-factory-update.ts:4-13, no dynamic imports), so it survives its own files being replaced by the merge and can run one last time against a release that contains the new script. The five-skill chain relies on the 2026-09-18 forwards, which exist in the current release and were fixture-tested. Under Q2 nothing is stripped, so the old merge sees only ordinary upstream changes.

## Taken
Q6: "6a" (2026-09-21), after "don't get bogged down into tamdomasource: I can update tamdoma source on all of them. I just need to make sure this is simple, and not complex." Each consumer runs its current updater one last time; the 2026-09-18 forwards stay one more release, then are deleted; no bootstrap line; remote setup is the operator's. Foreclosed: documented bootstrap, two-release sequence.

## Findings, final check (2026-09-21)
(B, accepted by A) Static imports keep the first old process alive, but any post-merge halt (schema halts at run-factory-update.ts:503-520, reconcile or commit failure at :541-542,791-796) tells the operator to rerun with old flags, and that rerun loads the new runner. The five-skill forward at admin-fetchmerge/scripts/run-root-artifact-merge.ts:7-10 spawns the new runner with `--resume-paused-merge` after the old merge started. Both cases hand a paused release merge to the new runner. The report-only forwards (admin-schema-sync, admin-apply-framework-update SKILL.md:33) read spec reports. Open question carried to round 2.

## Taken, round 2 (2026-09-21)
R2 Q1: "1a". For one release the new script treats a paused merge whose MERGE_HEAD is the framework release as: `git merge --abort`, ignore unknown legacy flags, proceed with the snapshot. The two report-only forward skills become one-line superseded notices. Fixtures cover one single-skill consumer with a forced post-merge halt and one five-skill consumer through its forward. Foreclosed: keeping the old runner and modules alive for a release.

## Leaf review merge (2026-09-21)
B's U1–U5 accepted: the new updater lives at the existing path `scripts/run-factory-update.ts` so both legacy forwards reach it; legacy options are accepted by name and arity; the release SHA is resolved before the abort exception; `--check` never aborts. Held disagreement recorded in the snapshot-updater design: the five-skill chain's remaining steps are agent-interpreted, so the forward prints a terminal notice and the fixture proves the tree survives a later `run-delta-scan.ts` attempt.
