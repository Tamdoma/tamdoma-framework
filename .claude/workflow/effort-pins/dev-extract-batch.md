# dev-extract-batch pin basis: claude-sonnet-5-6 / high

Basis for the `EFFORT_ORACLE` `paired_check` entry in
`.claude/workflow/scripts/contracts-verify.ts`.

The operator moved this pin from 5.5 to 5.6 at the same effort on 2026-12-24. The evidence below ran on 5.5.

The `extract-worker-reads` leaf requires one real worker run with the child on
Sonnet 5.5. Dispatch to a pooled slot enforces `slot-worker-pin-mismatch`
(`.claude/hooks/infrastructure/effort-guard.ts`): a worker may only run in a
slot sharing its `model`/`effort` pin. Sonnet slots are `meta-batch-slot-6..10`
(`claude-sonnet-5-6`/`high`, `batch-slot-pool.json`), so `dev-extract-batch`
pins `claude-sonnet-5-6`/`high` to be dispatchable on sonnet.

Pool capacity is unchanged (opus and sonnet groups both carry capacity 5), so
`parallel_max` is unaffected.
