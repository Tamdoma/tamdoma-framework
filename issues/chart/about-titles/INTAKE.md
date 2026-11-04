# Intake: about-titles

## Scope

Destination framework. About page display titles stop repeating across one network because they are no longer the titleized slug drawn from a small slug pool (#537). Split from network-spread at the opening map by A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#537
- Operator: door pane t5 (herdr-app session infra), 2026-11-03T12:45Z, autopilot switch-on

## Source: Tamdoma/tamdoma-framework#537

# Satellite about pages in a 10-site network repeat three titles: the about slug pool holds only about, our-story and about-us, and the page title is the titleized slug

Source: Tamdoma/tamdoma-framework#537
URL: https://github.com/Tamdoma/tamdoma-framework/issues/537

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

In the 10-site network `sbb-greenwich-ct-2026-11` (blueprint `satellite-network-v2`), the about pages used only three titles. Per site sitemap at the committed plan:

- "Our Story" (`/our-story`): sites 1, 5, 6, 9
- "About Us" (`/about-us`): sites 3, 4, 7, 8, 10
- "About" (`/about`): site 2

The operator also saw at network-human-gate that the about bodies read alike across sites, and network-review-verify passed them.

## Location

- `seo/satellite-network/<network>/00-network/pools/slug-pools/about/default.json`, which held `["about", "our-story", "about-us"]` (written by `arch-discover-providers/scripts/build-pools.ts`)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:216` `titleize(slug)` and its use at line 665
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (about duties)

## Reproduction

Plan any network with more than 3 sites. The about page kind draws from a 3-slug pool, so slugs and titles must repeat. Seen once, on all 10 sites.

## Expected behavior

Not provided. The operator expected about titles and pages that do not repeat across one network.

## Urgency

A repeated about title on most sites of one network is a visible footprint. Workaround used: hand-edit `display_title` in each `03-ia/sitemap.json`, the schema `name`, the brief title and the page front matter, then re-run content-review onward. Slugs were left unchanged.

## Suspected cause

Supported hypothesis for the titles: the about slug pool has 3 entries for 10 sites, and the about display title falls back to `titleize(rawSlug)` when no picked record title exists. So the number of distinct about titles is capped at the pool size, and no check compares about titles across sites.
No supported hypothesis for the body likeness. The about bodies were written before the framework update 047c522. `page-kind-about.md` lists the duties in a fixed order (open on site reason, topic focus, research method, values, geography, next step), which may steer the bodies toward one outline. A current-release about body that still follows one outline across sites would support this. Re-written bodies in this network (now varied by per-site section intents) do not show it.
Whose view: both.
Files read: the pool file above, `generate-sitemap.ts` lines 210-225 and 665, `page-kind-about.md`. These are the consumer's vendored framework copies, not the upstream source.
Not inspected: `build-pools.ts` minimum pool sizes per page kind, and whether a pool smaller than the site count is refused anywhere (`pool-smell.ts`).
Related reports:
- Tamdoma/tamdoma-framework#409 (closed): about and contact pages repeat one outline. This covers body outline, not titles.
- #504 (closed): fixed templates and the "Thank You" page title on every site. This is the same title-repeat class for other kinds.
- #530 (open): shared wayfinding headings ("About this site" on 5 sites). Different defect.
- Searched: `--author @me created:>=2026-11-01` (limit 30), "about page slug" (limit 8), all states.

## Source: operator door pane t5 2026-11-03T12:45Z

I've pulled the latest batch of issues. Spawn slot b (codex) and slot c (pi) consultants,  according to the new herdr-app issue (using you in the new environment), consolidate all of them and then chart them all out. Autopilot mode.

Mid-turn, same pane: Read ~/.config/herdr-app/AGENTS.md <- this is the new herdr-app instructions file.

## Agent findings

Opening map shared across the batch: issues/chart/stale-dispatch-close/slots/map-{A,B,C,merged}.md.
