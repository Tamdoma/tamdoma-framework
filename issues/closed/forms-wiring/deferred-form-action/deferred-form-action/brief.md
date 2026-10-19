# Brief: deferred-form-action

## What
Gate 12 (`.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:859`, `:869-873`) accepts the `{ literal: "formspark" }` marker only on a form action with its submit binding, before provisioning. It resolves through the form-key and ready-receipt path by key and route. Final HTML and action provenance (`action-check.js:80`) require the real endpoint (A,B).

## Why
forms-provision prescribes the marker (`.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md:81-86`), while Gate 12 checks every literal action as a URL, so compliant compositions fail (#248).

## Done-criteria
1. A composition with the marker on a form action with its submit binding passes Gate 12.
2. The marker on a link href, an unknown provider, an unready receipt, and a final page with `action="formspark"` each fail by name.
3. A real build at this leaf's head turns a marker composition into a built page whose form posts to the receipt's endpoint, recorded with revision, date and command.
