# Intake: emdash-convert-parity

## Scope

EmDash convert of a pre-kit live site loses per-page JSON-LD, view transitions, hero fields and section props; plus three dev-cf-workers-setup boundary defects (zone pagination, 403 reported as pass, /.spec paths read from filesystem root). Destination: framework repo, one standalone issue.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#443
- Operator: chart-framework door pane wA:pMT, 2026-10-27T19:03Z (autopilot switch-on, handed list = the 29 freshly pulled framework seeds)

## Source: Tamdoma/tamdoma-framework#443

# EmDash convert drops per-page JSON-LD, view transitions, homepage hero fields and section props on a pre-kit site that otherwise clears the fit check

Source: Tamdoma/tamdoma-framework#443
URL: https://github.com/Tamdoma/tamdoma-framework/issues/443

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

On a live static Astro site (59 pages) built before the dev-build-astro kit contracts, a structural fit pass cleared 125 of 131 `collectConvertFitFindings` while keeping the static `dist` byte-identical to the live baseline (apart from two Astro-generated ids). What remains cannot be cleared without losing live-site behaviour on conversion:

1. **Per-page JSON-LD.** The kit layout emits one `SITE_GRAPH`, which the conversion pastes from the site (`pattern-emdash-layout.astro`: `const SITE_GRAPH: unknown = "[JSON_LD_GRAPH]"`). Per the fit-code log it is taken from the first JSON-LD in `dist`, here the About page, so every page would carry the About graph. The homepage Organization graph and the 27 service pages' MedicalProcedure / FAQPage / BreadcrumbList graphs would be lost. The site builds them in `src/utils/schema.ts`, and those imports in `index.astro` and `services/[slug].astro` stay as `REPLACED_FILE_EXTRA` (3 findings).
2. **View transitions.** `BaseLayout.astro` imports `astro:transitions` (ClientRouter) and two font preload `?url` imports, which the kit replacement drops (3 `REPLACED_FILE_EXTRA`). Without ClientRouter, `astro:page-load` never fires, so the site's custom GTM `page_view` push on navigation stops. GTM itself still loads. Dropping the font preloads only affects performance.
3. **Hero.** `block-map.project.json` rows cannot extend the kit `hero` role, and the convert contract offers no own-block option for `hero`. `heroFromEntry` passes only the fixed `HERO_FIELDS` plus `_alt` image pairs. The homepage-only fields (`headingLine1/2`, `ctaPrimary*`, `ctaSecondary*`, `statValue`, `statLabel`) therefore cannot be EmDash-editable, and a site with two hero designs (homepage vs inner page) cannot be represented. A project dispatcher component (`comp-section-hero-switch`, selecting by `headingLine1`) keeps the static site identical, but without `headingLine1` the converted homepage would render the inner-page hero.
4. **Section props.** Kit routes do not pass props the live components need: service breadcrumbs, before/after carousel images, credential portraits, the Elfsight reviews widget, section backgrounds, and `align` on the service hero. Most own-block project rows lack required props such as `heading`, so EmDash renders of those sections would be incomplete.

Also seen in the same walk (dev-cf-workers-setup, separate components):
- the doctor's `zone_discovery` reads only the first 20 zones, so it missed the site's zone in a 172-zone account;
- `github_app_installation` reports `pass` although its probe returned HTTP 403;
- the runners read handoff paths of the form `/.spec/...` as filesystem-root paths, so they had to be run on scratch copies with repo-root paths.

## Location

- `dev-build-emdash` convert fit check: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`REPLACED_FILE_EXTRA` loop, `ROLE_COMPONENT_FORK`).
- Kit: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` (`SITE_GRAPH`, head slot) and `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`heroFromEntry`).
- Seen during the `emdash-cms` extension run as a post-attach mini-blueprint (attach point already passed; site live since 2026-09-01), phases 3–4 (fit-compositions, fit-code), installed release 8e87f3ad.
- Evidence logs, in MDConsultingNY/skinsation-aesthetics-website branch `emdash-fit`:
  - `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-27-emdash-04-fit-code.md`
  - `.spec/workspaces/website/logs/design/design-create-compositions/2026-10-27-emdash-03b-fit-compositions-hero.md`
  - `.spec/workspaces/website/logs/development/dev-cf-workers-setup/2026-10-27-emdash-02-cf-doctor.md`

## Reproduction

1. Take a pre-kit static site with per-page JSON-LD builders, ClientRouter in BaseLayout, and distinct homepage and inner-page hero components.
2. Run the fit pass (compositions plus code) to clear everything else.
3. Run `collectConvertFitFindings` read-only. 6 `REPLACED_FILE_EXTRA` remain, and they can only be cleared by deleting live behaviour or by hiding it, for example by moving the builders under `src/data` to use the data-import exemption.
4. Convert was not run. The losses above come from reading the kit and adapter code and the fit-code analysis.

Frequency: deterministic for sites with these features.

## Expected behavior

Not provided by the reporter as a fix. In effect, a site that passes the fit pass converts without silently changing its per-page structured data, navigation analytics, homepage hero or section content. Otherwise the fit check reports these as blocking incompatibilities, each naming what would be lost.

## Urgency

Blocks the EmDash CMS rollout for a live client site. The walk was stopped before `emdash-launch-preflight`, and the live static site is unchanged. Workaround: none that keeps the site intact. The alternative is a hand-built EmDash integration outside the extension.

## Suspected cause

Agent view:
- The kit replacement surface (layout, home and collection routes, adapters) assumes a site whose structured data is one site-wide graph, whose layout carries no client router, and whose hero fits the fixed `HERO_FIELDS`.
- `REPLACED_FILE_EXTRA` correctly flags what the replacement drops, but no mechanism exists to carry these behaviours into the replacement. There is a `<slot name="head" />` in the kit layout, but whether kit routes can emit per-page graphs into it was not verified.
- `heroFromEntry` has a fixed field list, and project block-map rows cannot extend kit roles.

Files read:
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (lines ~860–880, `REPLACED_FILE_EXTRA`)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` (`SITE_GRAPH`, head slot)
- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`heroFromEntry`, lines 250–270)

These are installed copies in the consumer repo at release 8e87f3ad, not the destination source.

Not inspected: the conversion code that fills `[JSON_LD_GRAPH]` (the "first JSON-LD in dist" claim comes from the fit-code worker's log), and whether kit routes pass anything to the head slot.

Related reports: Tamdoma/tamdoma-framework#186 (closed). It covers the same class (pre-2026-09-13 sites vs convert) and led to the fit check; this report covers what remains after a site clears most of it. Searched Tamdoma/tamdoma-framework, state all: my reports since 2026-10-25, "REPLACED_FILE_EXTRA", "heroFromEntry", "emdash convert JSON-LD", "convert fit", limit 8–20.

## Source: operator 2026-10-27T19:03Z

I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process.

## Agent findings

Opening map (A and B blind, merged): [map-merged.md](../satellite-design-lane/slots/map-merged.md). Chart-specific findings live in forks/.
