# Shown fields

## Question
Q1: Composition coverage reports SECTION_FIELD_EMPTY for every `binding.shown` prop that is not a top-level data field. Which side changes?
- Skip shown entries bound to a `{ literal }` prop or carried in `entry.blocks` (C).
- Correct the producer so shown lists only rendered props, then validate resolved props (B).

### Carries
- Never exempt "formspark" from final action validation (B).

## Findings
- `section-contract.js:135-140` (shownFieldErrors) requires each `binding.shown` prop as a non-empty top-level `entry[field]`. Literal-bound props and prose held in `entry.blocks[]` fail (C).
- The seed run reported `heading` and `subheadline` on contact/cta-contact-form. The page reads `heading` from `blocks[0]` and never rendered a subheadline, so the subheadline report is stale composition data, not a false positive (B).
- Settled without a round: candidate-binding.js rejects the `{ literal: "formspark" }` marker (`:859`, `:869-873`). The fix accepts it before provisioning only, and the built form must hold the real endpoint (B,C).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. The producer lists only props it renders. Coverage validates each through the existing resolver (`candidate-binding.js:1080`, `:898`), so literal, reference and block-held values count when the binding names them, and a missing or blank value still fails (A,B).
2. Rejected: skipping literal or block sections (A,B: misses blank values), duplicating values at the top level (A,B: two authorities).
