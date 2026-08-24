# Planning Brief

Series: `issues/open/satellite-render-fidelity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-rendered-output`
Issue root: `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/`

## User Intent Snapshot

- Requested change: No blueprint stage renders a built satellite site below desktop width, so mobile-viewport layout breakage reaches the phase-14 human gate undetected.
- Outcome sought: Every network run records a machine-checkable mobile-viewport layout verdict per site, before the human approval gate sees it.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Which layout invariants are machine-checkable from real element bounding boxes, and whether the check lands in the audit core or as a distinct blueprint phase step.

## Observed Symptom

Sites that passed the full automated audit were visibly broken at a 390px viewport with hamburger toggles pinned flush to the screen edge, header phone CTAs wrapping to two rows, deformed hamburger glyphs, brand wordmarks overlapping the toggle, and horizontal overflow from an unbreakable in-content URL.

## Expected Behavior

The blueprint renders each built site at one or more mobile viewports and verifies the nav toggle sits inside the viewport with breathing room, brand and CTA and toggle do not overlap or wrap pathologically, the toggle glyph has its intended shape, and there is no horizontal overflow, failing or flagging before the human gate.

## Scope Of The Leaf

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - the audit entry point that currently renders desktop-only. Primary edit surface.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - the blueprint phase and verification contract this step must be declared in.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - the blueprint test that must assert the new step and its report output.
- The per-site audit report artifact that carries the verdict.

Sibling boundaries:
- A satellite site `Header.astro` is the surface where the observed breakage appears, and is shared with `brand-identity-wiring`, which is sequential behind this leaf. This leaf changes no header markup; it only asserts about rendered geometry.
- Do not change build-kit layout structure; that is `satellite-layout-uniformity`.

## Deliverables

1. A mobile-render verification step invoked from `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`.
2. Machine-checkable layout invariants derived from real headless-browser element bounding boxes.
3. A declared phase contract entry in `.claude/workspaces/seo/blueprints/satellite-network.md` with a stable failure code.
4. Mobile form-factor Lighthouse run alongside the existing desktop run.
5. Mobile-viewport findings emitted into the per-site audit report.
6. Blueprint test coverage in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` asserting the step and its report output for a per-site fixture.

## Recommended Direction

Add a mobile-render verification step to the satellite audit path asserting machine-checkable layout invariants via real headless-browser element bounding boxes, run the Lighthouse pass in mobile form factor as a complementary signal, declare the verification as a phase contract with a stable failure code, and emit mobile-viewport findings into the per-site audit report.

## Detailed Checklist

### W1 - Render at mobile viewports
- [ ] Extend the audit path to render each built site at one or more mobile viewports alongside the existing desktop pass.
- [ ] Reuse the repository's existing headless-browser primitive rather than adding a parallel driver.

### W2 - Assert layout invariants
- [ ] Nav toggle bounding box lies inside the viewport with non-zero padding from the edge.
- [ ] Brand, CTA, and toggle boxes do not overlap.
- [ ] Header does not wrap past its intended row count.
- [ ] Toggle glyph matches its intended aspect, catching the deformed and horizontally-laid-out cases.
- [ ] Document scroll width does not exceed viewport width.

### W3 - Declare the contract
- [ ] Add the verification as a phase contract in the blueprint with a stable failure code.
- [ ] Emit findings into the per-site audit report in the report's existing shape.

### W4 - Lighthouse form factor
- [ ] Run the Lighthouse pass in mobile form factor in addition to desktop.
- [ ] Keep it a complementary signal; the bounding-box invariants are the gate.

### Regression and preservation
- [ ] No aesthetic or visual-design judgment encoded in the gate.
- [ ] No per-site CSS hand-corrected by this leaf.
- [ ] Previously approved networks are not re-run.
- [ ] `bun run test:audit-satellite-network` passes and the blueprint test asserts the new step.

## Acceptance Criteria

A full network run renders each site at a mobile viewport and records a machine-checkable layout verdict in the per-site audit report, a site with an off-screen nav toggle or header overlap or pathological wrapping or horizontal overflow fails or is prominently flagged, the verification is a declared phase contract with a stable failure code, Lighthouse runs in mobile form factor in addition to desktop, and the blueprint test asserts the step and its report output for a per-site fixture.

## Constraints And Exclusions

Do not scope this to the header only, do not encode aesthetic or visual-design judgment into the gate, do not fix it by hand-correcting per-site CSS, and do not retroactively re-run previously approved networks.

## Grounding Anchors

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - the desktop-only audit entry point this leaf extends.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - the blueprint phase and verification contract.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - the blueprint test that must cover the new step.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `mobile-render-verification` of series `satellite-render-fidelity` from consolidated seed `issues/open/mobile-render-verification.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
