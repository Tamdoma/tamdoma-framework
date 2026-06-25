# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `04-integration`
Issue root: `issues/open/schema-handoff-and-scope/04-integration/05s-cross-scope-build-verify/`

## User Intent Snapshot

End-to-end: prove a delivered schema spec survives to rendered output across all three scopes, prove the unconsumed-deliverable gate fires and clears, and confirm the `meta_mapping` edge is un-regressed.

- **Requested change:** Run the full chain across local, national, and e-commerce; verify rendered `@graph`/`@id` and per-scope entities; prove the binding gate fires on a deliberately unbound artifact and passes once bound; confirm the `meta_mapping_path` edge still flows.
- **Outcome sought:** One integration pass that demonstrates the systemic fix holds together: binding → renderer → scope conformance → gate, with no regression to the existing meta edge.
- **Why this matters now:** No end-to-end check exists today that a delivered schema spec reaches rendered output across scopes; the integration leaf closes the loop the series opened.
- **Constraints and exclusions:** Verification and integration only; no new feature work introduced here. Framework-only.
- **Decision trigger:** Requires all prior leaves (binding, gate, renderer, multi-scope conformance) to have landed.

## Observed Symptom

No end-to-end check that a delivered schema spec survives to the rendered output across scopes, that the gate actually fires, or that the meta edge is preserved.

## Expected Behavior

All three scopes render spec-conformant schema; the gate fires on a deliberately unbound artifact and clears once bound; meta-mapping still flows.

Full observable end state:
- The schema-conformance gate (leaf `04s`) passes for local, national, and e-commerce in one integration run.
- The unconsumed-deliverable gate (leaf `02p`) is demonstrated against the *live* repo: it would have fired before leaf `01p` landed, and now passes because the `schema_recommendations_path` binding exists. (This is the live-repo proof deferred from leaf `02p`.)
- The `meta_mapping_path` edge (`local-business-website.md:1088` → `dev-build-astro/SKILL.md:49` → content-extraction Step 2.7) is verified intact and unchanged.

## Scope Of The Leaf

Cross-scope build verification plus gate-fires proof and meta-mapping regression check.

Named-surface inventory:
- The schema-conformance gate and fixtures from leaf `04s` (run across all three scopes).
- The unconsumed-deliverable gate and its fixtures from leaf `02p` (run against the live, now-bound repo to prove it clears).
- The `meta_mapping_path` edge across `dev-build-astro/SKILL.md`, `parallel.md`, and the three website blueprints (regression check).
- `bun run hooks:verify` / `framework:verify` as the integrating verification entrypoint.

## Non-Goals

- No new schema features, renderer logic, scope coverage, or gate logic — those are owned by leaves `01p`–`04s`.
- No producer changes.
- No real client website rebuild beyond what the verification path requires; conformance remains fixture/gate-driven.

## Deliverables

- An integration verification pass (script or documented procedure) covering all three scopes' schema conformance.
- A demonstrated firing-then-clearing of the unconsumed-deliverable gate against the live repo.
- A `meta_mapping_path` non-regression check.

## Inputs Reviewed

- Sibling `planning/plan.md` files of leaves `01p`, `02p`, `03s`, `04s` (the contracts this leaf integrates).
- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: framework-only; verifier-gate + fixtures; gate live-bound proof deferred here.

## Findings

- The series acceptance is only fully provable at integration: leaf `02p` proves the gate FIRES (fixture), and only after leaf `01p` lands can the gate be shown to PASS against the live repo — that conjunction lives here.
- `framework:verify` / `hooks:verify` is the existing aggregate verification entrypoint; this leaf composes the new gates into it rather than building a parallel harness.

## Decision Framing

- **Settled (operator-locked):** Integration is verification-only and framework-only; it proves binding + renderer + conformance + gate together and preserves the meta edge.
- **Open:** Whether the cross-scope run drives real Astro builds or the fixture render path. Default: the deterministic fixture/gate path used by leaf `04s`, plus at most a smoke render if cheaply available.

## Detailed Checklist

### A. Cross-scope conformance
- [ ] Run the schema-conformance gate for local, national, and e-commerce; all pass.
- [ ] Confirm each scope's rendered output carries the spec's `@graph`/`@id` entity set with no placeholder tokens.

### B. Gate fires-and-clears
- [ ] Demonstrate the unconsumed-deliverable gate fires on the fixtured unbound case.
- [ ] Demonstrate the same gate passes against the live, now-bound repo (the deferred live proof from leaf `02p`).

### C. meta_mapping non-regression
- [ ] Verify `meta_mapping_path` is still a typed input on `dev-build-astro` and a typed key in all three blueprints.
- [ ] Verify the meta edge's downstream consumption (content-extraction Step 2.7) is unchanged.

### D. Aggregate verification
- [ ] `bun run hooks:verify` / `framework:verify` includes the new schema-conformance and binding gates and passes end to end.

## Acceptance Criteria

All scopes pass rendered-schema conformance; the gate is proven to fire and clear; the `meta_mapping_path` edge is intact.

Individually checkable:
- [ ] Local, national, and e-commerce schema-conformance gates pass in one integration run.
- [ ] The unconsumed-deliverable gate fires on the unbound fixture and passes against the live bound repo.
- [ ] `meta_mapping_path` input + three blueprint edges + downstream consumption are unchanged.
- [ ] Aggregate `framework:verify` passes.

## Constraints And Exclusions

Verification and integration only; no new feature work introduced here. Inherited operator-locked decisions: framework-only; conformance is fixture/gate-driven; this leaf carries the deferred live-bound gate proof.

## Done Means

One integration pass demonstrates that a delivered schema spec reaches spec-conformant rendered output for every scope, that the framework now refuses to silently drop a development-feeding deliverable, and that the existing meta edge is preserved.

## Grounding Anchors

- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/workflow/orchestrator/parallel.md
- .claude/hooks/validation/validate-skill-deps.ts
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- None observed during the materialization grounding pass beyond those captured in the upstream leaves; this leaf integrates and re-verifies those resolutions rather than introducing new contracts.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level; this integration leaf carries the live-bound proof of the unconsumed-deliverable gate deferred from leaf `02p`.
