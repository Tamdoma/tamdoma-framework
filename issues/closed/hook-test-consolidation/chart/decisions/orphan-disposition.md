# Which orphan and failing files are deleted, folded, or wired?

## Question
For each of the 15 candidates (11 unwired plus 4 behind the dead `hooks:test-git` script), does it get deleted, folded into an owner file, or fixed and wired?

### Carries
- Seed: delete after one pass confirming each is not the only live coverage; move unique cases into the owner.

## Findings
- Sole coverage: test-lock-ownership, test-parallel-tracker (A); test-gates-integration for gates.ts (B); test-checkpoint-gate for null-gate paths (A/B).
- Dead: test-clause-splitting (splitIntentClauses removed), test-git-messages 2 cases on removed buildAgentCommitMessage (B verified).
- Unsafe: test-checkpoint-gate-integration writes .spec under process.cwd() and spawns the real hook (B).
- hooks:test-git (package.json:92) is called by nothing (A). Recommended: delete the script, fix the 4 git tests, wire them into selftest.
- Fixing a test to match current exports is in scope; changing exports is not (B).

- B rebuttal: test-git-messages fix is deleting the 2 dead cases (buildAgentCommitMessage no longer exported, git-messages.ts:17-146); test-git-signal-queue fix depends on the state-leak decision.

## Resolution
Operator 2026-09-12: `3a`. Audit each of the 15 files. Delete dead ones (test-clause-splitting, test-checkpoint-gate-integration, the 2 buildAgentCommitMessage cases in test-git-messages). Fold unique cases into owner files. Fix and wire the sole-coverage files (lock-ownership, parallel-tracker, gates, checkpoint-gate). Delete the dead `hooks:test-git` script and run its tests with the rest. Foreclosed: wholesale deletion of all 15.
