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
