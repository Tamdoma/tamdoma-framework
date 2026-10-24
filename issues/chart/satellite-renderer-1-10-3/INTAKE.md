# Intake: satellite-renderer-1-10-3

## Scope

Destination: one frozen renderer release, 1.10.3, carrying every satellite output fix that lives in the renderer bundle. 1.10.2 is frozen and pinned by consumers, so these fixes reach networks only through a new version.

- #364 prose overflow at 360px
- #367 scheme-aware foreground aliases for the contrast audit
- #371 hero photo LCP
- #372 role-based font preload
- #373 phone menu toggle overlap
- #366, part only: the homepage hero drops the white card and sets the h1 on the photo with a scrim. The headline source, hub guide grid, procedure path, styled nav and mockup-driven layout stay uncovered, so #366 stays open and is not in any leaf's sources.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#364
- GitHub: Tamdoma/tamdoma-framework#367
- GitHub: Tamdoma/tamdoma-framework#371
- GitHub: Tamdoma/tamdoma-framework#372
- GitHub: Tamdoma/tamdoma-framework#373
- GitHub: Tamdoma/tamdoma-framework#366 (partial match, uncovered part listed under Scope)
- Operator: 2026-10-22 door message

## Source: Tamdoma/tamdoma-framework#364

# Satellite pages scroll sideways at 360px when body text contains a long unbreakable word such as a domain (renderer 1.9.1)

Source: Tamdoma/tamdoma-framework#364
URL: https://github.com/Tamdoma/tamdoma-framework/issues/364

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Pages built by dev-render-satellite on renderer 1.9.1 scroll sideways at 360px when body text holds a long word that cannot break, such as a domain.

Network sun-aesthetic-2026-q4, site-5. The ranked-list item "Advanced Skin and Body Solutions: 1 category (www.advancedskinandbodysolutions.com)" appears on two pages:
- `/locating-an-authorized-ultherapy-provider-near-bellevue`
- `/selecting-a-laser-hair-removal-clinic-in-bellevue`

Playwright (Chromium) at 360x800 measured the same on both pages:
- LI scrollWidth 306 vs clientWidth 288
- OL and `.layout-single` scrollWidth 346 vs 328
- `main.container` scrollWidth 362 vs 360

The rendered-review capture for the ultherapy page measured `overflow_x_px` 17, with a 15px classic scrollbar visible. test-rendered-satellite-batch then failed site-5 with a `page_content` finding of horizontal overflow at 360. The capture for the laser page measured `overflow_x_px` 0, although Playwright shows the same 18px LI overflow there, so the capture missed it on that page.

The built CSS (`07-build/dist/assets/*.css`) has no `overflow-wrap`, `word-break` or `hyphens` rule.

## Location

`.claude/skills/dev-render-satellite/templates/styles.ts` (renderer 1.9.1). The finding came from the satellite-network-v2 blueprint, phase network-rendered-review (test-rendered-satellite-batch).

## Reproduction

1. Render a satellite site where a body paragraph or list item contains a word wider than the 360px content column, for example `www.advancedskinandbodysolutions.com` in a topn_list ranked list.
2. Load the page at 360px width and compare `document.documentElement.scrollWidth` with `clientWidth`.

It happens every time for that content.

## Expected behavior

Long words, domains and URLs in body text wrap inside the column at 360px, and the page does not scroll sideways.

## Urgency

Rendered review fails the site, so the network cannot reach network-human-gate. Content is frozen by then, so the operator has no repair route inside the workflow except a renderer fix. Known workaround: none inside the workflow.

## Suspected cause

`styles.ts` sets no `overflow-wrap` (or `word-break`) on body text. Any long domain, URL or compound word that content emits wider than the column therefore overflows its box and widens `main`. The renderer already limits other wide content: line 164 has `.table-scroll { max-width: 100%; overflow-x: auto; }` and line 88 has `min-width: 0` on header nav items. None of these rules applies to inline text.

The capture measuring 0 on the laser page, despite the same overflow, may point to a separate gap in how `overflow_x_px` is measured. That is not confirmed.

Whose view: agent.

Files read: `.claude/skills/dev-render-satellite/templates/styles.ts` (grep for overflow-wrap, word-break, hyphens, table-scroll), the built site-5 `dist` HTML and CSS, and the site-5 `08-review/capture/*-360.json` files. All are consumer-repo copies installed by framework update, not the destination source.

Not inspected: the capture script's `overflow_x_px` code, and whether other modules (headings, footer, breadcrumbs) have the same exposure. A rule like `overflow-wrap` already present on body text in the upstream source would disprove the main cause.

Linux, not Windows. The repo path contains spaces.

Related reports:
- Tamdoma/tamdoma-framework#335: the same 360px sideways scroll, caused by tables. Fixed with `.table-scroll`, which does not cover inline text.
- Tamdoma/tamdoma-framework#334: the same symptom, caused by the hero-plain photo.

Searched Tamdoma/tamdoma-framework with states all: "overflow-wrap" (limit 5), "long domain overflow", "word wrap 360", "overflow_x_px", "styles.ts overflow" (limit 5 each), and the filing account's reports since 2026-10-20 (limit 30).

## Source: Tamdoma/tamdoma-framework#367

# Satellite network-build halts CONTRAST_BELOW_AA on renderer 1.10.2 because dark-mode cards get a dark background but keep light-mode text colors

Source: Tamdoma/tamdoma-framework#367
URL: https://github.com/Tamdoma/tamdoma-framework/issues/367

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

On renderer 1.10.2, `run-sites.ts --network sun-aesthetic-2026-q4 --upgrade <upgrade file to 1.10.2>` built site-1 (profile `prof-modern`), then the per-site 08-audit failed `CONTRAST_BELOW_AA` with 92 dark-mode findings on 6 routes. That gave site-render `AUDIT_FAILED` and `HALT NETWORK_BUILD_FAILED site=site-1: site site-1 audit`. Sites 2-10 never ran.

Measured in dark mode on card surfaces (for example `--bg-dark-elevated: #2b3126`):
- body text `#373e60`, contrast ratio 1.287
- link `#1f5c81`, contrast ratio 1.851

In the built CSS (`site-1/07-build/dist/assets/site.1e289ae1aa328b07.css`), the `@media (prefers-color-scheme: dark)` block sets `--profile-card-bg: var(--bg-dark-<rhythm>)`, but the `.bg-surface-*` classes set `--fg-*` only from `--fg-light-*` tokens. The `--fg-dark-*` tokens are defined but never referenced.

## Location

`dev-render-satellite`, renderer 1.10.2 (framework release 620d7d54), satellite-network-v2 phase network-build, `.claude/skills/dev-render-satellite/templates/styles.ts`. Linux, not Windows.

## Reproduction

Build any satellite site on renderer 1.10.2 with a font profile and `themeMode: both`, then run the network-build audit. It happened once on site-1. Not yet run on the other sites, because the network halts at the first failure.

## Expected behavior

In dark mode, text on dark card surfaces uses the dark-scheme foreground tokens and passes AA contrast, so network-build passes the audit.

## Urgency

High. No 1.10.2 network with a profile card surface can pass network-build. The renderer is framework-owned and frozen, so the operator has no repair route inside the workflow. Workaround: none, other than not using 1.10.2.

## Suspected cause

`styles.ts` around line 103 pushes `--profile-card-bg: var(--bg-<scheme>-<surfaceRhythm or base>)` for each scheme, so in dark mode the card background resolves to a dark token. Line 157 (`.body-card.bg-surface-card, .hero-side.bg-surface-card, .hero-band-card.bg-surface-card { background: var(--profile-card-bg, …) }`) applies that background. But lines 133-135 build the `.bg-surface-<surface>` foreground aliases from `primary` only (`--fg-<role>: var(--fg-<primary>-<surface>-<role>)`). They are emitted once outside the scheme media query, so text keeps the light foreground on a dark card. This pattern is new with the 1.10.2 profile surfaces: the background is scheme-aware but the foreground is not. Every 1.10.2 profile in this network has `surfaceRhythm` card, elevated or flat, so all 10 sites are expected to fail the same way. Only site-1 was observed.

Whose view: agent.

Files read: `.claude/skills/dev-render-satellite/templates/styles.ts` (lines 95-137, 150-160) and site-1's built CSS. These are the installed framework copies in the consumer repo.

Not inspected: the audit's contrast code and the other 9 sites' CSS. Evidence that would disprove this: a site with a profile card surface passing the dark-mode contrast audit on 1.10.2.

Related reports: Tamdoma/tamdoma-framework#364 is open and also blocks this network on 1.10.2, but it is a different defect (no overflow-wrap on body text). Searches on Tamdoma/tamdoma-framework, state all: "contrast dark" (limit 10), "styles.ts dark" (limit 10), and author @me created:>=2026-10-20 (limit 20). No report covers this defect.

## Source: Tamdoma/tamdoma-framework#371

# Satellite network-build halts LIGHTHOUSE_FLOOR_FAILED (performance 82 < 85) on renderer 1.10.2 because the hero-background photo is a late-loading full-size CSS background (suspected)

Source: Tamdoma/tamdoma-framework#371
URL: https://github.com/Tamdoma/tamdoma-framework/issues/371

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On Linux, with blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, renderer `dev-render-satellite` 1.10.2 and 5 info_or_blog sites, network-build r8 halted:

```
HALT: NETWORK_BUILD_FAILED site=site-1 audit: LIGHTHOUSE_FLOOR_FAILED index:performance
```

- The site-1 home page scored 82 on performance (the floor is 85). Two runs on the same dist gave the same score.
- LCP 5.0 s, FCP 1.4 s, TBT 0 ms, CLS 0.009.
- The LCP element is the home hero photo `scarsdale-street-autumn.jpg`, a 672,249-byte 1536x1024 JPEG. It is copied unchanged to `07-build/dist/assets/`.
- Lighthouse shows about 1.37 s of resource load delay, because the photo is found only after the stylesheet loads. It also shows about 2.66 s of render delay and estimates about 1.2 s saved by WebP.
- The build stops at the first failing site, so sites 2-5 were never rendered.

## Location

- `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `heroModule()` lines 287-292: a photo with placement `hero-background` is written as an inline `style="background-image: url(...)"` on the hero `<section>`. This happens for every hero variant (`hero-split`, `hero-plain`, `hero-band`, `hero-lede`).
- `render-page.ts:525-528`, page `<head>`: `rel="preload"` is written only for fonts (`ctx.assets.fontPreload`), never for the hero photo.
- Workflow: satellite-network-v2 phase network-build, then the per-site audit Lighthouse floor.

## Reproduction

Give a site a `hero-background` photo of about 650 KB at 1536x1024 and run network-build on renderer 1.10.2. It failed in both runs seen.

## Expected behavior

A valid photo-gate placement should not halt network-build on the per-site Lighthouse performance floor.

## Urgency

This blocks network-build for the whole network, because the build halts at the first failing site.

The possible workaround is to re-encode the hero photo smaller by hand before the build. It has not been tried yet.

## Suspected cause

- **Main condition:** the renderer turns the LCP photo into a CSS background. The browser finds it late, nothing preloads it, it has no `fetchpriority`, and it is served at full source size. The renderer makes no responsive sizes and does not re-encode photo-gate files.
- **Contributing condition:** the photo gate sets no size limit on hero photos. Other hero photos in this network are 175-545 KB.
- **Possible factor:** the self-hosted font preloads and larger stylesheet in 1.10.2 may push the photo's discovery later. This was not measured.
- Whose view: agent.
- Files read: `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`heroModule`, head assembly). This is the installed framework copy in the consumer repo, at release 620d7d54.
- Not inspected: the Lighthouse throttling settings in the per-site audit. Not checked: whether the same photo passed on 1.8.7 with the same LCP element. A passing run with the same photo as an early `<img>` would disprove the discovery part.
- Related reports, searched in Tamdoma/tamdoma-framework, state all, using the filing account's reports since 2026-10-20 plus the keywords "hero-band", "LIGHTHOUSE_FLOOR_FAILED", "hero background-image" and "Lighthouse performance LCP":
  - #366: hero design on 1.10.2, a different defect.
  - #367: another 1.10.2 network-build halt, caused by contrast.
  - #308 (closed): a Lighthouse SEO floor failure on noindex pages, a different floor.
  - #219: no page-speed data in technical SEO audits, a different surface.

## Source: Tamdoma/tamdoma-framework#372

# Satellite network-build halts LIGHTHOUSE_FLOOR_FAILED on renderer 1.10.2 with font layout shift (CLS 0.205) because the single font preload is the alphabetically first family, not the body font (suspected)

Source: Tamdoma/tamdoma-framework#372
URL: https://github.com/Tamdoma/tamdoma-framework/issues/372

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On Linux, with blueprint `satellite-network-v2`, network `sanara-lodi-2026-q4` and renderer `dev-render-satellite` 1.10.2 (upgrade pin over all 10 sites), network-build halted in both `run-sites.ts` runs:

```
HALT: NETWORK_BUILD_FAILED site=site-6 audit: bioidentical-hormone-providers-ranked:performance
```

- Halt code `LIGHTHOUSE_FLOOR_FAILED`. Performance floor is 85.
- site-6 uses profile `prof-editorial` (heading Merriweather, body Source Sans 3).
- The built page preloads only `/assets/fonts/merriweather-latin-400-normal.woff2`. All four `@font-face` rules use `font-display: swap`, with no `size-adjust` or `ascent-override` fallbacks.
- Sites 1-5 rendered at 1.10.2 and passed. The build stops at the first failing site, so sites 7-10 were never rendered.

Measured on a copy of the site-6 dist, served with the audit's own `serveStatic` (`.claude/skills/_shared/libraries/static-http.mjs`) and `lighthouse <url> --output=json --quiet --chrome-flags=--headless --disable-crash-reporter` (Lighthouse 12.8.2), 4 runs each on `/bioidentical-hormone-providers-ranked/`:

| Variant | Performance | CLS |
|---|---|---|
| As built (preload Merriweather 400) | 89, 84, 84, 89 | 0.205 every run |
| Single preload switched to `source-sans-3-latin-400` | 95, 99, 99, 99 | 0.029, 0, 0, 0 |
| Preload Merriweather 400 + 700 and Source Sans 3 400 | 100 x4 | 0 |
| `font-display: optional` instead of `swap` | 99, 94, 94, 93 | 0, LCP up to 3.15 s |

## Location

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts:833` and `:903`: `fontPreload: profileFaces.length > 0 ? [profileFaces[0]!.href] : undefined`.
- `.claude/skills/dev-render-satellite/scripts/profiles.ts:245-257` `fontFacesFor()`: returns `fonts.json` faces filtered to the heading and body families, in manifest order.
- `.claude/skills/dev-render-satellite/scripts/write-fonts.ts`: writes `fonts.json` sorted by family, 400 before 700.
- `.claude/skills/dev-render-satellite/templates/styles.ts:58`: every face is written with `font-display: swap`.
- `.claude/skills/dev-render-satellite/test/design-profiles.test.ts`: asserts `font-display: swap` and exactly one font preload per page.
- Workflow: satellite-network-v2 phase network-build, per-site audit Lighthouse floor (`test-audit-satellite-network/scripts/audit-core.ts` `runLighthouse`, one run per sampled page).

## Reproduction

Render a site with a profile whose heading family sorts before its body family (for example `prof-editorial`) at renderer 1.10.2 and run the per-site audit. On site-6 it failed in both build runs and in 4 of 4 manual Lighthouse runs. Pages on sites 1-5, some of which also preload a heading face, passed, so it depends on the page.

## Expected behavior

A site rendered with a pool profile should not halt network-build on the per-site Lighthouse performance floor because of font loading.

## Urgency

Blocks network-build for the whole network, since the build halts at the first failing site. No workaround inside the consumer's content or config. Changing the preload needs a renderer change and a new frozen renderer version.

## Suspected cause

- **Main condition:** the single preload is `profileFaces[0]`, and face order comes from `fonts.json`, which is sorted by family name. The preloaded face is the 400 weight of whichever family sorts first, not the body face. For 8 of 16 pool profiles that is a heading face: editorial, bookish, gazette, display-slab, quiet-sans, ledger, antique, warm.
- **Contributing condition:** with `font-display: swap` and no metric-matched fallbacks, the late body face (and heading 700) reflows text after first paint. Preloading the body face alone removed the shift in the measurement above.
- **Contract:** `design-profiles.test.ts` fixes `swap` and exactly one preload, so the one-preload rule is tested but which face it picks is not.
- Whose view: agent.
- Files read: the files under Location. These are the installed framework copy in the consumer repo at release 620d7d54, not the destination source.
- Not inspected: why the same Lighthouse runs under `python3 -m http.server` gave CLS 0 (served-header or timing difference). Sites 7-10 not measured.
- Related reports, searched in Tamdoma/tamdoma-framework, state all, the filing account's reports since 2026-10-20 (limit 20) plus keywords "font preload", "font-display", "Lighthouse performance", "fontPreload", "CLS font" (limit 8):
  - #371: another 1.10.2 `LIGHTHOUSE_FLOOR_FAILED`, caused by a late hero-background photo LCP with CLS 0.009. Different mechanism.

## Source: Tamdoma/tamdoma-framework#373

# Satellite phone menu (renderer 1.10.2): the open "× Menu" toggle sits on top of the menu's own nav links on every menu style, and rendered-review-verify halts PAGE_CONTENT_REPAIR_REQUIRED with no repair path

Source: Tamdoma/tamdoma-framework#373
URL: https://github.com/Tamdoma/tamdoma-framework/issues/373

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

At phone width (390px), when the mobile menu is open, the "× Menu" toggle is drawn on top of the menu's own nav links and covers one of them. Example: on site-2 the toggle covers the "Integrative Care" link.

Seen 2026-10-22 on network apollo-house-nyc-2026-q4 at framework release 620d7d54fd7ef03e0682a673e0a6b655518484f1 (RENDERER_VERSION 1.10.2, `render-sites.ts:72`), in every site's `08-review/capture/home-390-menu-open.png`. It shows on all three menu styles (drawer: sites 1, 4, 7, 10; overlay: 2, 5, 8; sheet: 3, 6, 9) and all header variants used (nav-minimal, brand-left, brand-center).

The capture measurements (`menu_open`: controls, last_link_visible, closes, js_off) all pass, so the overlap is not detected there.

test-rendered-satellite-batch filed it as `page_content` findings on sites 2, 3, 4, 5, 6 and 8. Sites 1, 7, 9 and 10 passed only because the toggle landed beside a short link. Then `verify-rendered-review.ts` halted:

```
HALT: PAGE_CONTENT_REPAIR_REQUIRED: site=site-2 url_path=/: home-390-menu-open.png: the open menu's "× Menu" toggle overlaps the "Integrative Care" nav link
```

## Location

`.claude/skills/dev-render-satellite/templates/styles.ts` (mobile menu CSS), seen through network-rendered-review and network-review-verify (`test-audit-satellite-network`, route `rendered-review-verify`).

## Reproduction

1. Build any satellite site on renderer 1.10.2.
2. Open it at 390px wide and open the menu (or view `08-review/capture/home-390-menu-open.png`).
3. The toggle sits over the first rows of nav links.

Frequency: every site in a 10-site network.

## Expected behavior

The open menu's links never sit under the toggle, on any menu style.

## Urgency

Blocks network-review-verify. `page_content` findings have no automatic repair, and a chrome repair edits `chrome.json`, not renderer CSS, so there is no repair route inside the network. Downstream repairs for other findings (assignment) also wait. Workaround: none without a local edit to `styles.ts`, which a later framework update would then stop on.

## Suspected cause

The phone menu panel is positioned from the top of the viewport with no space reserved for the toggle, while the toggle stays in its header position above the panel.

- `styles.ts:196`: `.site-menu > summary { ... position: relative; z-index: 2; ... }`
- `styles.ts:230-233`, inside `@media (width < 70rem)`: `.site-menu > nav { position: fixed; z-index: 1; max-height: 100dvh; overflow: auto; padding: 1rem; ... }`, drawer `top: 0; left: 0; bottom: 0`, overlay `inset: 0`, sheet `top: 0; left: 0; right: 0`.

The panel's content starts 1rem from the viewport top, the summary (z-index 2) is painted over it, and nothing offsets the nav content below the toggle or moves the toggle. Contributing: the capture's menu checks measure link count and visibility of the last link, not overlap with the toggle, so the defect passes capture and only shows up in the visual review, where it is classed as page content.

Whose view: both (reporter observation, agent read of the CSS).
Files read: `.claude/skills/dev-render-satellite/templates/styles.ts` (lines 190-245), `.claude/skills/dev-render-satellite/scripts/render-sites.ts:72`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (halt rules). These are the vendored framework copy in the consumer repo at the release above.
Not inspected: the capture script's menu measurement code. Would disprove: a site whose open menu reserves top space for the toggle on this release.
Related reports: Tamdoma/tamdoma-framework#344 (closed; broken phone headers and a raw "Menu" details element, different defect), Tamdoma/tamdoma-framework#79 (closed; one mobile-menu pattern, different defect), Tamdoma/tamdoma-framework#366 (open; homepage hero layout, unrelated mechanism). Searched Tamdoma/tamdoma-framework, states all: author @me created since 2026-10-20 (limit 30), "menu summary overlap" (limit 10), "styles.ts menu" (limit 10).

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

## Source: operator 2026-10-22 door message

/chart-issues Look at the newly pulled issues. Use slot B as a consultant, categorize them, consolidate them and find the best, most elegant solutions that don't bloat the code. Elegance, simplicity and scalability. I give you full permissions to work on autopilot.

## Agent findings

Base: main `6a8e5a85b`. Opening maps and rebuttal: `issues/chart/hook-evidence-integrity/slots/map-merged.md`, `map-B.md`, `map-rebuttal-B.md`. (A,B) marks a line both maps hold.

- `RENDERER_VERSION = "1.10.2"` (`.claude/skills/dev-render-satellite/scripts/render-sites.ts:72`). `freeze-renderer.ts` refuses an existing version. 1.10.2 was patched in place three times on 2026-10-22 inside its freezing leaf (`92afdc0be`, `4bb9427a2`, `a933c2371`), and consumers now run it. (A)
- The bundle carries `site-dist.ts`, `styles.ts`, `render-page.ts` and a copy of `variant-assignment.ts`. Fixes here reach only a new frozen version, so the release must be checked on the final frozen output. (A,B)
- #364: prose needs an inherited `overflow-wrap: anywhere`. Tables and code keep their own scroll. (A,B)
- #367: `templates/styles.ts:103` sets the background alias per scheme while `:134-135` derive foreground from the primary only (`:157`). Setting both aliases per scheme lets the existing contrast audit pass. (A,B)
- #373: `templates/styles.ts:196` and `:231-234` let the open menu cover the toggle on drawer, overlay and sheet. The existing visual review caught it and `verify-rendered-review.ts:536` already blocks the finding, so no capture change is needed. (A,B after rebuttal B2)
- #372: `site-dist.ts:833` and `:903` preload only `profileFaces[0]`, and `write-fonts.ts:48` sorts faces by family, so the preloaded face is not the body face. `test/design-profiles.test.ts:309-313` asserts exactly one preload. Keep `font-display: swap`. (A,B)
- #371: `render-page.ts:290` paints the hero photo as an inline CSS background, `:526` preloads fonts only, and `site-dist.ts:908` copies the raw photo. The fix is an `<img>` in the initial HTML with fetch priority and sized derivatives. Reuse the existing sharp encode in `.claude/skills/_shared/scripts/photo-intake-optimizer.ts:256-262`, while each surface keeps its own source ownership, derivative identity and provenance. (A,B after rebuttal B11)
- #366: `render-page.ts:281` sets the h1 to `source.title` ("Home" on the homepage), `:284` uses `metaDescription` as the lede, and `text()` wraps the hero text in `bg-surface-card` when a background photo exists (`:293-294`). No approved homepage headline exists in the render inputs, so replacing "Home" would guess copy. Removing the card is independent. (A,B after rebuttal B3)

## Source: operator 2026-10-23 door message

yes, fix the mechanism first, then test it, and then continue charting until we're done with all the issues. Full autopilot. Use slot b as the consultant all the time.
