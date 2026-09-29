# Commit design

## Question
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

### Carries
- Round 1 question 6 (remove auto phase commits) was answered with a request: "But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed."
- Operator rule: commit messages never carry a co-author.
- Correction (A): the round 1 claim that auto-commits never run on main was wrong. `git-executor.ts:79-144` branches off main first.

## Findings
- Blind answers `slots/fork-commit-B.md`, `slots/fork-commit-C.md`, rebuttals `slots/fork-commit-rebuttal-B.md`, `slots/fork-commit-rebuttal-C.md`.
- C and A: synchronous commit in code. B: coordinator commits by instruction. C countered that advance-phase and checkpoint clear are scripts with no agent turn (`advance-phase.ts:553`, `hook-state-checkpoint.ts:269`).
- A first recommended 3b. B and C showed it sweeps untracked and operator files (`git-ops.ts:169-205`) and can exceed the hook budget (`settings.json:127`), so A flipped to 3a.
- B raised the cadence question (4).

## Taken
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

Answers 2a, 3a, 4a. Reason: no delay means no wrong names, own outputs keep operator edits out, every finished worker commits for "fast and often". Foreclosed: 2b, 2c, 3b, 4b.
