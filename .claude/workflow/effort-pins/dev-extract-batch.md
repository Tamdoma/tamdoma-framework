# dev-extract-batch pin basis: claude-sonnet-5-5 / high

Basis for the `EFFORT_ORACLE` `paired_check` entry in
`.claude/workflow/scripts/contracts-verify.ts`.

The `extract-worker-reads` leaf requires one real worker run with the child on
Sonnet 5.5. Dispatch to a pooled slot enforces `slot-worker-pin-mismatch`
(`.claude/hooks/infrastructure/effort-guard.ts`): a worker may only run in a
slot sharing its `model`/`effort` pin. Sonnet slots are `meta-batch-slot-6..10`
(`claude-sonnet-5-5`/`high`, `batch-slot-pool.json`), so `dev-extract-batch`
pins `claude-sonnet-5-5`/`high` to be dispatchable on sonnet.

Pool capacity is unchanged (opus and sonnet groups both carry capacity 5), so
`parallel_max` is unaffected.
