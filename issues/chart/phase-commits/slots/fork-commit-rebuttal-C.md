# fork-commit rebuttal C

Agree with Today, the root cause, and 1a. Two holds.

## Hold on 2a (everything changed since the last commit)
- No lag does not make the diff this phase's work. The staging set includes every untracked file in the tree (git-ops.ts:182-185), so operator edits, parallel slot output and scratch files land under the phase name.
- 1a keeps a commit at the checkpoint gate (hook-state-checkpoint.ts:269). That fires after a human-gate phase with no deliverables (satellite-network-v2.md:61-64), so 2a would commit whatever the operator touched while the gate was open, which is #93 again without the lag.
- The commit runs inside a hook with an 8s budget (settings.json:127). A whole-tree add has no bound. A path list from the manifest does.
- Keep 2b. Phases with no outputs commit nothing.

## Hold on 1b (coordinator commits by instruction, no code)
- Two of the three close sites have no agent turn to carry an instruction. The checkpoint clear runs in the hook path (hook-state-checkpoint.ts:265-272) and advance-phase is a script (advance-phase.ts:553-556).
- An instruction is skipped whenever the agent skips it, and nothing records the miss. The queue at least logged failures (git-executor.ts:55-73). 1b removes the log with the mechanism.
