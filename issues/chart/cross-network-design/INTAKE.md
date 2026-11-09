# Intake: cross-network-design

## Scope

Satellite networks for different clients do not converge on the same design recipes (#575).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#575
- Operator: door pane t3k 2026-11-08T12:22Z (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#575

# Satellite networks built for different clients converge on the same design recipes (fonts, palettes, direction concepts); suspected: design direction has no cross-network memory

Source: Tamdoma/tamdoma-framework#575
URL: https://github.com/Tamdoma/tamdoma-framework/issues/575

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

The operator built many satellite-network-v2 networks for different clients. They report that sites in the newest network (annarbor-medspa-2026-q4, CosMedic LaserMD) "look terribly familiar" next to networks they already deployed for other clients.

An agent measured the site-design packages (`site-N/05-design-system/site-design/manifest.json`, `site.css`, `00-network/homepage-directions.json`) of 13 networks with 140 sites on the operator's machine. The networks are Albert Yang, Apollo House, Columbus Vascular, CosMedicLaserMD, Dr V Wellness, Marc Epstein, Metro Pain (clifton x2), Sanara, See Beyond Beauty (x3), Skinsation, Soris, Sun Aesthetic and Younger You.

Recurring fonts and colours:
- Bodoni Moda is the heading font on 11 sites in 10 of the 13 networks.
- Atkinson Hyperlegible appears in 10 networks and Jost in 9. Hanken Grotesk, Schibsted Grotesk and Public Sans each appear in 8.
- Bodoni Moda + Hanken Grotesk is the exact heading and body pair on 3 networks. Fredoka + Atkinson Hyperlegible is also on 3.
- Accent `#0b6b66` is exactly identical on Albert Yang site-5, Apollo site-8 and CosMedic site-6.

Direction-concept keywords and how many of the 13 networks use them:

| Keyword | Networks |
|---|---|
| navy | 12 |
| sage, slab, editorial, terracotta | 11 each |
| botanical | 10 |
| graphite, notebook | 9 each |
| didone, almanac | 7 each |

Near-clone pairs across networks:
- **CosMedic site-10 vs Younger You site-2:** both are dark graphite with a "light-beam" accent and an Albert Sans heading, on bases `#1d2023` vs `#16191d`.
- **CosMedic site-1 vs Younger You site-1:** both are warm ivory paper with a book serif over Alegreya Sans, on bases `#f8f6ef` vs `#f7f3ea`.
- **CosMedic site-3 vs Younger You site-3:** both are botanical sage with leaf line art.

Markup is not copied. The CSS class vocabulary overlap between networks has a pairwise Jaccard median of 0.13 and a maximum of 0.29. The likeness comes from direction, font and palette recipes.

## Location

satellite-network-v2, `network-homepage-design` phase. This covers the `design-satellite-homepage` network-plan and site-design units, `design-prep.ts`, `check-homepage-directions.ts` and `_shared/scripts/check-site-design.ts`.

## Reproduction

Build two or more satellite-network-v2 networks for clients in the same `client.industry` (here medical aesthetics), then compare their site-design manifests and directions. The operator sees this on every new network. The measurement covered 13 networks.

## Expected behavior

Not provided. The operator expects networks for different clients not to share a recognizable look.

## Urgency

High for the satellite-network product. Sites for different clients share recognizable design recipes, which creates a footprint across networks and hurts operator trust. No known workaround exists inside the framework. The operator would have to steer each network's directions by hand.

## Suspected cause

Design direction has no memory across networks. The only steering input is the client's industry, so same-industry networks draw from the same pool of ideas, and every uniqueness check stays inside one network.

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:415`: `const industry = config.client?.industry ?? null;` is the only network-level steering passed into the network-plan spec.
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md:36` (rule 3) asks for "only industry-derived design ideas: visual language, typography, mood, composition".
- `network-plan.md:37` (rule 4), "No two sites share a direction", is scoped to one network.
- `check-homepage-directions.ts` takes one `network_root`.
- `.claude/skills/_shared/scripts/check-site-design.ts:99` runs `readdirSync(networkRoot)` and compares only that network's sites (`SITE_PACKAGE_TEXT_REPEAT`).
- `fetch-font.ts` checks only the Fontsource lookup and the licence. It has no allowlist and no registry of fonts already used.
- The frontend-design `overused-font` rule is advisory (`blocks_phase: false`) and does not list Bodoni Moda, Newsreader or Jost.
- No direction catalog, seed or fixture was found. Nothing reads another network's designs, a team registry or the hosting ledger for fonts, palettes or directions already used.

Contributing conditions: the operator's networks are mostly one industry, and every repo holds the same design steering. The frontend-design SKILL.md is identical in all 24 repos.

View: agent, backed by the operator's observation.

Files read: `design-prep.ts` (lines 405-445), `units/network-plan.md`, `units/site-design.md`, `check-site-design.ts`, `check-homepage-directions.ts`, `fetch-font.ts`, `_shared/libraries/frontend-design/SKILL.md` and its `overused-font` rule, plus the manifests, `site.css` and direction files of the 13 networks.

Not inspected: logo SVGs and `chrome.html` structure across networks, built dist HTML, `_shared/libraries/homepage-design.ts`, every hook and workflow script, and the two old-format networks (Ethos, My Aesthetic Doctor). A component that already compares directions across networks would disprove this.

Not Windows-related. The environment is Linux.

Related reports, all closed and scoped to a single network or to renderer-owned markup:
- Tamdoma/tamdoma-framework#536: same-network convergence fixed by network-plan rules.
- Tamdoma/tamdoma-framework#344: look-alike sites within one network.
- Tamdoma/tamdoma-framework#399 and Tamdoma/tamdoma-framework#405: logo and favicon sameness within a network.
- Tamdoma/tamdoma-framework#503: renderer-owned markup identical on all sites.
- Tamdoma/tamdoma-framework#397: `site_reason` phrasing shared across networks, not design.

Searched Tamdoma/tamdoma-framework, all states, limit 10-20, for "cross-network design", "homepage directions industry", "design reuse", "same design networks", "variety across networks" and "font", plus @me reports from 2026-11-05 on. None found that covers cross-network design convergence.

## Source: operator door pane t3k 2026-11-08T12:22Z

Check the new pulled issues. Use slot b (codex) consultant, consolidate all of them, find systemic problems together, and then chart it out. Full autopilot mode (signposts autopilot, too). w-framework herdr tab is the watcher so nudge it when you're done. Do all the charts.

## Agent findings

Shared opening map with A/B attribution: issues/chart/ended-child-launches/slots/map-merged.md (section cross-network-design, and Systemic classes).
