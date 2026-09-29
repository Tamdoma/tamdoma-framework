Paths below are under `.claude/`: `S=skills`, `O=workflow/orchestrator`, `H=hooks/infrastructure`, `B=workspaces/landing-pages/blueprints/advertising-landing-page.md`.

### Q1. Does it exist?

**F1:** Not as an integrated second-offer workflow. Deployment can reuse a named Worker and stored Builds connection/trigger IDs (`S/dev-cf-workers-deploy/scripts/deploy-core.ts:1530–1542`). That is not offer assembly, isolation or regression proof. Prep takes an explicit repo/Worker and one workspace `deploy.yaml` (`subroutines/prep/resolve-deploy-target.md:40–85` under that skill). The blueprint still describes one primary offer (`B:1271–1272`).

**F2:** Re-entering the blueprint is already supported. `H/hook-state-checkpoint.ts:669–748` refuses unfinished dispatches, deletes previous blueprint dispatch records and starts a fresh phase sequence. Merely activating the workspace reuses state (`S/admin-activate-workspace/SKILL.md:74–84`). Neither automatically identifies another offer. `[project]` is resolver input, falling back to scope/blueprint, not a new walk identifier (`H/handoff-resolver.ts:241–248`). Without explicit project propagation, deliverables can collide.

### Q2. Smallest walk change

**O1, recommended:** sequential offer walks in the same client landing workspace and repo. Declare `offer_slug` as a blueprint binding, pass it explicitly as resolver project on every handoff, and retain the verified hub/deploy binding separately. Before re-entry, save the finished offer's receipt and evidence paths. Use existing `enter-blueprint.ts`, not manual state resets. Preserve per-offer logs/deliverables and reselect the proper extension because entry clears selections (`H/hook-state-checkpoint.ts:708–748`). Concurrent live offers do not require concurrent blueprint walks.

**O2:** one workspace per offer sharing a target. Reject for now: it duplicates state/deploy ownership and conflicts with artifact-root placement unless worktrees and an explicit integration owner are added (`O/input-resolution.md:167`). Blueprint calls do not provide a per-offer state partition (`O/blueprint-call.md:7–14`).

### Q3. Static join

**O3, recommended:** make join a landing-blueprint capability, independent of EmDash. Build/review in an isolated worktree, then merge namespaced offer folders/assets and explicit `/<slug>` and `/<slug>/v/<variant>` routes into the existing Astro project. Reserve routes before assembly. Shared legal pages remain unchanged unless their existing approved text applies; otherwise add offer-local pages.

Keep one deploy config. Prep retains the push checkpoint; bringup waits for Builds on the existing Worker; go-live checks paths without cutover. Preserve production host, headers and bindings. Forms merge by action/source already preserves other pages (`S/dev-build-astro/subroutines/finalize/forms-declaration.md:51–59`). Analytics needs namespaced additions and path-filtered triggers: current apply reuses exact names without reconciling definitions (`S/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md:90–135`).

Before pushing, build the deployed commit and candidate with identical dependencies/environment. Require unchanged existing-route HTML and every referenced CSS/JS/font/image byte, including shared hashed assets. Allow only declared aggregate additions such as sitemap URLs. Fail unexplained differences; do not copy stale dist files around failures. Verify the deployed commit and old routes afterwards. Separately compare existing GTM resources before/after: dist equality cannot prove external analytics unchanged.

### Q4. Migration and ownership

**O4, recommended:** leave standalone projects deployed as they are. Moving them needs a separate approved migration with domain, redirect and analytics continuity. Deliver static multi-offer as its own prerequisite issue. EmDash join then adds REST schema/content and preview verification after bringup, as landing-hub Taken specifies.
