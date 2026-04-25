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

- Direct Mode preservation - canonical text in `01-skill-shape-contract/planning/plan.md`.
- Optional, exact subroutine targeting - canonical text in `01-skill-shape-contract/planning/plan.md`.
- `SKILL.md` scope - universal rules, startup, dispatcher, navigation; obligations relocated, never deleted; canonical text in `01-skill-shape-contract/planning/plan.md`.
- Subroutines as execution procedures, not miniature blueprints - canonical text in `01-skill-shape-contract/planning/plan.md`.
- Blueprints, phases, and handoffs as external controllers - canonical text in `01-skill-shape-contract/planning/plan.md`.
- Existing hook validation preserved - canonical enforcement in `03-runtime-validation/planning/plan.md`.
- Migrations gated by enforceable shape - order in this tracker, enforcement in `03-runtime-validation` and `04-skill-size-scanner`.
- Line count is a pressure signal, not the migration's objective. The objective is better orchestration: universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without growing the user mental model.

## Subissue Status

| # | folder | purpose | depends-on | blocks | state-prefix | done-evidence |
|---|---|---|---|---|---|---|
| 00 | [`D-merge-00-skill-shape-tracker`](./D-merge-00-skill-shape-tracker/planning/plan.md) | Track sequencing, status, dependencies, and closure. | none | 01-08 | `D-merge` | Tracker README and issue 01 addendum passed review. |
| 01 | [`01-skill-shape-contract`](./01-skill-shape-contract/planning/plan.md) | Define durable skill-shape contract. | 00 | 02, 03, 04, 05 | `P-draft` | Contract scope approved. |
| 02 | [`02-meta-skill-enforcement`](./02-meta-skill-enforcement/planning/plan.md) | Update generators and templates. | 01 | 05 | `P-draft` | Meta outputs emit the contract shape. |
| 03 | [`03-runtime-validation`](./03-runtime-validation/planning/plan.md) | Enforce targeting in controllers and hooks. | 01 | 05 | `P-draft` | Validation preserves Direct Mode. |
| 04 | [`04-skill-size-scanner`](./04-skill-size-scanner/planning/plan.md) | Add scanner and migration exceptions. | 01 | 05, 08 | `P-draft` | Scanner reports oversized skills. |
| 05 | [`05-dev-build-astro-migration`](./05-dev-build-astro-migration/planning/plan.md) | Migrate the proof-case skill. | 01, 02, 03, 04 | 06, 07, 08 | `P-draft` | Proof migration passes parity checks. |
| 06 | [`06-design-skill-migrations`](./06-design-skill-migrations/planning/plan.md) | Migrate design skills. | 05 | 08 | `P-draft` | Design migrations pass parity checks. |
| 07 | [`07-test-meta-skill-migrations`](./07-test-meta-skill-migrations/planning/plan.md) | Migrate test and meta skills. | 05 | 08 | `P-draft` | Test and meta migrations pass parity checks. |
| 08 | [`08-remaining-skill-cleanup`](./08-remaining-skill-cleanup/planning/plan.md) | Remove remaining exceptions. | 05, 06, 07 | none | `P-draft` | Exception list reaches terminal state. |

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
