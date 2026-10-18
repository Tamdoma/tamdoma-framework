# Design: shown-prop-coverage

## Binding decisions, verbatim

### Shown fields
Verbatim from [shown-fields](../../../../chart/forms-wiring/forks/shown-fields.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. The producer lists only props it renders. Coverage validates each through the existing resolver (`candidate-binding.js:1080`, `:898`), so literal, reference and block-held values count when the binding names them, and a missing or blank value still fails (A,B).
2. Rejected: skipping literal or block sections (A,B: misses blank values), duplicating values at the top level (A,B: two authorities).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-capture-cases, forms-declaration-scope, deferred-form-action, project-status-pages, formspark-settings-update, emdash-forms, satellite-no-inert-form.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one recapture through `.claude/workflow/scripts/record-composition-spine.ts` (Sonnet 5.5 medium, Skill only), because the producer instruction changes (standing design line 15). Its fixed consumer is shared, so captures run one after another.
- Synthetic, labelled: blank and unbound shown fields.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `section-contract.js` (`shownFieldErrors`), the producer instructions that write `binding.shown` (`.claude/skills/design-create-compositions/subroutines/build/page-composition.md`, `template-composition.md`), their tests and the recorded composition fixture the recapture replaces.

Literal interfaces: `binding.shown`, the resolver at `candidate-binding.js:1080` and `:898`, the error shape `{ role: 'shown', field }`.

States and their consumers: shown field resolved, blank or unbound. Consumers: dev-build-astro composition admission.

Exclusions: the form action marker (deferred-form-action), a skip list, duplicated top-level values.

Dependencies: none.

Open for the plan: how dev-build-astro imports the resolver without a cross-skill relative path.
