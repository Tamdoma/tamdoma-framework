# Intake: satellite-homepage-design

## Scope

Destination: satellite homepages are designed per site by the model, varied so no two sites in a network look alike, and that design is saved with the site so re-renders and upgrades keep it. Covers the part of #366 the satellite-renderer-1-10-3 chart left open: a homepage headline in place of "Home", homepage sections beyond the five fixed module slots (guide grid, procedure path, styled nav with Contact), and per-site palettes. Carrying design-create-mockup picks into the render is out of scope (operator correction 2026-10-23: those mockups are for the client's real website).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#366 (uncovered part; the hero card part is in satellite-renderer-1-10-3, which lists #366 in no leaf's sources)
- Operator: 2026-10-23 door messages

## Source: Tamdoma/tamdoma-framework#366

# Satellite homepages on renderer 1.10.2 still open with a boxed "Home" h1 over a thin photo strip and have no layout modules for a photo-led hero, guide grid or procedure path, so operator-picked mockup designs cannot be rendered

Source: Tamdoma/tamdoma-framework#366
URL: https://github.com/Tamdoma/tamdoma-framework/issues/366

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `ayang-pbn-2026-q4` (10 sites), `dev-render-satellite` 1.10.2 after the framework update to release 620d7d54fd7ef03e0682a673e0a6b655518484f1 (the release that closed #344 with per-site design profiles).

Sites 1 and 7 were rendered on 1.10.2 and compared with homepage mockups the operator picked for those sites (built with `design-create-mockup`).

1.10.2 improves on 1.8.7. The two sites now get different profiles (site-1 `prof-readwell`, site-7 `prof-libre` with elevated cards) and no longer look alike. They are still far from the picked designs:

- Both homepages open with an `<h1>` reading "Home" inside a white card over a thin photo strip. The picks open with a large (5–6rem) white headline over a full-bleed photo with a scrim.
- The site-1 header puts the tagline on the left and the site name on the right. Nav is plain underlined links with no styled menu and no Contact button.
- Site-1 has no grid of guide links. The pick shows a four-column row of hub guides with accent rules.
- Site-7 has no path or timeline. The pick shows the five procedures as connected path stops, then a two-up method block and numbered "where to start" steps. 1.10.2 renders plain white section cards and an "Explore" side box.
- Neither site carries the pick's palette (photo-led paper and neutral-950 footer band for site-1, drenched teal hero and footer for site-7).

Picked mockups, in the origin repo (not public):
- site-1 V2 "photo-feature": `.spec/workspaces/seo/deliverables/design/mockups/ayang-site-1/variant-02-photo-feature.html`. Sections: hero-photo, guides-row, method-lead, local-and-before, footer-band.
- site-7 V3 "long-view-path": `.spec/workspaces/seo/deliverables/design/mockups/ayang-site-7/variant-03-long-view-path.html`. Sections: photo-hero, procedure-path, method-two-up, start-steps, bar-footer.

Screenshots of the upstream render next to each pick exist locally but are not attached.

## Location

`dev-render-satellite` renderer 1.10.2: `renderers/1.10.2/modules.json`, `profiles.json`, `scripts/render-page.ts` (`heroModule()`), `templates/styles.ts`.

## Reproduction

1. Take a `satellite-network-v2` network with info_or_blog sites and a hero photo per homepage.
2. Render with `run-sites.ts --network <id> --sites site-1,site-7 --upgrade` to 1.10.2.
3. Open `dist/index.html`. The page opens with an h1 "Home" in a card over the photo, and the hub has no grid or path section.

Seen on every homepage rendered. Other sites in this network were not rendered on 1.10.2.

## Expected behavior

The renderer can produce homepages of the quality shown in operator-picked mockups: a homepage headline in place of the page title "Home", a photo-led hero with the headline set on the photo, a hub guide grid, a procedure path or timeline, and a styled header and nav with a Contact call to action. Per-site picks from `design-create-mockup` can be carried into the render instead of being decorative only.

## Urgency

Blocks shipping this network at a quality the operator accepts. The only workaround is a local renderer patch on top of 1.10.2. A local patch to 1.8.7 is what made this framework update clash and need `--overwrite`, so the operator chose to wait for upstream instead.

## Suspected cause

Agent view, supported by the inspected code. Profiles control only type, spacing and surface values. Layout comes from five fixed module slots, and none of the slots has a module that matches these mockups.

- `renderers/1.10.2/modules.json` lists only `header_nav` (brand-left, brand-center, nav-minimal, brand-right), `hero` (hero-lede, hero-split, hero-plain, hero-band), `hierarchy`, `columns` (single, two-col, two-col-left, cards) and `footer`. There is no slot for hub sections like a guide grid or a path.
- `profiles.json` fields are fonts, typeScale, lineHeight, spacingRem, radiusRem, border, shadow, surfaceRhythm, section/card/hero padding, hero align and themeModes. None of them change structure.
- In `scripts/render-page.ts` `heroModule()` (line ~281), the h1 is always `source.title`, which is "Home" for the homepage. When a `hero-background` photo exists, `text()` wraps the title in `<div class="bg-surface-card">`, which makes the white box over the photo. The `hero-split` variant adds an "Explore" aside of the first three nav entries.
- Contributing condition: `design-create-mockup` output is not an input to `dev-render-satellite`, so a picked mockup cannot steer module choice.

Files read: `renderers/1.10.2/modules.json`, `profiles.json`, `scripts/render-page.ts` (hero section), `templates/styles.ts` (hero rules), the two mockup variant notes. These are the installed copies in the origin repo from release 620d7d54, not the destination source.

Not inspected: the network-assignment prepass, and whether a newer upstream build already adds layout modules. Would disprove: an existing module or profile field that renders a headline over a full-bleed photo or a hub grid.

Related reports:
- Tamdoma/tamdoma-framework#344, closed. Its fix added profiles but not layout modules, so this is the remaining gap.
- Tamdoma/tamdoma-framework#365, open. Same network family: stale variant assignments block re-rendering after the upgrade.

Searched Tamdoma/tamdoma-framework (all states) for "satellite hero layout" and "render-satellite layout modules" (limit 8), and for my own reports created since 2026-10-20 (limit 20).

## Source: operator 2026-10-23 door messages

I don't think it needs to be deterministic. We should let the LLM do its work and the work should be varied a lot. These sites must not look the same, they have to look different from each other.

yes, autopilot mode, consult with b

(The "yes" answers A's offer: "Want me to chart #366 with your note as the direction? I'd start by reading what that skill and the renderer already do, then bring you a round on where the design step lives and how much the model gets to decide." A's preceding proposal: a varied model design step per site whose output is saved with the site, plus a fixed render step, so re-renders and upgrades keep each site's look.)

## Source: operator 2026-10-23 correction

Wait, what is this all about? What are we even talking about? These are real websites. These have nothing to do with satellite websites.

yes, satellite sites, drop the mockup parts. This is about satellite websites, not the blueprints that have to do with the client's actual website. The satellite websites only have to be related to the industry, but they should not have any con constrictions or constraints when it comes to the actual design. The design is up to the model. Probably in our case Claude Opus 5.5.

(The first message answers A's request for the two #366 mockup files. The second answers A's question whether "These sites must not look the same" meant the satellite sites. Effect: #366's claim that the mockups were picks for satellite sites is wrong, and the mockups belong to the client's real website.)

## Agent findings

- satellite-renderer-1-10-3 Off route records the uncovered part as "a product and content-contract decision with no approved input today (B rebuttal B3)" (`issues/chart/satellite-renderer-1-10-3/CHART.md`).
- Chart design-homepage-variants (handed off 2026-09-23) carries operator lock 2026-09-23 for website homepage mockups: "no hardcoded design. Every library and instruction stays loose enough for the model's creativity."
