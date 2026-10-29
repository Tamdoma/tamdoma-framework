# Review B: ended-child-terminal

Date: 2026-10-28
Phase: check.review (initial, blind)
Base: `a61f027e07314309da5a2f4254ea571cad140dcc`
Reviewed head: `77d7261e945d0298b68981378e73b1d9815b927f`
Verdict: **ready**

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The five-file diff implements the locked plan. Replay supplies the child judge for retained and absent children lacking a terminal ledger stop. A retained terminal stop still bypasses transcript recovery. Live callers supply no judge and retain their existing result. The transcript classifier excludes tool use, `end_turn`, `tool_use`, `pause_turn` and missing/null reasons from the ended shape. Recovery enforces the timestamp bound and rejects any recorded child start after the ending. Offered `end_turn` children still owe a successful handback. Ended children record `failed-terminal`; worker handback evidence remains restricted to the successful handback shape.

## Verification

Read the brief, design, plan, implementation report, standing design, hook area documentation and reference index, then traced all callers of the changed classifier and stop evaluator. No documented behavior changed. No AREA.md or lesson file changes are in the diff. No runner, configuration, helper or fixture changes skip or filter a planned check.

Reused completed proof rather than repeating unchanged runs. Read the cited logs back with `akrogon log`:

- E1: `check ended-child: 1 implementation/check-ended-child-1793227744930-1662674.log`. Before the implementation, ended-c1 fails with `background child aChildPruned01 not yet terminal`, and ended-c2 fails on the unrecognized ending. The red run precedes the final matrix collection adjustment, so its red-first evidence is used for c1/c2, not as proof of the later matrix's complete execution.
- E2: `check ended-child: 0 implementation/check-ended-child-1793227961674-1792612.log`. Final 12 tests pass, including all three retained-child replay routes, absent-child recovery, excluded-ending/stamp matrix, later-start rejection and offered final-reply handback refusal. This run follows the final test changes and both reverted implementation breaks.
- E3: `check break-ended-guard: 1 implementation/check-break-ended-guard-1793227809139-1688896.log` and `check break-ended-stamp: 1 implementation/check-break-ended-stamp-1793227824195-1692724.log`. Deliberately removing the exclusions makes all four absent excluded-ending cases complete incorrectly. Removing the timestamp bound additionally makes the absent late-ending case complete incorrectly.
- E4: `check impl-break-retained: 1 implementation/check-impl-break-retained-1793227943192-1780466.log` and `check impl-break-reconcile: 1 implementation/check-impl-break-reconcile-1793227951778-1790344.log`. Disabling retained-child consultation breaks the retained cases. Removing order reconciliation makes ended-c5 and the existing retained-child regression complete incorrectly.
- E5: `check fts: 0 implementation/check-fts-1793227982552-1793530.log`. All 25 fork-terminal-stop tests pass, covering live stop handling, descendants, handback obligations and held-stop replay.
- E6: `check cheap: 0 implementation/check-cheap-1793228017762-1806049.log`, recorded by the implementation's `akrogon verify`. Read the complete log: hooks typecheck, fixture typecheck and every configured cheap component complete successfully. The report records green verification for the reviewed head, receipt `ab6e43cb-68db-4a49-b3f7-047646f1b29b`.

Review inspection evidence: `check review-b-diff: 0 implementation/check-review-b-diff-1793228063316-1918199.log` and `check review-b-terminal-detail: 0 implementation/check-review-b-terminal-detail-1793228083504-1938220.log`, both read back. The final scope inspection confirms the same head and a clean worktree. Two preliminary inventory commands returned nonzero because this repository has no `src/` directory and no matching AGENTS.md file, respectively. These were file-discovery results, not failed tests or configured checks.

## Test-Change audit

The target-to-HEAD range contains one trailer, in `8d56bfb9fc19eec46aa9b520429d382005afda94`:

```text
Test-Change: .claude/hooks/tests/pruned-child-replay.test.ts — #466: new ended-cN cases (retained/absent harness-ended child recovers, excluded endings and stale stamps block, recorded start after the offered ending blocks, retained offered end_turn without handback blocks); the criterion-3 retained child now refuses via the transcript reconcile; four shape-refusal rows retargeted to the refusal text naming the harness-ended reply
```

Read the installed akrogon `src/test-files.ts` path rule. This is the only changed existing test file. The retained-child expectation changes because the brief explicitly requires judging retained children from transcripts and refusing stale executions. Its fixture already has a start after the transcript ending, and it still blocks. The four refusal-text changes follow the newly accepted ending while retaining the same rejection outcomes. New cases map to brief criteria 1, 2, 3, 5 and 4. No past regression was removed or weakened, and no proof-command correction was made.

## Limits

The exact host-generated killed-child entry remains unproven beyond issue #466, as the design explicitly records. The proof uses the authorized handwritten transcript shape and the real replay CLI, without model calls or outside mutations. This is the stated evidence boundary, not an unresolved implementation finding.
