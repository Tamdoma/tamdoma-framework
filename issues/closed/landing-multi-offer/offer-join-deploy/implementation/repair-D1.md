# Repair D1: head recheck + prep known-routes (B-F4, B-F7 deploy-core half)

## 1. Goal

Recheck the production head after the deployment wait (B-F4) and feed known running routes into the prep gate comparison (B-F7). Refines D5/D4/D11.

## 2. Numbered acceptance criteria

1. `runJoinBringUp` re-reads the branch head via `githubClient.getBranchHead` immediately after `pollJoinDeployment` returns; on mismatch with the recorded candidate sha it halts `JOIN_HEAD_MOVED` naming candidate and new head, before evidence write, live-commit persist, and route checks.
2. `runJoinPrep` passes `joinRoutesFor(config, offers, offerSlug, configPath)` as `knownRoutes` to `compareSites` (signature from unit G1: `compareSites(live, candidate, declared, knownRoutes?: string[])`).
3. New test: head moves during the poll (first branch read returns candidate, post-poll read returns another sha) → `JOIN_HEAD_MOVED`, no live-commit advance, no evidence file. Fail-first: red on unfixed code (stale candidate persisted). Extend the branch-head stub to a sequenced behavior; keep existing head tests green.
4. New test: real `runJoinPrep` in an isolated repo where a known running route (from liveness routes) has no built HTML in either build → gate passes with that route in `notBuilt`. Control: a live-built route dropped from the candidate still halts `UNCHANGED_OUTPUT_FAILED`. Follow existing `materializeJoinRepo` patterns.
5. Full `deploy-core.test.ts` green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runJoinBringUp` poll section, `runJoinPrep` compare call, `joinRoutesFor`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`compareSites` `knownRoutes` param, landed by G1)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (join bring_up stubs, `materializeJoinRepo`, existing head-moved test)
- Leaf `plan.md` check-fix notes B-F4/B-F7 (binding rules copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: G1 landed (the `knownRoutes` parameter). Wave 3.
Owns: `scripts/deploy-core.ts`, `test/deploy-core.test.ts`. No other file.
Consumes: G1's `compareSites(live, candidate, declared, knownRoutes?: string[])` (default `[]`; known-but-in-neither non-declared routes append to `notBuilt`). Produces: rechecked bring_up, known-routes prep.

## 5. Do-not, reasons and exceptions

- Do not touch the gate library or its fixtures; G1 owns them and already landed. Reason: independent picks. Exception: none.
- Do not change poll, evidence, or route-check behavior beyond the recheck insertion point. Reason: minimal diff. Exception: none.
- Do not weaken existing tests. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `runJoinBringUp` recheck for criterion 1; sequenced-head test for criterion 3 with fail-first red.
2. `runJoinPrep` knownRoutes pass-through for criterion 2; notBuilt + deletion-control tests for criterion 4.
3. Full `deploy-core.test.ts` for criterion 5.
4. Run section 7 command.

Advisory size: about 2 files and under 16 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
