# Lens staging location

## Question
Q1: Does Lens pull/resolve get a CLI under .claude/, or does staging move out of .spec?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- forks/operation-capability.md answer.

## Findings
- A F3.2.
- Round 21b (2026-10-06): with Bash enforcement removed (forks/operation-capability.md Taken), staging location is no longer a guard workaround (slots/operation-capability-final-check-B.md Q3).

## Taken
Operator 2026-10-06: Round 21b "2a".

Reason: the question existed only to dodge the Bash guard, which is gone.

- Staging stays at <deliverable_dir>/_lens-publish/round-NNN/ as prescribed (publish.md:58).
- Carried into the leaf: review-state functions (review-state.ts:213-265) are invoked by agent-chosen inline code, no CLI required; pull keeps the byte-identical durable annotation snapshot per round (pull.md:33-43, resolve.md:63); upload uses the complete serving set without local review metadata (publish.md:51,61,89); cleanup removes only the disposable staged set, never round evidence or durable state.

Foreclosed: moving staging out of .spec; a Lens CLI under .claude/ to pass the guard.
