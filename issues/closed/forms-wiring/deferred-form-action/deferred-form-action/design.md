# Design: deferred-form-action

## Binding decisions, verbatim

### Form action
Verbatim from [form-action](../../../../chart/forms-wiring/forks/form-action.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. The marker is accepted only before provisioning, on a form action with its submit binding. It resolves through the form-key and ready-receipt path by key and route. Final HTML and provenance require the real endpoint (A,B).
2. A link href of `formspark`, an unknown provider, an unready receipt and a final `action="formspark"` fail (B).
3. Rejected: a new typed binding (B: wider migration), whitelisting the word (A,B).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-capture-cases, forms-declaration-scope, shown-prop-coverage, project-status-pages, formspark-settings-update, emdash-forms, satellite-no-inert-form.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: wiring proof `--case real-site-form-marker` (from forms-capture-cases) through Gate 12 and build, with no submit.
- Synthetic, labelled: the four failing marker cases.
- Formspark access is read-only through the boundary from forms-capture-cases.

## Leaf architecture
Owned surfaces: `candidate-binding.js` literal action check, `action-check.js` final provenance, `forms-provision.md:81-86` only if wording must change, their tests.

Literal interfaces: `{ literal: "formspark" }`, the receipt `formspark-receipt-v1` at `/.spec/shared/business/integrations/formspark.yaml`, the form endpoint `https://submit-form.com/<form_id>`.

States and their consumers: marker pending, resolved, or rejected. Consumers: dev-build-astro build and emdash-forms.

Exclusions: a new typed binding, shown-field coverage.

Dependencies: forms-capture-cases.

Open for the plan: the exact pre-provision phase signal Gate 12 reads.
