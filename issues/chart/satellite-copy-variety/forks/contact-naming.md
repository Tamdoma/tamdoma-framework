# Contact page name

## Question

Q1. What is each site's contact page called, given that service-named slugs (parking, billing-finance) lead to pages saying the site has no such service (#412)?

Options: 1a conventional honest route `/contact/` with an honest label the editorial pass may voice, and the contact slug pool, its discovery requirement and network exclusivity removed for new plans; 1b each site gets a distinct voiced name; 1c keep the pool and filter it.

### Carries

- Operator: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer." (INTAKE.md)
- Lock from satellite-generated-design: "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."
- Lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Visual parts owned by issues/open/satellite-generated-design.

## Findings

- Pool from client contact-area URLs: `build-pools.ts:328-340`, `network-plan.ts:663-674`, draws in `_shared/scripts/site-draws.ts:564,762`; title from slug `generate-sitemap.ts:651`. (A,B)
- Research: practitioner, Raluca Budiu (NN/g), Information Scent, https://www.nngroup.com/articles/information-scent/ read by B 2026-10-26: accurate labels let readers predict destinations. Primary docs: W3C G91 https://www.w3.org/WAI/WCAG21/Techniques/general/G91: link text describes its purpose, distinctness not required. Changed: recommendation moved from 1b to 1a.
- Lock reading: "Do not use any predictable patterns" concerns custom page templates; a functional route shared with nearly every site on the web is not a sibling footprint, while the page's copy and design still differ. (B, accepted by A)

## Taken

A's pick under autopilot, 2026-10-26: 1a. New plans give every site's contact page the route `/contact/` and an honest label ("Contact" or a voiced equivalent that still names contacting). The contact slug pool requirement, its exclusivity and its draw are removed for new plans. Built sites keep their routes. Reason: honest names, fewer moving parts, no capacity pressure. Rejected: 1b (unique names across many sites invite misleading synonyms and recreate pool pressure), 1c (filter is a judgment over a pool that should not exist). Dissent: none (B proposed 1a; A changed to it).
