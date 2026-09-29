# Design: step-commits

## Binding decisions, verbatim

### commit-design (framework chart phase-commits, operator 2026-09-28)

2 (round 2). Should commits be made by code, or by the agent following instructions?
- 2a (recommended) Code commits the moment a step finishes, on the current branch including main, real step name and position, no co-author. Queue, auto-branching and auto-merging deleted.
- 2b The agent commits by instruction.
- 2c Keep the queue and patch it.

3 (round 2). What files go into each commit?
- 3a (recommended) Only the files that step declared as its own outputs. Steps with no outputs commit nothing.
- 3b Everything changed since the last commit except state and secrets.

4 (round 2). How often should it commit?
- 4a (recommended) Every time any worker finishes: batch, repair or whole step.
- 4b Only when a whole step finishes.


Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

Answers 2a, 3a, 4a. Reason: no delay means no wrong names, own outputs keep operator edits out, every finished worker commits for "fast and often". Foreclosed: 2b, 2c, 3b, 4b.


### Excluded decisions
- Framework development commits stay with akrogon implement and merge.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: the blocklist keeps `.claude/.env` and tokens out of every commit.
- No vanity tests: tests run real git in a temporary repository.
- Negative and edge cases: criteria 3 and 5.
- End to end: criterion 5 drives the real hooks against a temporary repository and records its path.

## Leaf architecture

Owned surfaces: `hooks/infrastructure/{git-signals,git-config,git-messages,git-ops,hook-state-core,hook-state-checkpoint}.ts`, `hooks/posttool/{posttool-core,posttool-skill,skill-completion,posttool-git-executor,subagentstop-skill,posttool-taskstop-skill}.ts`, `hooks/pretool/pretool-skill.ts` and `hooks/scripts/effort-evidence-reconcile.ts` completion calls, `_shared/scripts/batch-lane.ts` with affected handoff validation, producer fixtures and contracts, `.claude/settings.json` only if a hook budget changes, `workflow/scripts/{git-executor,advance-phase}.ts`, `package.json` script entry, `.claude/docs/validation.md` mentions, hook tests, `hooks/checksums.json`.

Held disagreement: C proposed committing every changed file under a dispatch's `outputs.deliverable_dir`. B showed batches share one directory (`batch-lane.ts:169-195`), so that would sweep a sibling batch's work. The contract takes B's exact per-dispatch file list and keeps the directory rule only for phase handoffs that declare nothing narrower.

Exclusions: no remote push. No change to phase advancement rules.

Dependencies: none. `manual-gate-entry` also edits advance and checkpoint code. Whichever lands later rebases.
