# Intake: dilutor-overlap

## Scope

Sibling sites' dilutor sets stay under a stated cross-site overlap that is measured, and a network with update cycles can redistribute dilutors through the recorded update route.

Split by A under autopilot at the shared opening map (merged notes: issues/chart/design-prep-reruns/slots/map-merged.md). Six charts, one per destination: design-prep-reruns (#496, #499), satellite-answer-attribution (#501), satellite-nav-contract (#497, #498, #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504). Reason: each outcome has its own authority and can pass alone (B rebuttal B6, C rebuttal R4); #500 sits with the measures because what the measures must locate depends on the nav contract (B,C; C rebuttal R5). Rejected: A's first grouping of #501/#502/#504 into one chart by shared feedback loop (a shared detection gap is not a shared destination), and #500 with #503 by renderer-version owner (version numbering is sequencing, settled at merge). Rejected: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6, B rebuttal B1). Standing dissent: B would split client-first ranking out of archetype-templates into its own chart; A keeps it as a fork there.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#502
- Operator: door pane wA:pMT, 2026-10-29T15:24Z, /chart-issues arguments

## Source: Tamdoma/tamdoma-framework#502

# Satellite sites in one network carry near-identical dilutor link sets (5 URLs on all 10 sites), and an update-cycle network has no sanctioned way to re-plan dilutors

Source: Tamdoma/tamdoma-framework#502
URL: https://github.com/Tamdoma/tamdoma-framework/issues/502

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Network `apollo-house-nyc-2026-q4` (blueprint `satellite-network-v2`, 10 sites, one industry, one city, framework release 985ab996cb945db035c82cdfefa4d2b2f30d4d3d), observed 2026-10-29: 105 distinct dilutor URLs network-wide. 5 URLs appear on all 10 sites (dos.ny.gov/medspas, the dos.ny.gov med-spa warning, en.wikipedia NYC DOHMH and NYS DOH, an americanmedspa.org "how safe" article) and about 10 more appear on 7-8 sites. A shared outbound link set across sibling sites is a cross-site network footprint.

The network already has an `update_cycles` entry in its ledger, and the operator found no sanctioned route to re-plan the dilutors.

## Location

- Citation sourcing: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` (phase network-research)
- Fit judgment: `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md`
- Allocation: `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`allocateEligibleDilutors`), called from `network-plan.ts`
- Config schema: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`dilutor_count_range`)
- Update runs: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- Only change route: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`

## Reproduction

1. Plan a network with several sites in one industry and city.
2. Compare `04-content/dilutors.json` across sites and count URLs shared by many sites.

Reported on one network. By construction it should recur on any network whose sites have similar page subjects.

## Expected behavior

Sibling sites do not share most of their outbound authority links: either citations are sourced per site, or allocation caps cross-site overlap. An existing network (with update cycles) has a sanctioned route to re-plan dilutors.

## Urgency

Every same-niche network ships a shared outbound link set across its sites, a detectable network footprint. Workaround: none sanctioned.

## Suspected cause

Suspected, agent and reporter view. Main condition: allocation has no cross-site exclusion. `allocateEligibleDilutors` (link-allocator.ts:256-285) draws each page's links as `hashOrder(eligible, '', seed).slice(0, count)` from that page's own eligible set, and its comment says "Eligibility is judged per site, so two pages may draw the same URL". Contributing conditions: citations are gathered once per network (search-pools-citations.md:5), and eligibility is judged per page subject on title and URL only, with "One citation may be eligible for several pages" (dilutor-fit.md:9,30), so similar pages on different sites get the same small eligible set. The config schema exposes only `dilutor_count_range` (schema.json:284), with no overlap or uniqueness setting. This looks like a side effect of the fix for #292, which moved allocation to per-page fit and allowed reuse.

Re-plan gap: `network-plan.ts:666` sets `updateRun` when the ledger has any `update_cycles` entry. `preservedDilutors` (:383-392) then keeps `dilutors.json` verbatim, and the fit evidence is never read on an update run (:803-807). `predeploy-dilutor-swap.ts:100-127` replaces only one failed URL at a time, on never-deployed sites, from the same eligible set.

Files read: the six files above, at the cited lines, in the consumer's installed framework copy (vendored under `.claude/`, not the destination source tree). The reporter states that network-plan is not a declared entry phase. I did not check that against the blueprint.

Not inspected: the per-site `dilutors.json` files behind the 105/5/10 counts (reporter figures), whether `seed` differs per site, and the blueprint entry-phase list. Seeing a cross-site exclusion or overlap cap in the allocator or in `dilutor-fit.ts` would disprove the main condition.

Related reports: Tamdoma/tamdoma-framework#292 (closed, per-page fit allocation, which the overlap appears to follow from), #462 (closed, same cross-site sharing pattern for local_qa pools, fixed with cross-site exclusion), #362 (closed, added the single-URL predeploy dilutor swap that is today's only change route). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-10-27 (limit 50), and "dilutor overlap", "dilutor allocator", "dilutors re-plan", "link-allocator", "predeploy-dilutor-swap", "dilutor", "outbound links sites", "citations every site", "shared citations", "authority links footprint", "update cycle re-plan", "dilutors.json verbatim" (limit 10-15 each).

## Source: operator 2026-10-29T15:24Z

Look at the latest pooled issues, use consultant slot B and slot c which are already active in this herder pane. Make sure to use autopilot mode, chart them out. After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production.

## Agent findings

See the merged opening map at issues/chart/design-prep-reruns/slots/map-merged.md (A, B, C independent maps and rebuttals in the same folder). Chart-specific findings are recorded in this chart's forks.
