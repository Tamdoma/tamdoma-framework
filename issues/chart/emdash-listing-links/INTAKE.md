# Intake: emdash-listing-links

## Scope

A local site converted to EmDash keeps its services section links and groups (the `child-listing` role), or the loss is stated where it is decided. One chart, #1064 alone.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1064
- Operator: door message 2026-12-14 (switch-on)

## Source: Tamdoma/tamdoma-framework#1064

# EmDash block map drops child-listing links and groups, so a converted local services section shows names without links

Source: Tamdoma/tamdoma-framework#1064
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1064

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Code read on main 2026-12-14, nothing run. `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts` lists `child-listing` in `TEXT_ONLY_ROLES` (with `related-links` and `service-area-grid`) and `ROLE_LEAF_DROPS` drops every `*href` leaf for it. Its header calls this a locked text-only carve-out "because their list data arrives from menus, collections or code". The generated `child-listing` block in `.claude/skills/dev-build-astro/kit/emdash/block-map.json` holds only heading, intro, title, content and outro fields: no href, and nested `groups[].items[]` flatten into the same flat field list.

## Location

dev-build-astro EmDash conversion (`generate-emdash-block-map.ts`, `kit/emdash/block-map.json`). Affects any static section bound to the `child-listing` shape role, such as the local services directory planned in issues/chart/local-landing-services for #936 (`services-grid` section rendered by `comp-section-services-directory`, grouped rows with per-row links and featured cards).

## Reproduction

Not run. Read the two files above. Expected frequency: every local site converted to EmDash once the #936 services section lands.

## Expected behavior

Not provided.

## Urgency

A converted local site would ship its services section with service names and no links and no category groups, which undoes the decision in #936 item 2 on that site. Each row's target (the location-service page or the service page) and the featured split come from the page plan, so a plain children-of-this-page query does not reproduce them. Known workaround: none on EmDash; static builds are not affected.

## Suspected cause

Agent view. The carve-out assumes `child-listing` list data reaches EmDash from menus, collections or code. No code on main was found that supplies a page-plan-driven services list to that block (low confidence: dev-build-emdash internals were not read).
Files read: `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts` (header and `TEXT_ONLY_ROLES`, `ROLE_LEAF_DROPS`), `.claude/skills/dev-build-astro/kit/emdash/block-map.json` (child-listing block).
Not inspected: dev-build-emdash collection and menu code, which would disprove this if it fills `child-listing` hrefs and groups from the page plan.
Related reports: Tamdoma/tamdoma-framework#936 (the decision whose services section uses `child-listing`); issues/chart/emdash-static-parity returned this point to the local-landing-services chart on 2026-11-28, which decided on 2026-12-14 that #936 ends at the static build. Search `child-listing emdash href` on Tamdoma/tamdoma-framework, state all, limit 8: none found.

## Source: operator door message 2026-12-14 (switch-on)

yes, chart both, full autopilot. Slot b: pi gpt astra 6.3 high effort. Akrogon next when you're done with each chart.

Earlier in the same door, 2026-12-14, scope every chart:

ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent.

## Agent findings

none yet
