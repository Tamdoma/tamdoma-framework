# Slot B final-shape check

One remaining disagreement, checked 2026-10-21.

**F3 — The route-helper consumer list misses the drafter's route write.** `.claude/hooks/infrastructure/handoff-resolver.ts:1098` copies `parsedPhase.route` directly into `draftHandoff.route` when no explicit route was supplied. The corrected design changes only `resolveExplicitPhaseIdentity` in this file and omits this reader from the helper's consumers. Once drafting `content-verify` with `write-satellite-batch` is admitted, that copy injects the primary gate's `verify` route into the repair handoff. The helper in `resolveRouteEntries` cannot undo it, because `.claude/hooks/infrastructure/subroutine-registry.ts:160` gives an explicit handoff route precedence. This contradicts corrected criterion 7 and the correction's rule that a repair dispatch gets its explicit route or none.

Include the drafter's route-copy site among the helper consumers. Verify that drafting the repair handoff without an explicit route leaves its route absent, while preserving an operator-supplied route and ordinary primary-skill route inheritance. Criterion 5's “no identity contradiction” alone would pass with this defect intact.
