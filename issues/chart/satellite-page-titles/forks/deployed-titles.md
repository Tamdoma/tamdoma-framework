# Deployed titles

## Question

Q1. When a site with a deployed snapshot is replanned, which display_title do its snapshot-covered pages keep, given that `checkDrift` (network-plan.ts) halts `PLAN_DRIFT` on any changed page entry and both title fixes change drawn entries?

### Carries

- Merged map: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md (F3), slots/map-rebuttal-C.md (X4).
- Locks: none earlier.

## Findings

- better-than-training: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` checkDrift compares every snapshot sitemap entry canonically with the staged sitemap and halts `PLAN_DRIFT`; planSites calls it whenever `state.snapshot` exists. `arch-plan-satellite-network/SKILL.md` documents "snapshot-covered pages that differ beyond recorded swaps halt PLAN_DRIFT". `_shared/scripts/site-draws.ts` previewSiteDraws regenerates the drawn sitemap in update mode, then loads the snapshot. Read 2026-10-21. (A,B,C)
- Schema and link-plan drift checks derive from the same sitemap values (schema tokens use display_title; link-allocator anchorText uses the home title), so a title change on a deployed page drifts three files. (A,B)
- Lesson 2026-10-03 (learnings/history/2026-10-03-satellite-snapshot-contract.md): historical compatibility needs a named consumer; checkDrift is that consumer here. (A)
- Existing frontmatter titles are kept by prepare-briefs (existing-page branch) and renderers are frozen per site, so deployed pages never render a new title anyway. (A,B,C)

## Taken

A's pick under autopilot, 2026-10-21: 1a. In update mode, each drawn page whose slug the deployed snapshot sitemap holds takes the snapshot's recorded `display_title` before any consumer reads the drawn sitemap; fresh pages and fresh sites get sourced names. The drift check is unchanged.
Reason: it removes the halt for every title change without weakening drift detection, and keeps sitemap, schema and link plan consistent with what is deployed.
Rejected: 1b exempt display_title from checkDrift (two truths on deployed sites, exemptions in three files); 1c keep the halt (every live network's drip stops).
Binding: a done-criterion replans a snapshot recorded by the old generator (home "Home", a titleized provider) and completes without PLAN_DRIFT, keeping the recorded titles.
Dissent: none (B and C raised the issue and named both 1a-like and 1b options without preferring 1b).
