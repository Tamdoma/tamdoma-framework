# Guard shape

## Question

Q1. What keeps the release publisher from running outside the framework repository?
Research: better-than-training, GitHub docs read 2026-12-15 (https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions): GitHub's own example for this case is a job condition on `github.repository`, and a job whose condition is false is skipped and reports Success. It left one mechanism to weigh against weaker ones.

- O1. A condition on the `publish` job: the repository full name must be `Tamdoma/tamdoma-framework`. Reason: one line, no step starts elsewhere. Cost: after a rename the job skips quietly until the line is changed.
- O2. A condition on the owner, the fork flag, a step, or a check inside release-build.ts. Reason: none adds cover over O1. Cost: each leaves a case open (same owner with another name, a clone that is not a fork, earlier steps that still run).
- O3. Delete the file from consumers through the updater. Reason: removes the file. Cost: reopens the 2026-12-14 decision (update-dropped-paths) that edited workflows are kept.

### Carries

- Signposts 2a, 3a, 4a.
- issues/chart/label-period-coverage/slots/merged/map.md chart 2 (P7 to P10) and its rebuttal R3.

## Findings

- Positions came from the shared map exchange. No separate notes batch was run. See issues/chart/label-period-coverage/slots/merged/map.md.
- `.github/workflows/release-branch.yml` is the only workflow on main, and its `publish` job has no condition (main 4b52ec7220).
- Other users of the file name: release-build.ts (drops it from releases) and three updater fixtures. Only `release-strip.fixtures.ts` reads the live file (section workflow-shape). None relies on the job having no condition.
- R3 stands: the workflow and its fixture are both stripped from the release, so a guard-only merge makes no new release commit.
- Standing dissent: none.

## Charting proofs

- 2026-12-15, free, local, no identity. `bun guard.ts` in the session scratch folder with GitHub's published evaluator `@actions/expressions` 0.3.62: `github.repository == 'Tamdoma/tamdoma-framework'` gives true for Tamdoma/tamdoma-framework and false for Tamdoma/client-site, someone/tamdoma-framework and someone/client-site. Cleanup: scratch only. Limits: the expression alone, not a hosted run, and no consumer push was made.
- 2026-12-15, free read with the logged-in gh account. `gh api repos/Tamdoma/tamdoma-framework` gives full_name Tamdoma/tamdoma-framework, and run 49373283047 logs `repository: Tamdoma/tamdoma-framework` with job publish success. Limits: shows today's name, not a later one.
- 2026-12-15, free, local. `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` on main 4b52ec7220 passes all six sections in 0.4 s, workflow-shape included. Limits: shows the kept test runs, not the new assertion.

## Taken

A's pick under Full autopilot, 2026-12-15, not operator words: O1, decided by evidence and signpost 2a.

The `publish` job in `.github/workflows/release-branch.yml` carries `if: github.repository == 'Tamdoma/tamdoma-framework'`. The kept workflow-shape section in `release-strip.fixtures.ts` also asserts that condition. After the merge, the door reads that the publish job ran and was not skipped.

Rejected: O2 (leaves cases open), O3 (signpost 3a, a settled decision).
