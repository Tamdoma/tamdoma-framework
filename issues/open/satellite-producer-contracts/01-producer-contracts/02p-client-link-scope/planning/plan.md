# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/02p-client-link-scope/`

## User Intent Snapshot

- Requested change: A satellite-network link plan assigns one money-site link per page with only footer-or-body position, so footer placements realized through shared chrome render site-wide, and no gate measures intra-site repetition.
- Outcome sought: A link plan can express a page-set scope, and what is built matches what was planned in the same units.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: What the placement scope vocabulary is, and whether shared-chrome realization is recorded at plan time or detected at audit time.

## Observed Symptom

Money-site links appear on every page of most sites in a network, footer-position links byte-identical site-wide, and every gate reports green.

## Expected Behavior

Placement carries a page-set scope so home-page-only is expressible and honored by plan and weave and build and audit, and shared-chrome realization is recorded as a site-wide placement rather than counted as one link per page.

## Scope Of The Leaf

- `.claude/skills/write-network-link-plan/SKILL.md` - the link-plan placement model. Primary edit surface.
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` - planned-versus-built comparison and the missing intra-site dimension.
- `.claude/skills/write-satellite-content/SKILL.md` - realization of footer-position placements during weave.

Sibling boundaries:
- `write-satellite-content/SKILL.md` is shared with `page-kind-propagation` and `weaver-cross-site-convergence`, both sequential behind this leaf. This leaf owns only the link-placement realization in that file.

## Deliverables

1. A placement scope dimension in `.claude/skills/write-network-link-plan/SKILL.md`, including a home-page-only form.
2. Shared-chrome realization recorded as a site-wide placement rather than counted per page.
3. Like-units planned-versus-built comparison in `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` that fails on divergence.
4. An intra-site outbound-link repetition audit dimension that runs before the deploy gate.
5. Test coverage for the home-page-only scope and for the site-wide footer case.

## Recommended Direction

Give placement a scope dimension, reconcile the planned-versus-built unit mismatch, and add an intra-site footprint audit check.

## Detailed Checklist

### W1 - Give placement a scope
- [ ] Add a page-set scope dimension to the placement model, with home-page-only expressible.
- [ ] Define how existing scope-less plans are read, so prior plans stay valid.

### W2 - Honor scope through weave and build
- [ ] Make the weave step realize footer-position placements according to declared scope.
- [ ] Record a shared-chrome realization as one site-wide placement.

### W3 - Reconcile the units
- [ ] Compare planned assignments against rendered instances in the same units.
- [ ] Fail on divergence rather than reporting green.

### W4 - Audit intra-site footprint
- [ ] Add an intra-site outbound-link repetition dimension.
- [ ] Run it before the deploy gate, without publishing.

### Regression and preservation
- [ ] No links removed from affected sites.
- [ ] No network's linking policy decided here.
- [ ] The anchor-type allocation algorithm is unchanged.
- [ ] Stays distinct from the client-link-enforcement and artifact-provenance seeds.

## Acceptance Criteria

A plan can express a page-set scope including home-page-only, shared-chrome footer placements are recorded as site-wide, planned-versus-built comparison uses like units and fails on divergence, and an intra-site outbound-link repetition audit dimension runs before the deploy gate without publishing.

## Constraints And Exclusions

Excludes removing links from the affected sites, deciding any network's linking policy, and changing the anchor-type allocation algorithm, and stays distinct from the client-link-enforcement and artifact-provenance seeds.

## Grounding Anchors

- `.claude/skills/write-network-link-plan/SKILL.md` - the placement model that carries no page-set scope.
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` - planned-versus-built comparison.
- `.claude/skills/write-satellite-content/SKILL.md` - where footer-position placements are realized.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `client-link-scope` of series `satellite-producer-contracts` from consolidated seed `issues/open/client-link-scope.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
