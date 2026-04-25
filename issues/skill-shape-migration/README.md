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

1. `00-skill-shape-tracker` is merged and cleaned up after creating the tracker.
2. `P-draft-01-skill-shape-contract` defines the durable framework contract.
3. `P-draft-02-meta-skill-enforcement` updates generators and templates so new framework work follows the contract.
4. `P-draft-03-runtime-validation` makes skill/subroutine targeting enforceable in blueprints, handoffs, and hooks.
5. `P-draft-04-skill-size-scanner` adds line-count and shape verification with migration exceptions.
6. `P-draft-05-dev-build-astro-migration` migrates the largest skill first as the proof case.
7. `P-draft-06-design-skill-migrations` migrates `design-create-components` and `design-create-mockup`.
8. `P-draft-07-test-meta-skill-migrations` migrates `test-audit-technical-seo` and `meta-create-skill`.
9. `P-draft-08-remaining-skill-cleanup` removes remaining exceptions and normalizes smaller skills.

## Global Guardrails

- Direct Mode preservation - canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`.
- Optional, exact subroutine targeting - canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`.
- `SKILL.md` scope - universal rules, startup, dispatcher, navigation; obligations relocated, never deleted; canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`.
- Subroutines as execution procedures, not miniature blueprints - canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`.
- Blueprints, phases, and handoffs as external controllers - canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`.
- Existing hook validation preserved - canonical enforcement in `P-draft-03-runtime-validation/planning/plan.md`.
- Migrations gated by enforceable shape - order in this tracker, enforcement in `P-draft-03-runtime-validation` and `P-draft-04-skill-size-scanner`.
- Line count is a pressure signal, not the migration's objective. The objective is better orchestration: universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without growing the user mental model.

## Subissue Status

| # | folder | purpose | depends-on | blocks | state-prefix | done-evidence |
|---|---|---|---|---|---|---|
| 00 | merged and cleaned up | Track sequencing, status, dependencies, and closure. | none | 01-08 | `D-merge` | Tracker README merged and issue folder removed. |
| 01 | [`P-draft-01-skill-shape-contract`](./P-draft-01-skill-shape-contract/planning/plan.md) | Define durable skill-shape contract. | 00 | 02, 03, 04, 05 | `P-draft` | Contract planning remains open. |
| 02 | [`P-draft-02-meta-skill-enforcement`](./P-draft-02-meta-skill-enforcement/planning/plan.md) | Update generators and templates. | 01 | 05 | `P-draft` | Planning remains open. |
| 03 | [`P-draft-03-runtime-validation`](./P-draft-03-runtime-validation/planning/plan.md) | Enforce targeting in controllers and hooks. | 01 | 05 | `P-draft` | Planning remains open. |
| 04 | [`P-draft-04-skill-size-scanner`](./P-draft-04-skill-size-scanner/planning/plan.md) | Add scanner and migration exceptions. | 01 | 05, 08 | `P-draft` | Planning remains open. |
| 05 | [`P-draft-05-dev-build-astro-migration`](./P-draft-05-dev-build-astro-migration/planning/plan.md) | Migrate the proof-case skill. | 01, 02, 03, 04 | 06, 07, 08 | `P-draft` | Planning remains open. |
| 06 | [`P-draft-06-design-skill-migrations`](./P-draft-06-design-skill-migrations/planning/plan.md) | Migrate design skills. | 05 | 08 | `P-draft` | Planning remains open. |
| 07 | [`P-draft-07-test-meta-skill-migrations`](./P-draft-07-test-meta-skill-migrations/planning/plan.md) | Migrate test and meta skills. | 05 | 08 | `P-draft` | Planning remains open. |
| 08 | [`P-draft-08-remaining-skill-cleanup`](./P-draft-08-remaining-skill-cleanup/planning/plan.md) | Remove remaining exceptions. | 05, 06, 07 | none | `P-draft` | Planning remains open. |

## Migration Status

| skill | owning subissue | status | notes |
|---|---|---|---|
| `dev-build-astro` | 05 | `oversized` | |
| `design-create-components` | 06 | `oversized` | |
| `design-create-mockup` | 06 | `oversized` | |
| `test-audit-technical-seo` | 07 | `oversized` | |
| `meta-create-skill` | 07 | `oversized` | |
| `arch-design-landing-wireframe` | 08 | `oversized` | |

Permissible migration statuses: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`.

## Umbrella Close Criteria

- Every subissue is at `D-merge` or has a recorded `intentionally-deferred` / `exempt` reason.
- Every oversized skill is at terminal status: `migrated`, `intentionally-deferred`, or `exempt` with reason.
- Direct Mode preservation is verified and recorded by the owning subissue: 03 or 05.

Tracker holds index, dependency graph, and closure criteria - never runtime behavior, never contract text. Update only on three triggers: subissue folder-prefix change, migration-status change, guardrail change.
