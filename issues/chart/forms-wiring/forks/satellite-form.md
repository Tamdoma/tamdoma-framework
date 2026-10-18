# Satellite form

## Question
Q-satellite (#297): the satellite contact form sends nothing while the copy claims receipt.

## Findings
Inert GET form (`render.js:17650`, `render-page.ts:403`, `:428`). Templates claim receipt (`page-kind-contact.md:20`, `page-kind-thank_you.md:17`). Bundles are frozen per version (`freeze-renderer.ts:64`). Rendering passes existing bodies through unchanged (`site-dist.ts:393-403`) (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A new renderer version renders no form. Contact and thank-you templates make no claim of sending, receipt or reading. Existing pins stay until an explicit upgrade (A,B).
2. The sitemap keeps its thank-you page (B R2, A adopts). Dropping it needs planner drift and renderer input-gate changes (`network-plan.ts:296-306`, `site-dist.ts:318-330`) for an unreachable noindex page.
3. Existing networks need a copy refresh as well as a renderer upgrade (B R3). No existing path refreshes those bodies, so adoption for live networks goes to the operator as a new seed.
4. Rejected: a disclaimer on the form (A,B), a lead backend (A,B).
