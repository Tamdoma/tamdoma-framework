# design-create-design-system and design-variant-batch pin basis: claude-fable-5-2 / medium

Basis for the `EFFORT_ORACLE` entries in `.claude/workflow/scripts/contracts-verify.ts`.

Operator decision 2026-11-19 (Buffalo Exterminators run): "Use Fable 5.2 Medium to create the design for the homepage", with Fable making both the design system and the homepage, and a Fable slot added for it. Planning, finalize, audits and the Lens upload stay on their own pins.

A batch worker runs only in a slot sharing its pin (`slot-worker-pin-mismatch`, `.claude/hooks/infrastructure/effort-guard.ts`), so `batch-slot-pool.json` carries a `fable` group, `meta-batch-slot-11` (`claude-fable-5-2`/`medium`, capacity 1). design-variant-batch runs one variant per batch, so one slot dispatches one variant at a time.
