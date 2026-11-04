# Intake: nav-hierarchy

## Scope

A satellite site's header can show section children from its own sitemap, so menu structure is a per-site design choice instead of one flat list on every site.

Merged map chart 6; C rebuttal R4: the renderer emits the nested list, the design lane chooses the widget.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#531
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#531

# Satellite renderer offers only a flat depth-0 nav list (bar, rail or toggle), so no site in a network can have a grouped or mega menu and every menu reads the same

Source: Tamdoma/tamdoma-framework#531
URL: https://github.com/Tamdoma/tamdoma-framework/issues/531

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Network `dr-v-wellness-2026-q4` (blueprint `satellite-network-v2`, renderer 1.13.5, framework release 521ffe4a) was at `network-human-gate`. During manual review the operator asked why no site has a mega menu and why all 10 sites use "the same used up type of menu". Every built site renders `<nav class="site-nav"><ul>` with one flat list of top-level links. The only per-site variation is CSS and the choice between an inline bar, a side rail or the `details.site-menu` toggle. No site groups its sections, shows child pages in a panel, or uses any other menu structure.

## Location

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:154-170` (the shared `<li>` list that `{{{nav}}}` and `{{{nav_links}}}` emit) and `:465-472` `packageNav` (every entry `depth: 0`)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:42,66,113` (the chrome binding set and the three desktop nav forms)
- Workflow: satellite-network-v2 network-homepage-design, then network-build

## Reproduction

Design and build any satellite-network-v2 network, then compare header menus across sites. Frequency: 10/10 sites in this network.

## Expected behavior

The design lane can choose structurally different menus per site, including grouped or mega menus that show section children. Menu structure is not identical across a network.

## Urgency

This is a cross-site footprint, and the operator rejected the network at the human gate partly for it. Workaround: Not provided. The package has no binding that carries child routes, and `<script>` is forbidden, so the designer cannot build a grouped menu.

## Suspected cause

Supported hypothesis: `packageNav` maps `chrome.nav_routes` to a flat list with `depth: 0`, and the renderer emits it as one `<ul>`. The site-design contract (`site-design.md:66`) allows only three desktop forms: an inline bar, a side rail or a collapsed toggle. The chrome binding set (`site-design.md:42`) has no route-tree or child binding. So menu structure is fixed by the renderer, and only styling varies.
Whose view: both. The reporter saw the identical menus, and the agent traced the renderer and design contract.
Files read: `site-package-render.ts:110-170,460-472`, `site-design.md:40-115`. These are the consumer's vendored copies at release 521ffe4a, not the destination source.
Not inspected: whether a newer renderer than 1.13.5 adds nested nav.
Related reports: Tamdoma/tamdoma-framework#79 (closed, satellite chrome converges across the network, including one mobile-menu pattern). Searched Tamdoma/tamdoma-framework, all states, "nav menu grouped" (none found) and "mega menu" (no match), limit 6.

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
