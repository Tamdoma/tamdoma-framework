# Skill Shape Migration

This umbrella groups the numbered subissues for migrating Tamdoma skills toward the agreed shape:

```text
SKILL.md
  universal rules, startup contract, dispatcher, table of contents

subroutines/
  specific executable procedures for specific work targets

blueprints and handoffs
  Blueprint Mode controllers that select skill + optional ordered array of exact subroutines

Direct Mode local planning
  SKILL.md encourages best-fit local planning from advertised subroutines
```

The migration must preserve Direct Mode. The handoff carries `subroutines` as an optional ordered array (0..N). When non-empty, it is mandatory exact ordered execution. When omitted or empty (Direct Mode, or a Blueprint phase that intentionally delegates), the spawned skill should look for the best-fit advertised subroutine or subroutine combination from its own catalog; it uses the whole-skill/default path when that is the better fit.

## Subissues

1. `00-skill-shape-tracker` is merged and cleaned up after creating the tracker.
2. `D-merge-01-skill-shape-contract` defines the durable framework contract.
3. `D-merge-02-meta-skill-enforcement` updates generators and templates so new framework work follows the contract.
4. `D-merge-03-runtime-validation` makes skill/subroutine targeting enforceable in blueprints, handoffs, and hooks.
5. `D-merge-04-skill-size-scanner` adds line-count and shape verification with migration exceptions.
6. `P-draft-05-dev-build-astro-migration` migrates the largest skill first as the proof case.
7. `D-merge-06-design-skill-migrations` migrates `design-create-components` and `design-create-mockup`.
8. `D-merge-07-test-meta-skill-migrations` migrates `test-audit-technical-seo` and `meta-create-skill`.
9. `D-merge-08-remaining-skill-cleanup` removes remaining exceptions and normalizes smaller skills.

## Global Guardrails

- Direct Mode preservation - canonical text in `/.claude/workflow/skill-shape-contract.md#direct-mode-preservation`.
- Direct Mode local planning - canonical text in `/.claude/workflow/skill-shape-contract.md#omitted-target-local-planning`.
- Optional, exact subroutine targeting - canonical text in `/.claude/workflow/skill-shape-contract.md#explicit-target-execution`.
- `SKILL.md` scope - universal rules, startup, dispatcher, navigation; obligations relocated, never deleted; canonical text in `/.claude/workflow/skill-shape-contract.md#skill-md-allowed-content`.
- Subroutines as execution procedures, not miniature blueprints - canonical text in `/.claude/workflow/skill-shape-contract.md#subroutine-as-execution-procedure`.
- Blueprint phases and handoffs as exact Blueprint Mode controllers - canonical text in `/.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding`.
- Existing hook validation preserved - canonical enforcement in `D-merge-03-runtime-validation/implementation/plan.md`.
- Migrations gated by enforceable shape - order in this tracker, enforcement in `D-merge-03-runtime-validation` and `D-merge-04-skill-size-scanner`.
- Line count is a pressure signal, not the migration's objective. The objective is better orchestration: universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without growing the user mental model.

## Subissue Status

| # | folder | purpose | depends-on | blocks | state-prefix | done-evidence |
|---|---|---|---|---|---|---|
| 00 | merged and cleaned up | Track sequencing, status, dependencies, and closure. | none | 01-08 | `D-merge` | Tracker README merged and issue folder removed. |
| 01 | [`D-merge-01-skill-shape-contract`](./D-merge-01-skill-shape-contract/implementation/plan.md) | Define durable skill-shape contract. | 00 | 02, 03, 04, 05 | `D-merge` | Re-check clean after Codex C-fix repair; ready to merge. |
| 02 | [`D-merge-02-meta-skill-enforcement`](./D-merge-02-meta-skill-enforcement/implementation/plan.md) | Update generators and templates. | 01 | 05 | `D-merge` | Claude re-check (Opus 4.7) confirms Codex's fix; all five gates pass; ready to merge. |
| 03 | [`D-merge-03-runtime-validation`](./D-merge-03-runtime-validation/implementation/plan.md) | Enforce targeting in controllers and hooks. | 01 | 05 | `D-merge` | C-fix repaired; exact-value target validation, whitespace regressions, singular residue cleanup, and `framework:verify` passed. |
| 04 | [`D-merge-04-skill-size-scanner`](./D-merge-04-skill-size-scanner/implementation/plan.md) | Add scanner and migration exceptions. | 01 | 05, 08 | `D-merge` | Re-check clean after C-fix repairs; scanner fixtures pass 30/30, `hooks:typecheck` passes, `framework:verify` exits 0, and the issue is ready to merge. |
| 05 | [`D-merge-05-dev-build-astro-migration`](./D-merge-05-dev-build-astro-migration/implementation/plan.md) | Migrate the proof-case skill. | 01, 02, 03, 04 | 06, 07, 08 | `D-merge` | Claude's T-LIVE tracker/test mismatch is fixed: the live integration test now expects migrated `dev-build-astro` to be `size=ok` with `exempt_via=null`; scanner, typecheck, and framework verification pass; ready to merge. |
| 06 | [`D-merge-06-design-skill-migrations`](./D-merge-06-design-skill-migrations/implementation/plan.md) | Migrate design skills. | 05 | 08 | `D-merge` | Independent re-check (Claude Opus 4.7) verified all seven C-fix repair items at destination: whole-skill procedures restored verbatim, orchestrator-flow prose moved to `kit/orchestration.md`, relocation-table anchors detailed, components context-loading rationale recorded, Tailwind Utility Gate canonical owner = `subroutines/build/component-construction.md`. Scanner reports both skills COMPLIANT; `hooks:typecheck` and `framework:verify` exit 0. Ready to merge. |
| 07 | [`D-merge-07-test-meta-skill-migrations`](./D-merge-07-test-meta-skill-migrations/implementation/plan.md) | Migrate test and meta skills. | 05 | 08 | `D-merge` | Independent re-check (Claude Opus 4.7) confirms Codex's clean check: both target skills COMPLIANT without exemptions (SEO 272 lines, meta 140 lines), `default_load: true` libraries byte-identical, six-column catalogs lexicographically sorted, phase frontmatter mirrors design template, Inline Leaf Execution Contract present, SEO planning matrix carried verbatim, meta 13-step pipeline plus checklists relocated, residue/Task/Agent greps clean, trial folders absent, tracker byte-equivalent, all gates exit 0; ready to merge. |
| 08 | [`D-merge-08-remaining-skill-cleanup`](./D-merge-08-remaining-skill-cleanup/implementation/plan.md) | Remove remaining exceptions. | 05, 06, 07 | none | `D-merge` | Independent re-check (Claude Opus 4.7, 1M context) on Codex's C-fix repair confirms clean: broad mojibake grep over `.claude/skills` and `.claude/workflow` returns zero hits, `scan-mojibake.ts` passes, `skills:scan` reports `compliant=28 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`, leaf-static literal-trigger counts in both repaired files are zero, configuration-level singular-residue greps clean in `.claude/skills/` and `.claude/workflow/`, landing-wireframe library no-edit budget empty, `hooks:typecheck` and `framework:verify` exit 0. Ready to merge. |

## Migration Status

`line-budget` records the current line count for any row with status `oversized` or `in-migration`. The scanner enforces no-growth past this number. Use `-` for other statuses. Shape-only deferrals also live here: use `intentionally-deferred` or `exempt` with a reason and follow-up handle when a shape finding is consciously left open.

| skill | owning subissue | status | line-budget | notes |
|---|---|---|---|---|
| `dev-build-astro` | 05 | `migrated` | - | live T-LIVE integration now verifies the completed migrated state without an exemption |
| `design-create-components` | 06 | `migrated` | - | proof-case shape, plural manifest, whole-skill Direct Mode route, and scanner checks migrated by issue 06 |
| `design-create-mockup` | 06 | `migrated` | - | proof-case shape, plural manifest, two whole-skill Direct Mode routes, and scanner checks migrated by issue 06 |
| `test-audit-technical-seo` | 07 | `migrated` | - | partitioned shape, plural manifest, Direct Mode phase routes, and scanner checks migrated by issue 07 |
| `meta-create-skill` | 07 | `migrated` | - | partitioned shape, plural manifest, default Direct Mode phase route, and scanner checks migrated by issue 07 |
| `arch-design-landing-wireframe` | 08 | `migrated` | - | partitioned, plural manifest, Direct Mode local-planning route, libraries preserved |

Permissible migration statuses: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`.

## Umbrella Close Criteria

- Every subissue is at `D-merge` or has a recorded `intentionally-deferred` / `exempt` reason.
- Every framework skill with scanner shape findings is terminal: COMPLIANT, `intentionally-deferred`, or `exempt` with reason and follow-up handle.
- Every oversized skill is at terminal status: `migrated`, `intentionally-deferred`, or `exempt` with reason.
- Direct Mode preservation is verified and recorded by the owning subissue: 03 or 05.

Tracker holds index, dependency graph, and closure criteria - never runtime behavior, never contract text. Update only on three triggers: subissue folder-prefix change, migration-status change, guardrail change.
