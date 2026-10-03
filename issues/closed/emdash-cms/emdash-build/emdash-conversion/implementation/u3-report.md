# U3 worker return (landed as lane commit 5649a93 + follow-ups)

Commit: 5649a939993593b0318c502925b5b8c44bdf8d34

A follow-up replaced the three placeholder `.jpg` files with real 16x16 JPEG bytes (distinct colors); all structural tests still pass.

## For all later units (exact input paths)

Base: `.claude/skills/dev-build-emdash/test/`

- `fixture/inputs/deploy.yaml` (deploy config with `account_label`)
- `fixture/inputs/deploy-registry.json` (registry with fixed TEST env names)
- `fixture/inputs/analytics-config.yaml` (incl. security headers)
- `fixture/inputs/composition-maps/custom/homepage.json`
- `fixture/inputs/composition-maps/custom/about.json`
- `fixture/inputs/composition-maps/templates/locations.json`
- `fixture/inputs/approved-redirect-map.json` (on-site redirect, merged, file-like source, off-site target, live-route, excluded)
- `landing/composition-maps/custom/spring-sale.json` (offer slug `spring-sale`, `body-prose` section)

Fixture: static Astro project, `<html lang="hr">`, two pages + locations family (two entries) + product + category, shared navigation/site-chrome, chrome components importing shared JSON, brand logo/favicon SVG, two content JPEGs, frozen `dist/` with `.page-map.json`, static `wrangler.jsonc`. Check-5 field shapes (booleans, omitted date, Unicode, multi-line, table, nested list, links) in `src/data`.
Landing: `src/offers/spring-sale/`, `public/offers/spring-sale/hero.jpg`, `/spring-sale` + `/spring-sale/v/<variant>` routes.

Helpers (`test/helpers/index.ts`): `copyFixture(name, scratchRoot)` (scratch outside any git repo), `freePort()`.

## Evidence

- `bun test` on skill test dir at U3 time: 8 pass, 192 expects. Section 7 green.
