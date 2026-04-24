# Skill Shape Migration

This umbrella groups the numbered subissues for migrating Tamdoma skills toward the agreed shape:

```text
SKILL.md
  universal rules, startup contract, dispatcher, table of contents

subroutines/
  specific executable procedures for specific work targets

blueprints and handoffs
  external controllers that select skill + optional exact subroutine
```

The migration must preserve Direct Mode. A subroutine target is optional for broad or single-purpose work and should be selected only when the work target is specific and known.

## Subissues

1. `00-skill-shape-tracker` tracks sequencing, status, dependencies, and final cleanup.
2. `01-skill-shape-contract` defines the durable framework contract.
3. `02-meta-skill-enforcement` updates generators and templates so new framework work follows the contract.
4. `03-runtime-validation` makes skill/subroutine targeting enforceable in blueprints, handoffs, and hooks.
5. `04-skill-size-scanner` adds line-count and shape verification with migration exceptions.
6. `05-dev-build-astro-migration` migrates the largest skill first as the proof case.
7. `06-design-skill-migrations` migrates `design-create-components` and `design-create-mockup`.
8. `07-test-meta-skill-migrations` migrates `test-audit-technical-seo` and `meta-create-skill`.
9. `08-remaining-skill-cleanup` removes remaining exceptions and normalizes smaller skills.

## Global Guardrails

- Do not increase the user mental model.
- Do not force subroutine selection in Direct Mode.
- Do not make subroutines miniature blueprints.
- Do not remove existing hook validation.
- Do not migrate all skills in one change.
- Do not slim `SKILL.md` by deleting obligations; relocate them and verify parity.
