# Design: satellite-no-inert-form

## Binding decisions, verbatim

### Satellite form
Verbatim from [satellite-form](../../../../chart/forms-wiring/forks/satellite-form.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. A new renderer version renders no form. Contact and thank-you templates make no claim of sending, receipt or reading. Existing pins stay until an explicit upgrade (A,B).
2. The sitemap keeps its thank-you page (B R2, A adopts). Dropping it needs planner drift and renderer input-gate changes (`network-plan.ts:296-306`, `site-dist.ts:318-330`) for an unreachable noindex page.
3. Existing networks need a copy refresh as well as a renderer upgrade (B R3). No existing path refreshes those bodies, so adoption for live networks goes to the operator as a new seed.
4. Rejected: a disclaimer on the form (A,B), a lead backend (A,B).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-capture-cases, forms-declaration-scope, shown-prop-coverage, deferred-form-action, project-status-pages, formspark-settings-update, emdash-forms.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one full satellite replay (`.claude/workflow/scripts/run-satellite-live-replay.ts`) on the plumbing fixture, because the templates are prompts. Its Sonnet 5.5 high launch is recorded in `proofs` (satellite-plan-fit live-proofs, 2026-10-18).
- Session timeout basis 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`).
- No secret or browser is involved beyond the local Claude Code login.

## Leaf architecture
Owned surfaces: a new renderer version folder under `.claude/skills/dev-render-satellite/renderers/`, `render-page.ts`, `freeze-renderer.ts`, the two page-kind templates, their tests.

Literal interfaces: the renderer pin and `renderer_upgrade_path` (`dev-render-satellite/SKILL.md:25`), `site-dist.ts:318-330` thank-you route requirement.

States and their consumers: renderer version pinned or upgraded. Consumers: render-sites and the satellite replay.

Exclusions: dropping the thank-you page, refreshing bodies of built networks (seed for the operator), a lead backend.

Dependencies: none.

Open for the plan: the new version number.
