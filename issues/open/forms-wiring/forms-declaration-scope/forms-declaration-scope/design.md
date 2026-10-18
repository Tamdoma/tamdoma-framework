# Design: forms-declaration-scope

## Binding decisions, verbatim

### Empty declaration
Verbatim from [empty-declaration](../../../../chart/forms-wiring/forks/empty-declaration.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. Always write forms.yaml (B R1 withdraws route scoping, A). A fresh empty run writes `forms: []`. A run on an existing document keeps its declarations. offers.yaml stays an output of the offer route only, with no conditional-output syntax (A,B).
2. A missing collection block fails. An explicit empty block passes with zero provider requests (B).
3. The wiring proof's empty case changes with it: the producer instruction (`run-formspark-build-wiring-proof.ts:1151`) and the absent-file assertion (`:1626`) move to the selected behavior, keeping the zero-request assertion (`:1634`) (B R1).
4. Rejected: route variants per operation (B withdrew it, more moving parts), optional outputs everywhere (A,B: real missing deliverables would pass).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-capture-cases, shown-prop-coverage, deferred-form-action, project-status-pages, formspark-settings-update, emdash-forms, satellite-no-inert-form.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: wiring proof `--case real-landing-noform` and `--case real-site-repeat-empty` (from forms-capture-cases), because the subroutine is a prompt a model follows (standing design line 15). The no-form assertion changes from absent forms.yaml (`:1626`) to `forms: []`.
- Synthetic, labelled: a finalize log without the block.
- Formspark access stays read-only. No browser is involved.

## Leaf architecture
Owned surfaces: `forms-declaration.md` (outputs `:21-24`, empty rule `:55`), the route or caller that binds `offer_slug` so offers.yaml is declared only there, `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` objective at `:1151` and assertion at `:1626`, their tests.

Literal interfaces: `forms: []`, `offer_slug`, the two output sensors (`validate-handoff-schema.ts:286-371`, `deliverable-verification.ts:95-130`, check 4 at `:335`).

States and their consumers: forms.yaml fresh empty, kept, or failed. Consumers: forms-provision, reserve-offer and verify-offer-tracking (which read offers.yaml).

Exclusions: generic conditional or optional outputs, status pages.

Dependencies: forms-capture-cases.

Open for the plan: whether the offer and site routes are two route entries or one route with a separate offer step.
