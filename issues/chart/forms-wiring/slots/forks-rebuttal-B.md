# Rebuttal B: forms-wiring

## R1. Q-empty: accept always-write, but change the proof contract with it

Merged lines: `forks-merged.md:17`, `:26-27`.

I withdraw the separate empty-route recommendation. Always writing the merged forms document needs fewer route variants and keeps output obligations unconditional. `forms: []` applies to a fresh empty document, never to an existing document with declarations from earlier runs.

The remaining disagreement is the proof scope. Case selection alone leaves the runner instructing the producer to write nothing on empty input (`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:1151`) and asserting that forms.yaml is absent (`:1626`). Those directly contradict the selected behavior. A's reader-disagreement rationale also overstates the evidence: `reserve-offer.ts:62` loads **offers.yaml**, as does `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts:303-306`. The missing-forms rule explicitly applies to form-bearing projects (`.claude/skills/_shared/subroutines/validation/form-integration.md:113`).

Exact change wanted: select always-write in Q-empty on simplicity grounds. Assign the capture prerequisite the ability to express the selected empty case, and assign the declaration leaf the updated producer instruction, assertion and real capture. Require a fresh explicit-empty run to produce a valid empty forms document and complete its build with zero provider requests, a repeat empty run to preserve prior declarations, and a missing collection block to fail. Preserve the existing zero-request assertion (`run-formspark-build-wiring-proof.ts:1634`). Retain offer-only output scoping without adding conditional-output syntax.

## R2. Q-satellite: dropping fresh thank-you pages also needs planner and input-gate compatibility

Merged lines: `forks-merged.md:23`, `:32`.

Dropping the page from fresh sites is reasonable, but renderer pins alone cannot preserve existing networks. The current planner calls `generateSitemap` before loading the existing snapshot (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:893`, `:909`). Removing the unconditional thank-you append (`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:674`) changes the drawn page count and existing entries, which the planner rejects as `PLAN_DRIFT` (`network-plan.ts:415-425`). Fresh sites without the page also fail the shared renderer input gate's mandatory thank-you lookup (`.claude/skills/dev-render-satellite/scripts/site-dist.ts:318-330`). Renderer version selection only chooses the bundle (`render-sites.ts:149-165`).

Exact change wanted: select no thank-you page for fresh sitemaps only if leaf 8 explicitly owns these two boundaries. Preserve existing snapshot routes during later planning, and let the new renderer consume fresh sites without a thank-you route while preserving the old renderer's required inputs. Prove a fresh no-thank-you site renders, an existing snapshot can receive an ordinary update without drift, and an unchanged old pin still renders. Do not weaken drift checks. Otherwise retain the sitemap shape in this leaf and record page removal as unresolved.

## R3. Q-satellite: renderer upgrade alone does not remove existing delivery claims

Merged lines: `forks-merged.md:23`, `:32`. This also corrects A's upgrade-risk statement in `forks-map-A.md:22`.

Changing templates affects newly written copy. Rendering reads existing Markdown and passes `page.body` through unchanged (`.claude/skills/dev-render-satellite/scripts/site-dist.ts:393-403`, `:436`). Therefore an explicit renderer upgrade can remove the form while keeping contact instructions and thank-you claims that still say a submission was delivered.

Exact change wanted: describe existing-network adoption as an explicit contact/thank-you copy refresh through the changed writer templates plus renderer upgrade, not a renderer upgrade alone. Keep existing routes during that refresh. Include an adoption case with old delivery-claim copy in leaf 8's replay, verifying the refreshed rendered pages have neither the inert form nor those claims. Keep live adoption operator-directed, with no automatic rewrite of existing networks.
