# Intake: section-photo-cover

## Scope

Destination (proposed, open for this chart's forks): a satellite photo placed as a background covers its box at every capture width without repeating or a seam. The hero-background part reported in #379 is already delivered on main by renderer 1.10.3 (closed leaf satellite-renderer-1-10-3, commit 8d1ef2ae0, landed 2026-10-23 after release 3cc13e17e that the reporter ran); the uncovered part is the `section-background` placement, which still emits an inline CSS `background-image` with no size or repeat rule. Handed under autopilot as one of nine mirrored seeds.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#379 (partial: hero part delivered by satellite-renderer-1-10-3 @ 8d1ef2ae0)
- Operator: 2026-10-23 door pane wA:pMT, autopilot switch-on message

## Source: operator 2026-10-23 wA:pMT

I just pulled nine issues from GitHub. I need you to chart them out. Use slot B which is already an active pane inside of your herder tab. Use autopilot mode.

## Source: Tamdoma/tamdoma-framework#379

# Satellite hero-background photos narrower than the viewport render tiled with a visible seam (renderer 1.10.x), and the rendered review files it as a photo defect

Source: Tamdoma/tamdoma-framework#379
URL: https://github.com/Tamdoma/tamdoma-framework/issues/379

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On network `sbb-scarsdale-ny-2026-q4` (blueprint satellite-network-v2, Linux, framework release 3cc13e17ec876b16ee4e5642c51c122d6642d7da), network-rendered-review r5 failed site-4 with this photo finding:

> mailbox-driveway-golden.webp (hero-background on /contact-information) renders tiled with a visible vertical seam near x=1312 at 1440 instead of covering the hero band.

Evidence: `seo/satellite-network/sbb-scarsdale-ny-2026-q4/site-4/08-review/capture/contact-information-1440.png`. The photo is a 1312x1199 WebP. At 1440 wide, a second copy of the photo starts at x=1312.

The renderer was 1.10.3. This is a local cut of 1.10.2 that adds only a #367 dark-mode card patch to `templates/styles.ts`. The hero CSS and `heroModule()` are unchanged from 1.10.2.

Hero-background photos in this network:

- site-1 home: 1536x1024.
- site-2 options-for-loose-neck-skin: 1536x1024.
- site-3 home: 1536x1024.
- site-3 cellulite-treatment-basics: 1024x1536. Rendered review r5 has no top-of-page 1440 capture of this page, so its hero was not reviewed.
- site-4 leg-and-spider-vein-treatments: 1536x1024.
- site-4 contact-information: 1312x1199. This one failed.

## Location

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `heroModule()`, around lines 287-292. A `hero-background` photo is emitted only as an inline `style="background-image: url('...')"` on the hero section.
- `.claude/skills/dev-render-satellite/templates/styles.ts`: the hero rules (`.hero`, `.hero-band`, `.hero-plain`, `.hero-split`, around lines 258-274) set padding and layout only.
- Seen through network-rendered-review (`test-rendered-satellite-batch`).

## Reproduction

1. Place a `hero-background` photo about 1300px wide on any page of a satellite site.
2. Run network-build on renderer 1.10.2 or 1.10.3.
3. Capture or open the page at 1440px wide. The photo repeats with a seam at its own width.

Seen once, on site-4.

## Expected behavior

The hero-background photo covers the hero box at every capture width, with no repeat or seam. Or the photo gate rejects hero-background photos that are too small to cover the widest capture width.

## Urgency

The rendered review fails the site. The finding is filed as `kind: photo` against `photos.json` entry 5, so the repair path points at the photo gate even though the photo is a valid placement. The operator has to swap or upscale the photo by hand. Workaround: use hero-background photos at least 1440px wide.

## Suspected cause

The renderer never sets `background-size`, `background-repeat` or `background-position` for hero-background photos. A grep finds 0 `background-size` matches in every frozen `renderers/*/render.js` from 1.0.0 to 1.10.3, and 0 in `templates/styles.ts`. So the browser default `repeat` / `auto` applies, and any photo narrower or shorter than the hero box tiles.

Contributing condition: the photo gate puts no minimum width on hero-background photos. Photos wider than 1440 hide the bug, which is why the 1536-wide heroes in this network look correct.

- Whose view: agent.
- Files read: `scripts/render-page.ts` (heroModule), `templates/styles.ts` (hero and card rules), frozen `renderers/*/render.js` (grep only). These are the installed framework copies in the consumer repo, and their provenance from the release was not separately verified.
- Not inspected: the photo-gate size checks, and whether site-3's 1024-wide portrait hero also tiles. A clean 1440 capture of site-3 `/cellulite-treatment-basics/` with no repeat would disprove the general claim.
- Related reports, searched in Tamdoma/tamdoma-framework, all states (the account's reports since 2026-10-21, limit 20, plus searches for "heroModule background", "tiled", "seam", "background-repeat", "background-size", "hero photo cover", each with limit 6-8):
  - #371: the hero-background photo is a late-loading CSS background. Same emit path, different defect (performance).
  - #366: hero design on 1.10.2. Different defect.
  - #373: phone menu toggle overlap, seen in the same review round. Different defect.
  - None covers background tiling.

## Agent findings

Shared opening map (covers #378, #379, #380): /home/ivan/Work/infra/tamdoma/framework/issues/chart/pruned-child-recovery/slots/map-A.md and map-B.md, sections "#379".

- Framework renderer 1.10.3 renders `hero-background` as `<img class="hero-bg">` with `object-fit: cover` (`.claude/skills/dev-render-satellite/scripts/render-page.ts` `heroModule`, `heroBgImg`; `templates/styles.ts` `.hero-has-photo .hero-bg`; frozen `renderers/1.10.3/render.js` the same). Release 3cc13e17e does not contain commit 8d1ef2ae0; the reporter's "1.10.3" was a local cut of 1.10.2 (A,B).
- `section-background` photos still emit `<section data-section="..." style="background-image: url('...')">` (render-page.ts, the `sectionPhoto` branch; frozen 1.10.3 render.js the same), and `templates/styles.ts` has no `background-size`, `background-repeat` or `[data-section]` rule, so a section wider than its photo tiles (A; B's map did not inspect this placement). `section-background` is a live operator-placed placement validated by `scripts/photo-image.ts` `checkTarget`.
- `scripts/render-sites.ts` `RENDERER_VERSION` is 1.10.3; `resolveRendererVersion` keeps a site's recorded version unless `renderer_upgrade` is set, so consumers get a fix only through an explicit upgrade (B).
- Photo gate (`scripts/photo-gate.ts` `buildPhotosDoc`, `scripts/photo-image.ts` `validatePhotoEntries`) puts no minimum width on background photos; with cover rendering this is a sharpness question, not tiling (B).
- Rendered review files a broken placed image as `kind: photo` (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`); `verify-rendered-review.ts` `mergeReviewFindings` blocks photo findings without repair entries while module defects halt as renderer defects (B).
- `issues/open/satellite-homepage-design/design-render-path` freezes renderer 1.11.0 for saved homepage designs; inner pages keep `heroModule`; no open leaf owns section backgrounds (A,B).
