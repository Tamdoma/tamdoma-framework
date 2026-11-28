Commit: `972b65b3f8d30c1ed7c19bf1cf75c6ad2cdaaddb`

Changed files and reasons:
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`: Pass the same `rendered-review-<network_id>` prefix to fit and create. Start the next round after the highest legacy or exact network-scoped round in that network's handoff directory. The shared scratch emitter is unchanged.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`: Document the new filename, round selection, and per-ID scratch path.

Tests run:
- `akrogon run-check --name pbs-repair-u3 -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "rendered-review prep isolates scratch across networks"`: passed. Read the saved log with `akrogon log` and confirmed `PASS rendered-review prep isolates scratch across networks`. The case checks that the two networks get distinct scratch paths and that each path matches its emitted handoff ID.
- `git diff --check`: passed. Only the two scoped files are in the commit.

```text
check pbs-repair-u3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-repair-u3-1795643138785-3861409.log
```

Known limitations: The frozen assertions in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` still expect unscoped names in some cases, including the initial handoff, split-batch, and resume fixtures. A owns those corrections. No tests, lifecycle state, or shared emitter were changed. No full checks or live calls were run.

Unverified criteria: Criterion 1's next-round and resume behavior, including advancement from a legacy filename, was not exercised by the named isolation case. A owns the final proof.
