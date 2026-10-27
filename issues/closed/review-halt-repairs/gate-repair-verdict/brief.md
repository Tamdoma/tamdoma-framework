# Brief: gate-repair-verdict

## What

Stop `rendered-variant-review.md` and `composition-slot-audit.md` (test-audit-design-impeccable) from writing `HALT: VALIDATION_FAIL: anti-ai-design-smell` when a review completed and found defects. Such a run ends with a done execution status and complete coverage, plus a fail review verdict with findings and `repairs.json`. The other HALT lines stay: `MISSING_INPUT`, `VALIDATION_BLOCKED` (including `BROWSER_UNAVAILABLE`), `VARIANTS_CONVERGED`, `SITE_MEDIA_DERIVATIVE_MISSING`. Readers of the removed line and of the envelope verdict are re-pointed so a failing set never reads as pass.

## Why

A rendered review that found defects wrote repairs.json and, as its instructions require, `HALT: VALIDATION_FAIL`. `batch-lane.ts repair` then refused the gate log (`GATE_LOG_HALTED`) and `skill-completion.ts` blocked the gate's own completion, so the repair lane could never run (framework #392). Every other repairs gate, and `finished-site-review.md`, already reserves HALT for could-not-review.

## Done-criteria

1. A gate log of the shape the updated subroutines describe (completed review, fail verdict, non-empty `repairs.json`) is accepted by `skill-completion.ts` and `batch-lane.ts repair` emits repair handoffs for the rendered-variant and composition routes. (B,C: regression guard, not red first)
2. A gate log ending in any kept HALT line is still refused by both `skill-completion.ts` and `batch-lane.ts repair`.
3. A gate phase whose review verdict is fail with pending repairs does not close through normal completion or through `advance-phase.ts`; a fresh gate run with `repairs: []` closes it.
4. The rendered-variant and composition review instructions, and the shared SKILL.md text governing them, no longer tell a completed review with findings to write `HALT: VALIDATION_FAIL`; on current main they do. `whole-skill-default.md`, which emits no repairs, keeps its HALT, and SKILL.md scopes the line to that route. (B,C)
5. Every reader of the removed line or of the fail verdict still reads a failing rendered-variant or composition set as failing.
