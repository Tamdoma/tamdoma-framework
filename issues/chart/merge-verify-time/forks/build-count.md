# Chain build count

## Question

Q1. Should the verify also run fewer chain builds: drop the chain steps from the determinism child run 2, share one build between the two bun tests and `chain-negative`, and remove the dev-source render pass?

### Carries

- [chain-evidence.md](chain-evidence.md) Taken: the audited pass replays bound recordings, no live tools.

## Findings

- 7 `chainRunBuild` calls per verify (A,C; map-merged E3).
- Measurement, A, 2026-10-28, scratch worktree at origin/main 66fd8aee6, `bun test --isolate .claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` (one `chainRunBuild`), lighthouse and blepsis wrapped to log each call's duration: test 147.99 s; lighthouse 17 calls 135.85 s (15 page audits about 8.5 s each, plus `--version`); blepsis 14 `extract_text_style_evidence` calls 11.02 s; everything else (two renders of two sites, step plumbing) about 1.1 s. Scratch worktree removed after the run. Limits: one run on a host also running the merge lane; render share measured by subtraction.
- So live tools are 99% of a chain build. With replay, all 7 builds together cost about 8 s.
- Run 2's chain outputs are outside the D13 compare (A,B,C); removing them needs a dependency trace and changes the runner's step plan (B,C) for about 2 s.
- The two bun tests and `chain-negative` assert different criteria owned by different leaves (C).

## Taken

A's pick under autopilot, 2026-10-28.

No change to the build count. Reason: the measurement shows the cost was the live tools, not the builds; once the replay lands, the remaining builds cost seconds, and removing them would touch the determinism plan and three owners' criteria for no material gain. Removing over adding favours not touching working proofs. Rejected: run-2 chain skip (2 s for a D13 trace and a mode split), shared build (couples criteria), dev-source pass removal (seconds, needs a consumer trace). A changed its own map position (2a/3a) on this measurement. Consultants: C and B picked the run-2 skip on the 293 s estimate the measurement replaces; their check on this shape is recorded in [final-check](../slots/final-check-B.md) and [final-check](../slots/final-check-C.md).
