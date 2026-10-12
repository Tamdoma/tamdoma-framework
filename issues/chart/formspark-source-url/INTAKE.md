# Intake: formspark-source-url

## Scope
Destination: framework. Every Formspark form a framework build emits carries hidden fields holding the visitor's source URL with all parameters, especially UTMs. One issue.

## Provenance
- Operator: chart-issues door, 2026-10-11

## Source: operator 2026-10-11
We need to uodate the formspark integration process and formspark creation so that there is a hidden field that always extracts the source URL with all of its parameters, especially the UTMs. This is a good practice, and everyone in the team always needs it.

## Agent findings
- Form creation (`bun run integration formspark provision`) sends only name, workspace, recipients, spam words, spam filter, honeypot and threading (`integrations/formspark/settings.ts:6-14`). Formspark has no field schema and stores every named input (`.claude/skills/_shared/libraries/formspark/INDEX.md` rule `named-inputs`). Provisioning needs no change.
- All framework Formspark markup is emitted by `.claude/skills/_shared/subroutines/forms/formspark.md` Step 3, invoked from `dev-build-astro/subroutines/phases/page-assembly.md:97,200`. Static hidden inputs today: `_redirect`, `_error`, `_append=false`.
- Underscore-prefixed names are hidden from the Formspark dashboard and emails (INDEX.md `named-inputs`).
- No `utm_` handling exists anywhere in `.claude`, `integrations`, `shared` or `docs` (grep, 2026-10-11).
- CSP posture allows inline scripts: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:39`.
- Botpoison static forms are submitted by the SDK (INDEX.md `botpoison`); values filled at page load are in the DOM before it acts.
- Validation of rendered forms: `.claude/skills/_shared/subroutines/validation/form-integration.md`. Emission fixtures assert the hidden inputs: `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts:143-145`.
- Privacy copy rule: `.claude/skills/write-draft-landing-copy/SKILL.md:216-218` ("Form service data handling mention"). Field mapping table for GHL: same file Step 8.
