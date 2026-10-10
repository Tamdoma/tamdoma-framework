# Design: foundation-check-split

## Binding decisions, verbatim

### Repair routing (repair-owners chart fork repair-routing)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q1: 1a.

Reason (operator, recommended option): each problem goes to a worker that can legally fix it.

- Foundation verification splits into a data check (repaired by dev-extract-batch) and a component check. Both pass before page assembly, keeping the foundation barrier (local-business-website.md:161-173).
- The component check has its own focused repair: a component finding kind (replacing unmappable at component-coverage.md:58-65) with path, identifier, missing behavior and facts, dispatched to dev-build-astro apply-change with parent-injected inputs, never through the batch builder (batch-lane.ts:347-419). Acceptance is a fresh verifier run with an empty envelope, satisfying advance-phase.ts:347-388 or migrating it.
- Findings with no extraction unit (script-generated pages, content-extraction-coverage.md:61) name their real producer.
- gate-repairs.ts adds only the owner-specific mappings for the split. Other gates keep phase provenance.
- Plain repair: each gate run writes findings and repairs under its own declared directory, bound to handoff, phase, scope and artifact revision (replacing fixed names at test-verify SKILL.md:214,231-233). Producer and readers change together. Existing stale-envelope rejection stays.
- Done criteria: mixed data and component failure, correct owner dispatch, rejected cross-owner write, stale receipts from another gate.

Foreclosed: one gate with multi-owner typed repairs (1b); unmappable plus human fix (1c).

Split of this Taken across leaves:
- Owned here: the foundation split, the component check's focused repair and acceptance, real-producer naming, the `gate-repairs.ts` owner-specific mappings, and the done criteria for mixed data and component failure, correct owner dispatch and rejected cross-owner write.
- Excluded, owned by gate-run-receipts: the "Plain repair" bullet (per-gate-run directories) and the stale-receipt done criterion. This leaf consumes them.

Related decision (workflow-point-repairs chart fork targeted-route): the dev-build-astro `apply-change` route already exists at HEAD (SKILL.md:291-292). The mixed `targeted` bundle retirement and caller migration belong to apply-change-routes. This leaf dispatches to `apply-change` only, so it does not wait on that leaf.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- `unmappable` component findings are a bug fix. A fail-first case shows a component finding stopping as `unmappable` before the change and dispatching to `apply-change` after.
- The real boundaries are:
  - The gate-repairs CLI and the dispatch handoff it produces.
  - advance-phase's gate rule.
  - The verifier rerun on a fixture project.
- The cross-owner-write negative and the mixed-failure case prove criteria 1 and 2.
- The `apply-change` worker is a model. Its dispatch handoff and the acceptance rerun are framework code and run real. No live model run is needed to merge, because the criteria are the dispatch, refusal and acceptance mechanics.
- Writer and checker share one rule. The component finding kind and its fields are defined once. `component-coverage.md` emits them, and the `apply-change` dispatch reads them.
- No outside call, auth or secret is involved. No chain stage is owned here.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-verify/SKILL.md` foundation route split (`foundation` route), `subroutines/verify/component-coverage.md:58-65` and `subroutines/verify/content-extraction-coverage.md:61-63`.
- `.claude/skills/_shared/scripts/gate-repairs.ts`, with only new `ROUTE_KINDS` entries for the split checks and the component kind's owner mapping.
- The component repair dispatch:
  - A parent-built dev-build-astro `apply-change` handoff (`.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` reads its inputs).
  - The orchestrator steps that build it (`.claude/workflow/orchestrator/parallel.md` repair section).
  - It never goes through `batch-lane.ts` (:347-419).
- `.claude/workflow/scripts/advance-phase.ts:347-388`: acceptance for the component check, satisfied or migrated.
- The foundation phases and barrier rows in:
  - `.claude/workspaces/website/blueprints/local-business-website.md:161-173` and its PCC rows.
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:121-125` and its PCC rows.
  - `.claude/workspaces/global/blueprints/_template.md:89-92`.

Literal interfaces:
- Component finding: kind `component` (the plan fixes the exact string), with `path`, `identifier`, `missing_behavior` and `facts`, mapped to owner skill `dev-build-astro` route `apply-change`.
- Data finding: the existing `missing_fields`, owner `dev-extract-batch`.
- Acceptance: a fresh verifier run of the same check with `repairs: []` in its own run receipt.

Exclusions:
- Receipt directory layout (gate-run-receipts).
- `targeted` bundle retirement (apply-change-routes).
- Gate route binding (split-phase-gates).
- Other gates' `ROUTE_KINDS` keys.

Dependency: gate-run-receipts. The two split checks run back to back in one logs folder, and each repair and acceptance must read its own run's receipt.
