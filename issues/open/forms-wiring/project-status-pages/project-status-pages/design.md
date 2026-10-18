# Design: project-status-pages

## Binding decisions, verbatim

### Status pages
Verbatim from [status-pages](../../../../chart/forms-wiring/forks/status-pages.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. Finalize produces missing page data and, when absent, a project status component before page emission, keyed by full route. Generated page bodies hold only components. Project-authored pages and components are kept (A,B).
2. The tag scanner ignores script and comment text and still finds real tags in markup (B).
3. Check 2 is unchanged (A,B).
4. Rejected: exempting status pages from Check 2 (A,B: retires a check), asking the operator for the component (A,B).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-capture-cases, forms-declaration-scope, shown-prop-coverage, deferred-form-action, formspark-settings-update, emdash-forms, satellite-no-inert-form.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: wiring proof `--case real-site-first-form-status` (from forms-capture-cases), because finalize is a prompt a model follows.
- Synthetic, labelled: script and comment tags, the two-offer route pair, a project-authored override.
- Formspark access is read-only through the boundary from forms-capture-cases. No browser submit.

## Leaf architecture
Owned surfaces: `generate-status-pages.mjs` (`:30-39`, `:268-285`, `:330`), `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (status step near `:211-225`), `scan-helpers.js` (`:98`), their tests.

Literal interfaces: Check 2 in `structure-checks.js:39-68`, `STATUS_PAGE_REPAIR`, `thank_you_path`.

States and their consumers: page data present per route, component present or produced. Consumers: Check 2, the post-build gate, emdash-forms.

Exclusions: Check 2 rules, the operator supplying a component.

Dependencies: forms-capture-cases.

Open for the plan: the page data file shape keyed by full route.
