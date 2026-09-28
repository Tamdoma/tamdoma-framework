# Retirement steps: A

Read 2026-09-28. Light pass. B and C carry the deep inventory.

- Q1 now: a small leaf that stops new legacy rebuilds by text and entry points only. The legacy blueprint `.claude/workspaces/seo/blueprints/satellite-network.md` and the runbook say legacy rebuilds are closed, and point to `satellite-network-v2.md`. Lock Q12 gets a superseded note naming legacy-route 1a. No tool is deleted, so an in-flight build keeps working.
- Tool deletion (dev-build-astro, dev-anonymize-dom, v1 blueprint) is large. `grep` finds them referenced across `.claude/docs`, hooks tests and the redirect-continuity extension. Deleting them is a later leaf that runs after the last old network moves.
- Q2 is blocked. live-replay is `failed` (second upstream defect, 2026-09-28 10:25Z). v2 has not yet rebuilt one real network end to end. Charting network moves before that passes would guess.
- Recommendation: Q1 small stop leaf now. Q2 held until live-replay merges, then one migration leaf per network, checked by route parity: every URL in the live sitemap still answers 200 on the v2 build, with the client link where the old page had it.
- Pitfall: re-slugging a published route breaks rankings and backlinks. Parity must compare exact paths, not page counts.
