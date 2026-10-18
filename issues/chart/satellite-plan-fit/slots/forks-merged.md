# Merged map: satellite-plan-fit

Sources: [forks-map-A.md](forks-map-A.md), [forks-map-B.md](forks-map-B.md). Tags name the slots whose own map holds the line. Repo at origin/main bfa6c4fbb.

## System
- Pool sufficiency is a balancing loop with the wrong target. `build-pools --check` measures schema and totals through a copied model (`build-pools.ts:257`, `:338`, citation need 0 at `:354`), while the planner draws per page and per group (`link-allocator.ts:190`, `generate-sitemap.ts:404`) (A,B).
- Dilutor quotas are a reinforcing loop: site-wide unique slices (`link-allocator.ts:185`) raise the pool need, a bigger pool adds off-topic citations, and the per-page link rule (`content-weaver-contract.ts:813`) forces them into prose. Fit has no field and no sensor (A,B).
- Home-services identity text copies into every brief and into chrome (`prepare-briefs.ts:853`, `write-satellite-content/subroutines/phases/prep.md:46`). No sensor checks niche fit (A,B).
- The persona prose caps bound text the operator's inputs size (`persona.schema.json:57`, `:62`, `generate-persona.ts:427-428`). No reader needs them (A,B).
- `business_name_override` exists in the generator (`generate-persona.ts:301`, `:549`) and network-plan never forwards it (`network-plan.ts:862`) (A,B).
- Hub briefs carry no child list and verify has no expected-child comparison (`prepare-briefs.ts:839`, `verify-network.ts:115`, `:129`) (A,B).
- The merged pilot's loaders are the boundary for sitemap, persona, link plan and dilutors (`sitemap-contract.ts:19`, `persona-contract.ts:10`, `link-plan-contract.ts:12`, `:20`). No wider loader rollout (A,B).

## Proposed leaves
1. page-draw-preview (no seed): extract the planner's pool-dependent draws (persona cell, sitemap group draw with config-order exclusions, per-page dilutor counts) into one read-only calculation that network-plan and the pool check both call. Writes stay in network-plan. Fresh networks are certified; an update without its state inputs says so (B, A adopts the shared-function boundary over a full plan run).
2. dilutor-fit (#292): a frozen judged page-to-citation eligibility artifact from the research judgment lane against the preview, bound by hashes of config, planned pages and citations. Allocation keeps the configured count, filters to eligible URLs per page, reuses across pages, keeps per-page uniqueness, and fails naming page, subject, need and candidates. No fill from unrelated citations. Topic_cluster's hard-coded 2 to 4 follows the brief (A,B; count kept and reuse allowed is B's, A adopts).
3. pool-parity (#282, #285): the check runs leaf 1's calculation and leaf 2's eligibility on candidate and frozen pools, reports every failing site and page with need and have, and keeps EMPTY and no-write behavior (A,B).
4. persona-text-bounds (#281): see fork Q-cap.
5. neutral-identities (#284): niche-neutral identity records and reader framing in the four warm cells, IDs and seeded selection unchanged, proven by a real non-trade content-prep and writer run plus a trade regression, judged by review, not a banned-word list. Frozen personas are not rewritten (A,B).
6. brand-override (#280): see fork Q-brand.
7. hub-child-links (#294): briefs for topic_hub and topic_cluster carry child identities, titles and URLs from the sitemap. Both templates link every child. Verify adds `hub_child_link_missing` comparing body links with sitemap children, with a zero-child hub valid. An update that adds a child makes the parent hub a repair target (A,B; update case B).

Order: 1 before 2 before 3. 4, 5, 6, 7 independent (A,B).

## Forks
- Q-cap (#281). A: keep a bound, moved to what the framework ships: the fixed text of each template, with the rendered prose keeping only its minimum. B: remove the generated-prose maximum for both `tone_of_voice` and `writing_instructions`. Both reject shortening templates and capping inputs (A,B). A's reason: the cross-chart rule says only the operator retires a check.
- Q-brand (#280). A: forward `working_title` as the override. B: an optional site `business_name_override` in the config, validated at the config boundary and forwarded, because reading `working_title` renames every network that never chose a brand. A adopts B's reason; `working_title` stays unread.
- Q-replan. No automatic rewrite of frozen networks. New evidence is bound to its inputs and stale evidence fails (B, A agrees).

## Proof sources
- Pool and plan: `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/manifest.json:2` (real research outputs, revision fcdfb5ae) and `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md:3` with `arch-plan-satellite-network/test/appended-page-records-e2e.test.ts:256` (B).
- Prep and writer: `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json:4` (revision a2ae6a68). It holds no hub units (`:34`), so hub proof needs a fresh capture (B).
