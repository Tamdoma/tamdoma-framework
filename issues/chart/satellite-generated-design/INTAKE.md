# Intake: satellite-generated-design

## Scope

Destination: every page of every satellite site (homepage, inner page kinds, header, footer, phone menu, logo, favicon) is designed by the model per site, fitting the client's industry, with the renderer's pool profiles and fixed slot modules removed, and no predictable pattern repeating across a network. Includes the build-time defects of the existing model-designed homepage path, which this destination makes the only path.

Not in this chart (later charts, recorded in CHART.md Off route): writer outline and phrasing repeats (#397, #398, #400, #412), review repair staleness (#404), accented slugs (#402), non-satellite seeds (#394, #395, #401).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#396
- GitHub: Tamdoma/tamdoma-framework#399
- GitHub: Tamdoma/tamdoma-framework#403
- GitHub: Tamdoma/tamdoma-framework#405
- GitHub: Tamdoma/tamdoma-framework#406
- GitHub: Tamdoma/tamdoma-framework#407
- GitHub: Tamdoma/tamdoma-framework#408
- GitHub: Tamdoma/tamdoma-framework#409
- GitHub: Tamdoma/tamdoma-framework#410
- GitHub: Tamdoma/tamdoma-framework#411
- GitHub: Tamdoma/tamdoma-framework#413
- GitHub: Tamdoma/tamdoma-framework#414
- GitHub: Tamdoma/tamdoma-framework#415
- Operator: door pane wA:pMT, 2026-10-26, messages 1-5 below

## Source: operator message 1 (2026-10-26, door open)

Look at all the pool issues. We are having an issue with the satellite website blueprint. The new version designs are still bad. We need to use the design system that the seeded issues are saying, because they're producing the best and the most varied types of results. Use slot B, which is Codex Sol six point one on high effort, and slot C which is the Pi harness with Muse Wonder Contributor one point zero also on high effort. Use autopilot mode.

## Source: operator message 2 (2026-10-26)

In fact, don't use autopilot mode, consolidate all the issues, show me where the biggest problems are and then I'll tell you if you're gonna use autopilot or not.

## Source: operator message 3 (2026-10-26)

Pay attention to patterns that we want to avoid as well.
elid

## Source: operator message 4 (2026-10-26)

We want to completely remove the pool profiles. They should have been removed before, but maybe we missed it. Every design has to be completely randomly generated while still looking good and using your own specific front end design skill. This is where we should start from. The only constraint is that the websites should use the design systems that are that fit the industry altogether.

## Source: operator message 5 (2026-10-26)

All custom page templates have to look different across the network. Do not use any predictable patterns for any of them.
Pass this on to the consultants.

## Source: operator message 6 (2026-10-26, after the split was approved)

do it all on autopilot mode, or you're gonna do handoffs now?

## Source: operator message 7 (2026-10-26, reply to A's question "A Stay attended ... B Autopilot. I approve the final review myself and do the handoff without stopping.")

b

## Source: Tamdoma/tamdoma-framework#396

# Satellite network-build halts LIGHTHOUSE_FLOOR_FAILED (CLS 0.335) although the body 400 face is preloaded, because the #372 one-preload rule leaves heading and 700 faces late (suspected)

Source: Tamdoma/tamdoma-framework#396
URL: https://github.com/Tamdoma/tamdoma-framework/issues/396

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

On Linux, with blueprint `satellite-network-v2` and network `ayang-pbn-2026-q4`, network-build halted on site-2:

```
HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit: index:performance,...
```

- Halt code `LIGHTHOUSE_FLOOR_FAILED` on all 7 sampled pages, all `:performance`. The floor is 85.
- site-2 has the seeded pool profile `prof-quiet-sans` (body Inter, heading Source Serif 4) and the `hero-split` hero. Its dist ships 4 faces: Inter 400/700 and Source Serif 4 400/700.
- The page already preloaded the body 400 face, `/assets/fonts/inter-latin-400-normal.woff2`, which is the face the #372 fix picks.
- Manual Lighthouse 12.8.2 on `/`: performance 83, CLS 0.335. The shifting node is `<section class="hero hero-split bg-surface-elevated">`. The late faces are `source-serif-4-latin-400` and `inter-latin-700`.
- A copy of the same dist that preloads all 4 faces scored performance 99 with CLS 0.
- After a local patch that makes `fontPreload` return every profile face href (in `site-dist.ts` and the frozen `renderers/1.11.2/render.js`), all 10 sites rendered at renderer 1.11.2 and passed audit, with comparison=pass.

## Location

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`: `fontPreload()`, documented as "#372: the one preloaded face is the body family's 400 weight". It is used for `fontPreload` in both render paths.
- `.claude/skills/dev-render-satellite/renderers/1.11.2/render.js`: the frozen copy of the same function, which network-build actually runs.
- `.claude/skills/dev-render-satellite/templates/styles.ts:58`: every face uses `font-display: swap`, with no `size-adjust` or metric-override fallbacks.
- `.claude/skills/dev-render-satellite/test/design-profiles.test.ts`: asserts exactly one font preload, and asserts that it is the body 400 face.
- Workflow: satellite-network-v2 network-build, per-site audit Lighthouse floor (`test-audit-satellite-network/scripts/audit-core.ts` `runLighthouse`, one run per sampled page, `lighthouse_sample_size_per_site` 7).

## Reproduction

1. Render a site whose profile has a heading family different from the body family and a hero whose text is the main above-the-fold content (seen with `prof-quiet-sans` + `hero-split`).
2. Run the per-site audit.

site-2 failed in the build run and in the manual Lighthouse run. Pages from sites with a single family (site-1, `prof-readwell` plain hero) passed. Frequency across the other profile/hero pairs was not measured on unpatched 1.11.2.

## Expected behavior

A site rendered with a pool profile should not halt network-build on the per-site Lighthouse performance floor because of web-font layout shift.

## Urgency

This blocks network-build for the whole network, because the build stops at the first failing site. Nothing in the consumer's content or config works around it. The only workaround is a local edit to the renderer source and the frozen bundle. Every framework update overwrites that edit, and it contradicts `design-profiles.test.ts`.

## Suspected cause

- **Main condition:** the renderer preloads exactly one face, the body 400. Profiles ship 4 faces, so the heading 400 face (hero headline) and body 700 face arrive after first paint and reflow the hero.
- **Contributing condition:** `font-display: swap` with no metric-matched fallback makes each late face resize text instead of swapping in place.
- **Prior evidence:** #372's own measurement table on `prof-editorial` already showed a body-only preload giving CLS 0.029 on one of 4 runs, while preloading 3 faces gave 0 on every run. The #372 fix chose the right single face but kept the one-preload rule.
- Whose view: both.
- Files read: the files under Location, from the installed framework copy in the consumer repo at release 063376a0. That copy is not the destination source. `site-dist.ts` and `render.js` in that copy now carry the local patch described above.
- Not inspected: per-profile CLS for the other 15 pool profiles on unpatched 1.11.2. Also not inspected: whether 2 preloads (body 400 + heading 400) are enough. The sample is one failing site.
- Related reports, searched in Tamdoma/tamdoma-framework, state all. Searches: the filing account's reports since 2026-10-24 (limit 20), plus keywords "font preload", "font-display", "LIGHTHOUSE_FLOOR_FAILED" and "fontPreload" (limit 8 each).
  - #372 (closed): the single preload picked the alphabetically first family. Its fix is the code path this report hits. Different defect, because here the right face is preloaded and the shift remains.
  - #371 (closed): late hero-background photo LCP. Different mechanism.


## Source: Tamdoma/tamdoma-framework#399

# Generated satellite logos repeat the same few shapes and one font across a network (metro-pain-clifton-2026-q4: sites 4, 5, 9, 10 identical)

Source: Tamdoma/tamdoma-framework#399
URL: https://github.com/Tamdoma/tamdoma-framework/issues/399

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

On Linux, network `metro-pain-clifton-2026-q4`, the generated `seo/satellite-network/metro-pain-clifton-2026-q4/site-*/06-images/logo.svg` files share the same structure across sites. Only colours and letters differ.

- Sites 4, 5, 9 and 10: identical circle + translucent triangle + single initial mark (each file 337 bytes; 1 circle, 1 polygon, 1 text).
- Sites 2, 3 and 6: identical circle + inner ring + initial + name (2 circles, 2 text; sites 2 and 6 are both 524 bytes).
- Sites 1 and 8: same rounded square + initial + name (1 rect, 2 text).
- Site 7 (1 rect, 2 text, 543 bytes) was not mentioned by the reporter.
- Every family sets `font-family` to "Arial, Helvetica, sans-serif", so no logo varies type.

## Location

- `design-bootstrap-image-slots/scripts/generate-logo.mjs` (`.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs`)
- `.claude/shared/logo-templates/` (8 families: civic, editorial, heritage, industrial, playful, precision, premium, wellness)
- `.claude/shared/logo-templates/_lib/text-rendering.mjs`

## Reproduction

Not provided as steps. Generate logos for a 10-site network with the design-bootstrap-image-slots skill and compare the `06-images/logo.svg` files. Seen on every site of this network.

## Expected behavior

Logos are distinct enough per site that a network is not recognisable from its marks, including type choice.

## Urgency

Affects every network, since all use the same generator. Workaround: hand-made logos.

## Suspected cause

Agent hypothesis, supported by the code read, not run. `generateLogoSvg` picks the family with `pick(logoFamilies, `${model.seed}|logo-family`)` (a hash modulo 8), then one of 4 composition variants and one of 2 temperaments. Selection is independent per site and has no uniqueness constraint across the network, so a 10-site network cannot avoid repeating families (8 families for 10 sites), and the small variant space makes identical marks likely. `systemFontStack = 'Arial, Helvetica, sans-serif'` in `_lib/text-rendering.mjs` is the single `font-family` used by `textNode`, so type never varies. Which seeds produced which family for the observed sites was not checked, nor whether each family's shape varies with seed beyond colours and letters.
Whose view: reporter (observation) and agent (cause).
Files read: `.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs`, `.claude/shared/logo-templates/index.mjs`, `.claude/shared/logo-templates/_lib/text-rendering.mjs`, `.claude/skills/design-bootstrap-image-slots/libraries/hash.mjs`; element counts of the ten `logo.svg` files. These are the project's installed framework copies, not confirmed as the destination source.
Not inspected: the individual family renderers, the seed values per site, and rendered output.
Related reports: Tamdoma/tamdoma-framework#344 (closed) lists "primitive logos" and look-alike sites in a broader report, but not repeated marks or the single font. Searched Tamdoma/tamdoma-framework, all states, limit 10, queries "logo templates font" and "generate-logo"; author-recent search returned only an unrelated report.


## Source: Tamdoma/tamdoma-framework#403

# Satellite review repair cannot separate two sites' chrome on renderer 1.11.2: nav-minimal renders like brand-left and grid footer renders like single-line, so sites with different slots still fail P2 chrome

Source: Tamdoma/tamdoma-framework#403
URL: https://github.com/Tamdoma/tamdoma-framework/issues/403

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

On renderer 1.11.2, sites site-1 and site-9 of network `sun-aesthetic-2026-q4` failed the rendered-review P2 chrome check (home, about, contact, thank_you) for 7 rounds in a row.

Repair round 7 ran `apply-review-repair.ts`, and the new assignments (source `review`) have different slots:
- site-1: `header_nav: nav-minimal`, `footer: single-line` (profile `prof-libre`)
- site-9: `header_nav: brand-left`, `footer: grid` (profile `prof-modern`)

The re-review still failed both sites because their screenshots match. Both have a one-row header with the logo on the left and the links on the right. Both have a footer stacked on the left with the copyright, the tagline and Contact. The reviewer noted that the module names now differ, and that it failed the sites on what the screenshots show. It proposed no replacement module.

In `site-9/07-build/dist/index.html`, the grid footer's second column is empty: `<div class="footer-cols"><div>…copyright, tagline, Contact…</div><div></div></div>`.

## Location

- dev-render-satellite renderer 1.11.2: `.claude/skills/dev-render-satellite/templates/styles.ts`, `.claude/skills/dev-render-satellite/scripts/render-page.ts`
- Rendered-review repair route in the network-review-verify phase (satellite-network-v2)

## Reproduction

1. Have two sites in one network whose rendered review fails P2 chrome against each other.
2. Let verify write assignment repairs, and let `apply-review-repair.ts` give one site `nav-minimal` with `single-line` and the other `brand-left` with `grid`, when neither site's client-link placement is `footer`.
3. Re-review. P2 chrome still fails.

Seen on 7 rounds in a row on this pair. Evidence:
- `seo/satellite-network/sun-aesthetic-2026-q4/site-{1,9}/07-build/variant-assignment.json`
- `site-{1,9}/08-review/site-review.json`
- log `.spec/testing/logs/test-rendered-satellite-batch/2026-10-26-rendered-review-r7-b1.md`
- compare `site-1/08-review/capture/404-1440.png` with `site-9/08-review/capture/404-1440.png`

## Expected behavior

Two sites with different `header_nav` and `footer` slots should render chrome that looks different enough to pass the P2 chrome check, or the repair should not choose slot pairs that look the same.

## Urgency

The network is blocked before the human gate, and repair rounds keep looping. A second judged profile repair halts with `REVIEW_PROFILE_BOUND`. There is no workaround inside the workflow. This happened on Linux, not Windows, in a repo path that contains spaces.

## Suspected cause

The renderer has distinct slot names that don't render visually distinct chrome. Assignment spread and review repair count two sites as different, while the reviewer correctly sees them as the same. That's why repair cannot converge.

- `templates/styles.ts:177` and `:191`: `nav-minimal` differs from `brand-left` only by `padding: 0.375rem 0` and a `1.25rem` site-mark. The flex row layout is the same.
- `scripts/render-page.ts:487-496`: the `grid` footer puts the copyright, footerLine and Contact in column 1 and only the client link in column 2. When the client link is not in the footer, column 2 is empty and `grid` renders the same as `single-line` (`render-page.ts:513`).

Whose view: agent.

Files read: `templates/styles.ts:170-237,299-301` and `scripts/render-page.ts:227-258,479-513`. Both are installed framework copies in the consumer repo, from release update commit 2d777b7a0 (release 063376a0f4b71a27e5ec33648416397ef512886e). They are not the upstream source.

Not inspected: how `apply-review-repair.ts` / `pickProfileForSite` chooses slots, and whether it compares visual equivalence. The hypothesis would be disproved if a `nav-minimal` / `brand-left` pair with both footers in use is known to pass P2 chrome elsewhere.

Related reports:
- #321 (closed): seeded assignments share chrome pairs. It already noted that `hero-plain` and `hero-lede` look the same, which is the same pattern for hero, but it doesn't cover header/footer.
- #344 (closed): look-alike template sites.
- #398 and #399 (open): other cross-site sameness, in section order and in logos.

Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-24 (limit 20), "footer variant identical" (limit 8, none found), "header_nav footer" (limit 8), "nav-minimal" (limit 6).


## Source: Tamdoma/tamdoma-framework#405

# Every satellite favicon in a network is the same roundel ring mark with only the letter changed (sbb-scarsdale-ny-2026-q4: 5 of 5 sites roundel:ring)

Source: Tamdoma/tamdoma-framework#405
URL: https://github.com/Tamdoma/tamdoma-framework/issues/405

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 sites, renderer `dev-render-satellite` 1.10.8 (local cut on installed release 3cc13e17ec).

All five favicons are the same shape and accent. Only the letter differs. From `seo/satellite-network/sbb-scarsdale-ny-2026-q4/site-*/07-build/favicon-assignment.json`:

| Site | mark_id |
|---|---|
| site-1 | roundel:ring:P |
| site-2 | roundel:ring:L |
| site-3 | roundel:ring:B |
| site-4 | roundel:ring:H |
| site-5 | roundel:ring:E |

The operator rejected the network at `network-human-gate` partly because every favicon is the same circle with a first letter.

## Location

- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` (header comment line 12: "New marks are letter-indexed: first free candidate in catalog order"; pick at lines 236-238)
- `.claude/shared/favicon-marks/catalog.ts` (`SHAPES` line 10, `ACCENTS` line 20, `markCandidates()` line 33)
- Photo gate and network build, which plan and commit favicon marks.

## Reproduction

Build any network whose sites have business names starting with different letters, then read each site's `07-build/favicon-assignment.json`. Seen on all 5 sites of this network.

## Expected behavior

Favicon marks differ in shape and accent across sites in one network, not only in the letter.

## Urgency

Every network with distinct initials ships favicons that look alike, which makes the sites easy to link together and fails the operator's visual review. Workaround: reassign marks by hand with `--favicon-reassign` per site.

## Suspected cause

`markCandidates(letter)` lists candidates in fixed order, `roundel:ring:<letter>` first, and `favicon-assign.ts` takes the first candidate not already held. Held marks only collide when two sites share a letter, so with distinct letters every site gets `roundel:ring`. Shape and accent only vary when letters repeat.

Whose view: agent.

Files read: `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`, `.claude/shared/favicon-marks/catalog.ts`, the five `favicon-assignment.json` files. Installed copy, not the destination source. The newer `tamdomasource/release` 063376a0f `favicon-assign.ts` (line 12 and the same pick logic) was read and is unchanged in this respect.

Not inspected: whether a later commit after 063376a0f changed candidate ordering.

Related reports: Tamdoma/tamdoma-framework#344 (closed, favicons unrelated to logos, different defect); Tamdoma/tamdoma-framework#399 (open, generated logos repeat shapes, same pattern in a different asset). Searched Tamdoma/tamdoma-framework, query "favicon mark shape", all states, limit 6: none found; plus @me reports since 2026-10-24.


## Source: Tamdoma/tamdoma-framework#406

# Satellite pages never show the generated logo.svg: the header brand is the favicon mark plus business-name text on every page

Source: Tamdoma/tamdoma-framework#406
URL: https://github.com/Tamdoma/tamdoma-framework/issues/406

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 sites, renderer `dev-render-satellite` 1.10.8 (local cut on installed release 3cc13e17ec).

`design-bootstrap-image-slots` writes `site-*/06-images/logo.svg` for every site, but no built page uses it. Across all five `07-build/dist` trees, 0 HTML files contain the string "logo", and no `dist/assets` folder holds a logo file. The header brand is the 96px favicon PNG plus the business name as text.

The operator rejected the network at `network-human-gate` partly because no site has a real logo, only a text string.

## Location

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `headerModule()` lines 227-231: brand is `<img class="site-mark" src="{ctx.assets.favicon}">` plus `<span class="brand-text">{businessName}</span>`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` line 443: `BOOTSTRAP_SVGS = ["logo.svg", ...]`, used for the bootstrap stamp and existence check.
- `.claude/skills/design-bootstrap-image-slots` (writes `06-images/logo.svg`).

## Reproduction

Build any satellite network and grep the built dist for "logo": `grep -rl logo seo/satellite-network/<network>/site-*/07-build/dist --include=*.html`. Seen on all 5 sites.

## Expected behavior

The generated logo appears in each site's header (and wherever the brand mark shows), so sites carry a real logo rather than text plus the favicon.

## Urgency

Every satellite site ships without its logo, which makes sites look like plain templates and fails the operator's visual review. Workaround: none inside the pipeline without editing the renderer.

## Suspected cause

The renderer has no logo slot. `render-page.ts` contains no "logo" reference (0 matches), and `headerModule()` takes `ctx.assets.favicon` for the brand image. `site-dist.ts` reads `logo.svg` only to hash and check it exists. So the logo is generated and stamped but never emitted.

Whose view: agent, from the reporter's observation.

Files read: `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `.claude/skills/dev-render-satellite/scripts/site-dist.ts`, the five built `index.html` files. Installed copy, not the destination source. The newer `tamdomasource/release` 063376a0f `render-page.ts` also has 0 "logo" matches. Its `measure-header-offsets.ts` line 86 sets `assets.logo` in a fixture context, so a `logo` asset field exists in `PageContext` there without a reader in `render-page.ts`.

Not inspected: whether the release's new `network-homepage-design` phase binds the logo on home pages only (`homepage-design-render.ts` was not read in full).

Related reports: Tamdoma/tamdoma-framework#399 (open, generated logos repeat shapes and one font, different defect in the same asset); Tamdoma/tamdoma-framework#344 (closed, "primitive logos", look-alike sites). Searched Tamdoma/tamdoma-framework, queries "logo.svg rendered" and "logo header brand", all states, limit 6: no covering report; plus @me reports since 2026-10-24.


## Source: Tamdoma/tamdoma-framework#407

# Satellite phone menu variants drawer, overlay and sheet render the same full-screen panel with the toggle top right, and every site nav is section roots plus About

Source: Tamdoma/tamdoma-framework#407
URL: https://github.com/Tamdoma/tamdoma-framework/issues/407

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 sites. The operator rejected the network at `network-human-gate` partly because the header nav, footer nav and phone menu look the same on every site.

Phone menu assignments differ by name: site-1 and site-4 `menu-drawer`, site-2 and site-5 `menu-overlay`, site-3 `menu-sheet` (class on `<details class="site-menu menu-...">` in each `07-build/dist/index.html`). Open, all of them look the same: one full-screen panel with the same ☰/× toggle in the same spot.

Nav items from each home page's menu:

- site-1: Neuromodulators | Hyperpigmentation | Crow's Feet | About
- site-2: Skin Tightening | Treatment Safety | Laser Resurfacing | About
- site-3: Aging Skin | Collagen Injectables | Scars, Stretch Marks | Cellulite Basics | About
- site-4: Acne Scars | Microneedling | Filler Safety | Vein Treatments | About
- site-5: Age Spots | Chemical Peels | Dermabrasion Types | About

Every site follows one shape: 3-4 topic roots, then About, with Contact in the footer.

The local renderer in this repo (1.10.8) carries uncommitted operator styling, so the cause below is read from the release source rather than the local copy.

## Location

- `.claude/skills/dev-render-satellite/templates/styles.ts`, phone menu block (release 063376a0f lines 245-262)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `siteMenu()` (line ~201) and nav builders
- `.claude/skills/dev-render-satellite/templates/context.ts` `nav: NavEntry[]` ("section-root routes with chrome.json labels")

## Reproduction

Build a network where sites draw different `mobile_menu` values, open the menu on each at phone width and compare. Read the nav list on each site. Seen on all 5 sites.

## Expected behavior

The menu variants look and behave differently (position, size, toggle placement), and nav composition and labels vary across sites in a network.

## Urgency

The repeated menu and nav shape is a cross-site fingerprint and fails the operator's visual review. Workaround: none without editing the renderer.

## Suspected cause

In release 063376a0f `styles.ts`, every open menu gets one rule: `.site-menu[open] { position: fixed; inset: 0; ... align-items: flex-end; }`. The variants then differ only in the nav child: `menu-drawer > nav { width: 22rem; max-width: 85vw; }`, while `menu-overlay > nav` and `menu-sheet > nav` both get `align-self: stretch`, so overlay and sheet are identical and drawer is a narrower column in the same full-screen box. The toggle is the same `<summary>` in all three. For nav, `context.ts` builds `nav` from section-root routes plus About for every site, so the item pattern cannot vary.

Whose view: agent, from the reporter's observation.

Files read: release `styles.ts` lines 240-266, release `render-page.ts` lines 200-206, local `context.ts` line 53, the five built `index.html` menus. Local files are an installed copy with operator edits, not the destination source.

Not inspected: footer nav builder in full, and whether a commit after 063376a0f changed the menu rules.

Related reports: Tamdoma/tamdoma-framework#79 (closed, "one mobile-menu pattern" across sites; a fix that added variants merged, but the variants still render alike here); Tamdoma/tamdoma-framework#403 (open, nav-minimal renders like brand-left, same pattern of slot names that do not change the look, header and footer rather than menu); Tamdoma/tamdoma-framework#373 and #382 (closed, toggle overlap, different defect). Searched Tamdoma/tamdoma-framework, query "phone menu nav", all states, limit 6; plus @me reports since 2026-10-24.


## Source: Tamdoma/tamdoma-framework#408

# Satellite topic_hub pages are one short link list with the same outline on every site, and some print template part names ("Topic intro", "Linked subtopics") as headings

Source: Tamdoma/tamdoma-framework#408
URL: https://github.com/Tamdoma/tamdoma-framework/issues/408

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 sites, 17 `topic_hub` pages. The operator rejected the network at `network-human-gate` partly because the category pages look alike: one list of links to the posts in that category.

Every hub page is an intro, a bulleted list of 1-4 child links, an optional glossary and "Next steps". Pages run 140-252 words. Headings from `site-*/04-content/pages/<slug>.md`:

| Site | H2s (all hubs on the site) |
|---|---|
| site-1 | Topic intro / Linked subtopics / (Glossary) / Next steps |
| site-2 | Pages in this guide / Terms you will see or Who the guidance is written for / Next steps |
| site-3 | <topic title> / Pages in this topic or Treatment paths / Next steps |
| site-4 | Topic intro / Linked subtopic list / Next steps |
| site-5 | Guides in this handbook or section / (Glossary) / Next steps |

Sites 1 and 4 print the template's own part names ("Topic intro", "Linked subtopics", "Linked subtopic list") as reader-facing headings on all 7 of their hubs. All 17 hubs end with "Next steps".

The built hubs render the list as a plain bulleted list: no excerpt, image, date or card per child.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topic_hub.md` (output structure lines 21-24)
- `dev-render-satellite` `render-page.ts` body rendering for `topic_hub`
- Network: `seo/satellite-network/sbb-scarsdale-ny-2026-q4/site-*/04-content/pages/`

## Reproduction

Build any satellite network with `topic_hub` pages and compare the hub H2s and rendered lists across sites. Seen on all 17 hubs here.

## Expected behavior

Hub pages present their child posts in a way that varies across sites and gives the reader more than a bare link (for example summary, image or date), and headings never repeat template part names.

## Urgency

Category pages are a cross-site fingerprint and read as thin. They fail the operator's visual review. Workaround: none inside the pipeline.

## Suspected cause

`page-kind-topic_hub.md` fixes one outline for every hub: `the topic intro`, `the subtopic list` as "Markdown list of supplied subtopics ... one `[title](url)` Markdown link each", optional `the glossary`, `the next steps`. The renderer has no hub-specific module, so the Markdown list renders as-is. The writer rule "choose headings a reader would choose, never placeholder or field names" did not stop sites 1 and 4 from using part names, and no check caught it.

Whose view: agent, from the reporter's observation.

Files read: local `page-kind-topic_hub.md` (identical to `tamdomasource/release` 063376a0f), the 17 hub pages. The release `render-page.ts` and `templates/` have 0 matches for "hub" or "category". Installed copy, not the destination source.

Not inspected: whether the release's `network-variety-review` phase checks hub pages.

Related reports: Tamdoma/tamdoma-framework#294 (closed, hubs did not link children; the fix added this list, different defect); Tamdoma/tamdoma-framework#398 (open, home pages share one outline, same pattern on a different page kind); Tamdoma/tamdoma-framework#400 (open, audit does not flag repeated headings). Searched Tamdoma/tamdoma-framework, queries "topic hub list" and "topic_hub layout", all states, limit 6; plus @me reports since 2026-10-24.


## Source: Tamdoma/tamdoma-framework#409

# Satellite about and contact pages repeat one outline on every site, and contact pages offer no way to reach anyone (no form, email or other method)

Source: Tamdoma/tamdoma-framework#409
URL: https://github.com/Tamdoma/tamdoma-framework/issues/409

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 `info_or_blog` sites. The operator rejected the network at `network-human-gate` partly because the About pages read as copy-paste across sites and the five contact pages share headings and messages and have no contact form.

About page H2s (`site-*/04-content/pages/`):

- site-1: Why this site exists | What we cover | How we research | Values | Community | Next step
- site-2: Why this site exists | What we cover | How we research | What we value | Where we are looking from | What to do next
- site-3: Why this site exists | What we cover | How we research | What we value | A note on Bronxville | Where to go next
- site-4: Why this site exists | What we cover | How the research works | Values | Community | Next step
- site-5: Why this site exists | What we cover | How we research | What we value | Community | Next step

Contact page H2s:

- site-1: An invitation | Please note
- site-2: An invitation | About this page | Local references
- site-3: An invitation | Reach note | Local reference points
- site-4: An invitation | How to reach us | Local reference points
- site-5: Invitation | Reach note

None of the five built contact pages (`07-build/dist/<contact slug>/index.html`) contains a `<form>` or a `mailto:` link. Site-1's copy says "This page carries no way to send a message". A reader on a contact page has no way to contact anyone.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` lines 21-27
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` lines 19-22
- `dev-render-satellite` contact page rendering (no form module)

## Reproduction

Build any satellite network and compare the about and contact H2s across sites. Grep the built contact pages for `<form` or `mailto:`. Seen on all 5 sites.

## Expected behavior

About and contact pages vary in outline and wording across sites. A contact page gives readers a working way to send a message or reach the publisher. Not provided: which contact method the framework should support.

## Urgency

About and contact pages are cross-site fingerprints, and a contact page with no contact method looks fake to readers and reviewers. The operator cannot approve the network. Workaround: none inside the pipeline.

## Suspected cause

The about template fixes 7 parts in order, the first four bound to persona fields: `why the site exists` (from `site_reason`), `what it covers` (`topic_focus`), `how it researches` (`research_method`), `what it stands for`, `the community connection`, optional `the timeline`, `the call to action`. Writers turn the part names straight into headings, so every about page has the same skeleton. The contact template fixes `the invitation` and `the no-reply note`, which tells the writer to "state that the page carries no way to send a message and that nothing is sent or stored from it". That rule came from the #297 fix, which removed the non-working form instead of giving the page a working contact path. So every info site's contact page now says it cannot be used.

Whose view: agent, from the reporter's observation.

Files read: local `page-kind-about.md` and `page-kind-contact.md` (identical to `tamdomasource/release` 063376a0f), the 10 about and contact pages, the 5 built contact pages. Installed copy, not the destination source.

Not inspected: whether sites with real `entity_intake` facts get a different contact outline (step 2 of the contact template), since none here do.

Related reports: Tamdoma/tamdoma-framework#297 (closed, form sent nothing; the fix removed the form and added the no-reply note, which leads to this defect); Tamdoma/tamdoma-framework#398 (open, home pages share one outline, same pattern); Tamdoma/tamdoma-framework#408 (open, topic_hub pages share one outline, same pattern); Tamdoma/tamdoma-framework#397 (open, "This site exists" phrasing from `site_reason`, overlaps the about first heading); Tamdoma/tamdoma-framework#400 (open, audit misses repeated headings). Searched Tamdoma/tamdoma-framework, queries "about contact outline" and "contact form", all states, limit 6; plus @me reports since 2026-10-24.


## Source: Tamdoma/tamdoma-framework#410

# Satellite homepage designs use one font file for every weight of a family, because the design stylesheet writes @font-face rules without font-weight or font-style (suspected)

Source: Tamdoma/tamdoma-framework#410
URL: https://github.com/Tamdoma/tamdoma-framework/issues/410

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

The `designStylesheet()` output for designed satellite homepages has one `@font-face` rule per manifest font file:

```
@font-face { font-family: '<family>'; font-display: swap; src: url("/assets/fonts/<slug>/<file>") format("woff2"); }
```

None of the rules carry `font-weight` or `font-style`. Two independent `design-satellite-homepage` sessions (site-1 and site-4) reported this. The site-1 session picked single-weight fonts to avoid it.

On network sanara-lodi-2026-q4, 8 of 10 saved site designs use multi-weight families:
- site-3: Schibsted Grotesk + Hanken Grotesk (30 files)
- site-4: Barlow Condensed + Roboto Slab (27 files, the last listed is the 900 weight)
- site-5: Libre Baskerville + Public Sans
- site-6: Bodoni Moda + Jost
- site-7: IBM Plex Mono + IBM Plex Sans
- site-8: Fredoka + Nunito
- site-9: Archivo + Instrument Sans
- site-10: Karla + Vollkorn

Site-1 (Lustria + Average Sans) and site-2 (Questrial) are single-weight. This is not yet confirmed in a rendered build, because network-build has not run on these designs.

## Location

- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts:776-798` `designStylesheet()`, called from `site-dist.ts:1048`.
- Seen in the satellite-network-v2 blueprint, network-homepage-design phase, on framework release 063376a0f (renderer 1.11.2), Linux.

## Reproduction

1. Run network-homepage-design so a site design manifest lists a family with several weight files, for example fontsource `barlow-condensed-latin-400-normal.woff2` … `-900-normal.woff2`.
2. Render the site and read the generated `home.<hash>.css`. Every `@font-face` for that family lacks weight and style descriptors.

## Expected behavior

Each `@font-face` names the file's own weight and style, so headings and body text use the weights the design asks for.

## Urgency

Designed homepages are likely to show every weight of a family in one face. That can be the heaviest file, as on site-4 where the last file is 900. This changes the approved design and can affect rendered review. The workaround is to pick single-weight fonts per family in the design session.

## Suspected cause

When `@font-face` rules for one family omit `font-weight` and `font-style`, they all default to `normal`. The browser then keeps only the last-declared rule for that family and uses that file for every requested weight and style.

Two conditions allow this:
- `DesignFontPlan.files` (`homepage-design-render.ts:713-720`) carries only `{ src, name }`, so no weight or style reaches the stylesheet builder. The weight and style exist only inside the fontsource file name (`<slug>-latin-<weight>-<style>.woff2`).
- `designStylesheet()` emits a family-only rule per file.

Whose view: both. The design agents reported it, and the agent confirmed it from the code.

Files read: `homepage-design-render.ts` (`DesignFontPlan`, `designStylesheet`), `site-dist.ts:1048-1056` (the caller, which also preloads the body family's `files[0]`), and the site manifests under `site-*/05-design-system/homepage-design/manifest.json`.

Not inspected: rendered output in a browser, and whether the manifest checker (`verifyDesignFonts`) or a test pins the current single-descriptor form.

Related reports:
- Tamdoma/tamdoma-framework#372 and #396 are about font preload choice and CLS. That is a different mechanism in the same font path.
- Searched Tamdoma/tamdoma-framework, all states: the author's issues since 2026-10-24 (limit 30), and "font-face weight" (limit 10).


## Source: Tamdoma/tamdoma-framework#411

# Saved satellite homepage design passes design checks but halts network-build with TOKEN_REF_UNRESOLVED on an unknown brand palette key, and no design repair is offered

Source: Tamdoma/tamdoma-framework#411
URL: https://github.com/Tamdoma/tamdoma-framework/issues/411

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

A saved homepage design passes every design-time check, then network-build halts on it with:

```
TOKEN_REF_UNRESOLVED brand.onAccentLink for light.elevated.link
```

The design is site-4 of network sanara-lodi-2026-q4, at `site-4/05-design-system/homepage-design/manifest.json`. Its palette adds a brand key `onAccentLink` and uses `brand.onAccentLink` as the link colour on elevated surfaces.

The design session checked the design with `resolveHomepageDesign` and `verifyDesignFonts`, and the skill recorded it as passed. The halt does not write a `binding-repair.json` or any other repair request, so `design-prep.ts` never offers a `repairs/site-design-repair` handoff for the site. The site stays on its old dist.

## Location

- Design side: the `design-satellite-homepage` skill and `.claude/skills/_shared/libraries/homepage-design.ts:158`.
- Render side: `dev-render-satellite`, `scripts/tokens-css.ts:99`.
- Seen in the satellite-network-v2 blueprint, from network-homepage-design to network-build, on framework release 063376a0f (renderer 1.11.2), Linux.

## Reproduction

1. Have a design session write a manifest palette whose `brand` group has a key other than `accent`, `accentHover` or `onAccent`, and reference it from `surface_foreground`.
2. Run `design-prep.ts`. It emits no handoffs, and the phase closes.
3. Run network-build. It halts with `TOKEN_REF_UNRESOLVED`, and design-prep emits no repair for that site.

This happened once, on 1 of 10 sites.

## Expected behavior

A palette the renderer rejects is caught when the design is saved. Failing that, a render halt on a design palette feeds the design repair lane.

## Urgency

network-build cannot finish for the network. The workaround is to redesign the site by hand through the operator redesign request, or to re-enter network-homepage-design.

## Suspected cause

The design manifest parser checks only that `palette` is an object (`homepage-design.ts:158-159`). The renderer then reads `brand` through `hexMap(row.brand, …, ['accent', 'accentHover', 'onAccent'])` (`tokens-css.ts:99`), and `resolveHex` rejects any other key. So the design contract and the renderer contract differ on the set of allowed brand keys.

A contributing condition is that `design-prep.ts:376-409` builds design repairs only from `binding-repair.json` or reviewer requests, and a token halt writes neither.

Whose view: agent.

Files read: `homepage-design.ts`, `tokens-css.ts:85-110`, `design-prep.ts:376-425`, and the site-4 manifest.

Not inspected: whether `check-design-instructions.ts` or any test validates palette keys.

Related reports: Tamdoma/tamdoma-framework#388 (closed) also found palettes that passed design checks but failed a later stage. That was the audit's contrast pair table, which is a different check. Searched "TOKEN_REF_UNRESOLVED" and "homepage design palette" in Tamdoma/tamdoma-framework, all states, limit 10.


## Source: Tamdoma/tamdoma-framework#413

# network-homepage-design cannot close after a site design dispatch: unit-outcomes counts the homepage-design directory as a missing output

Source: Tamdoma/tamdoma-framework#413
URL: https://github.com/Tamdoma/tamdoma-framework/issues/413

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

After a successful `design-satellite-homepage` site dispatch, `advance-phase --from network-homepage-design --manifest <network>/00-network/homepage-design-manifest.yaml` refuses with `manifest coverage incomplete for phase network-homepage-design: missing unit outputs: site-4`. The worker log has `result: DONE`, unit `site-4` `result: done`, outputs `[seo/satellite-network/<net>/site-4/05-design-system/homepage-design]`, and the design folder exists with manifest.json, home.html, home.css and fonts. The unit-outcomes record for that attempt has `disposition: "unresolved"` and `artifact_revision: {}`. Every earlier display-copy and design record in the same `unit-outcomes.json` is also `unresolved`.

## Location

`.claude/skills/_shared/scripts/unit-outcomes.ts` (`fileBytes`, `artifactRevisionFor`, `domainCheck`), consumed by `.claude/workflow/scripts/advance-phase.ts` `checkManifestRule` / `coverageMissingUnits`. Phase `network-homepage-design` of blueprint `satellite-network-v2`, framework release 063376a0f, Linux.

## Reproduction

1. Run `design-prep.ts <network_id>` so it emits a site design handoff. Its manifest unit path is a directory: `site-N/05-design-system/homepage-design`.
2. Dispatch the handoff. The worker writes the design and logs `result: done` with the directory as its output.
3. Run `record-design-step.ts`, then `advance-phase.ts --from network-homepage-design --manifest <...>/homepage-design-manifest.yaml`.
4. advance-phase refuses with `missing unit outputs: site-N`.

Seen every time on network sanara-lodi-2026-q4 (one run, one site).

## Expected behavior

A site unit whose design folder was written and whose log reports `done` counts as complete, so the documented close `advance-phase --from network-homepage-design --manifest ...` (SKILL.md Phase lane step 6) succeeds.

## Urgency

The design phase cannot close by its documented path after any site design or redesign dispatch. Workaround: `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`, which SKILL.md documents only for the zero-handoff case.

## Suspected cause

Agent view. `fileBytes(path)` calls `readFileSync` on the resolved path inside a `try` that returns `null` on any error. For a directory, `readFileSync` throws EISDIR, so `fileBytes` returns `null` and `artifactRevisionFor` puts the path in `missing`. `domainCheck` then returns `ok: false`, and the unit stays `unresolved`. design-prep's manifest unit paths and the design worker's declared outputs are both the `homepage-design` directory, so no design or display-copy unit of this phase can ever reach `complete`. The recorded `artifact_revision: {}` is consistent with this, because the directory gives no hash.

Contributing: `.claude/workflow/scripts/record-homepage-chain.ts` `closeDesignPhase` already catches this exact `missing unit outputs` refusal and falls back to an in-process `advancePhase()` ("plan D7"). That suggests the replay hid the defect instead of failing on it.

Files read: unit-outcomes.ts (fileBytes, artifactRevisionFor, domainCheck, evaluateUnits, unfinishedUnits), advance-phase.ts (checkManifestRule, coverageMissingUnits), design-prep.ts (manifest units), record-homepage-chain.ts (closeDesignPhase), run-satellite-live-replay.ts (advanceOrdinary). All of these are the installed framework copies in the consumer repo.
Not inspected: whether other phases with directory unit paths hit the same issue. Not tested: a patched `fileBytes` against a directory.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, for "missing unit outputs", "unit-outcomes directory path", "artifact_revision directory", "network-homepage-design close", "EISDIR"). #159 and #290 are different phase-close blocks.


## Source: Tamdoma/tamdoma-framework#414

# Satellite network-build halts SATELLITE_TOKEN_SCHEMA_DRIFT "/semantic/colors must have required property 'light'" on a site whose homepage design is dark-only (theme_mode: dark)

Source: Tamdoma/tamdoma-framework#414
URL: https://github.com/Tamdoma/tamdoma-framework/issues/414

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `apollo-house-nyc-2026-q4` (10 sites), framework release `063376a0f4b71a27e5ec33648416397ef512886e`, renderer `dev-render-satellite` 1.11.2.

The network-build run rendered site-1, site-2 and site-3 and passed their audits, then stopped on site-4:

```
NETWORK_BUILD_FAILED site=site-4
SATELLITE_TOKEN_SCHEMA_DRIFT: site-4/05-design-system/tokens.yaml: /semantic/colors must have required property 'light'
```

The CLI exited 1. site-4's saved homepage design (`site-4/05-design-system/homepage-design/manifest.json`) sets `theme_mode: dark`. It is the only dark-only design in the network. The other nine are `light` or `both`, and they render. The `tokens.yaml` written for site-4 has only `semantic.colors.dark`. Before the homepage design was saved, site-4 built on 1.10.3 from persona-generated tokens, which have both schemes.

## Location

- Command: `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network apollo-house-nyc-2026-q4 --upgrade seo/satellite-network/apollo-house-nyc-2026-q4/renderer-upgrade-1.11.2.json`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json:42`
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs:41`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts:809-816`

## Reproduction

1. Save a satellite homepage design whose palette sets `meta.theme_mode: dark` and only `semantic.colors.dark`.
2. Run network-build. It fails on that site every time.

## Expected behavior

A site with a dark-only homepage design builds. The renderer and the design step both accept dark-only designs.

## Urgency

Blocks network-build for the whole network. Sites after the dark-only one are not rendered, and the phase cannot advance. The other workaround is to redesign the site's palette as `both` or `light`, which throws away an accepted design. Workaround used locally: the schema requires only the scheme(s) that `meta.theme_mode` names, using `allOf` if/then (`dark` requires dark, `both` requires light and dark, anything else requires light). The loader reads `surface` from the dark scheme when `theme_mode` is `dark`. With that patch all 10 sites' tokens load. A dark-only file with `theme_mode` changed to `light` is still rejected. The token generator self-test and `orchestrator-wrapper.test.ts` / `verification-gates.test.ts` pass (44/44).

## Suspected cause

Suspected: the renderer and the shared token check disagree about which color schemes a tokens file must contain.
- For designed sites, `site-dist.ts:809-812` writes `tokens.yaml` by dumping `designManifest.palette` unchanged. A dark-only design therefore produces a dark-only tokens file.
- The renderer's own parser accepts that file. `tokens-css.ts:70-75` requires only the schemes named by `theme_mode`.
- The shared schema `satellite-tokens.schema.json:42` requires `semantic.colors.light` no matter what `theme_mode` says. `loadSatelliteTokens` validates against it, and its `projectTokens` (`satellite-tokens.mjs:41`) reads only `colors.light.surface.base`.
- That loader is called by `design-bootstrap-image-slots/scripts/load-model.mjs:25` (the surface color fills the OG card, `generate-og-card-template.mjs:11`) and by `design-create-design-system/scripts/verify-satellite-tokens.mjs`.

Contributing: `generate-satellite-tokens.ts:266-269` avoids the conflict by always writing both schemes, and its comment cites the schema's unconditional light requirement. The homepage-design token path has no such step, so the problem only shows up once a saved design is dark-only.

Whose view: both. The reporter saw the halt. The agent traced the write and validation path.

Files read:
- `satellite-tokens.schema.json`
- `satellite-tokens.mjs`
- `site-dist.ts:782-817`
- `tokens-css.ts:60-95`
- `generate-satellite-tokens.ts:255-280,410-430`
- site-4 `tokens.yaml` and the `theme_mode` lines of all 10 homepage-design manifests

These are the consumer repo's installed framework copy at the release above, not the destination source.

Not inspected:
- whether `homepage-design-render.ts` or the design step is meant to always emit a light scheme, which would put the fix on the writer side
- the exact image-step call that raised the halt; the `load-model.mjs` call is inferred, and its stack was not captured

Related reports: none found that covers this. #411 (open) is a different network-build halt on a saved design (`TOKEN_REF_UNRESOLVED`, an unknown brand palette key). #367 (closed) is dark-mode contrast on 1.10.2. Searches on `Tamdoma/tamdoma-framework`, state all: author @me since 2026-10-24 (limit 20), "satellite-tokens dark" (limit 10), "SATELLITE_TOKEN_SCHEMA_DRIFT" (limit 10, `[]`), "theme_mode dark" (limit 10, `[]`).


## Source: Tamdoma/tamdoma-framework#415

# Elevated-rhythm hero cards fail contrast in light mode: card background switches to the elevated surface but text keeps card colors

Source: Tamdoma/tamdoma-framework#415
URL: https://github.com/Tamdoma/tamdoma-framework/issues/415

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

network-build on renderer 1.11.2 halts with `CONTRAST_BELOW_AA` on two of ten sites, in light mode. On site-7 (profile prof-warm) the inner-page hero h1 measures #222354 on #222354 (1:1, needs 3:1) and the lede #4b4d63 on #222354 (1.77:1). On site-8 (profile prof-softline) the h1 measures #154a36 on #154a36 (1:1) and the lede 1.41:1. Routes include `hormone-therapy-clinics-ranked/sanara-medicine`, `get-help/thank-you`, `about-us` and `patient-resources`. The network comparison then halts because site-7 has no per-site-comparison-payload.json.

## Location

`.claude/skills/dev-render-satellite/templates/styles.ts`, lines 102 and 164, used by the per-site audit contrast check. Blueprint `satellite-network-v2`, phase `network-build`, framework release 063376a0f, renderer 1.11.2, Linux.

## Reproduction

1. Use a site whose profile has `surfaceRhythm: "elevated"` and whose design system makes the light elevated surface dark (site-7: `--bg-light-elevated: #222354`, site-8: `#154a36`) while the light card heading color is that same dark color (`--fg-light-card-heading: #222354` and `#154a36`).
2. Render it and run the per-site audit.
3. Any page with a `.hero-band-card.bg-surface-card` fails contrast.

Seen every time on network sanara-lodi-2026-q4, 2 of 10 sites.

## Expected behavior

When a card takes the elevated background, its text takes the elevated foreground colors (`--fg-light-elevated-*`, white on these sites), so the hero card passes contrast.

## Urgency

Blocks network-build for any network with an elevated-rhythm profile and a dark elevated surface. Workaround: Not provided. Editing designs or tokens is outside the build phase.

## Suspected cause

Agent view. Line 102 sets `--profile-card-bg: var(--bg-<scheme>-elevated)` when `profile.surfaceRhythm` is `elevated`. Line 164 applies `background: var(--profile-card-bg, ...)` to `.body-card.bg-surface-card, .hero-side.bg-surface-card, .hero-band-card.bg-surface-card`. Those elements keep the `.bg-surface-card` foreground variables (`--fg-<scheme>-card-*`), so the background changes to the elevated surface but the text stays on card colors. The built site-7 CSS confirms `--profile-card-bg: var(--bg-light-elevated)` and `.bg-surface-card` with `--fg-heading: var(--fg-light-card-heading)`. This is the same pattern as #367 (background and foreground switching apart), but in light mode via the profile surface rhythm, which the #367 fix did not cover.
Files read: styles.ts (lines 95-110, 155-175), built `site-7/07-build/dist/assets/site.84b68e90b193bd53.css`, site-7 and site-8 built CSS tokens, site-7 audit.log.json. These are the installed framework copies in the consumer repo.
Not inspected: whether `.body-card` and `.hero-side` also fail on other networks. Not tested: a patched rule.
Related reports: #367 (closed, dark-mode card colors, a different trigger). Searched Tamdoma/tamdoma-framework, all states, "elevated card contrast", limit 10.


## Agent findings

A's consolidation shown to the operator before chart open (2026-10-26), not attributed to reporters.

Two design systems exist today. Pool profiles: about 16 renderer-held looks plus fixed header, footer, menu and hero slot modules (`.claude/skills/dev-render-satellite/scripts/profiles*`, `templates/styles.ts`, `scripts/render-page.ts`), used by every inner page and by chrome on every page. Model-designed homepage: `design-satellite-homepage` writes per-site HTML, CSS, fonts and palette for the homepage only (`homepage-design-render.ts`); the palette becomes the site-wide `tokens.yaml` (`site-dist.ts` ~809-812), while inner pages keep the profile's fonts and modules (`site-dist.ts` ~862-981). No earlier chart decided to remove pool profiles: `issues/chart/satellite-visual-design` created them (2026-10-21) and `issues/chart/satellite-homepage-design` (2026-10-23) left head, schema and chrome to the renderer.

Patterns to avoid (A's list from the seeds; operator message 3 asked to attend to them):

- P1 variety in name only: variants differ by name, not on screen (#403, #407, #79, #321); checks count names, reviewers see pixels, repair loops.
- P2 two rulebooks that disagree: design check vs build (#411, #414), preview vs disk (#402).
- P3 fixing by removing the feature: #297 removed the contact form, leaving no contact method (#409).
- P4 fixing the case but keeping the bad rule: #372 kept "preload one font" (#396).
- P5 hiding failures: `record-homepage-chain.ts` `closeDesignPhase` falls back past the refusal, `fileBytes` returns null on any error (#413).
- P6 fixed outlines with no per-site input (#397, #398, #408, #409).
- P7 first-free pick with no network-wide spread (#405, #399).
- P8 generated but never used (#406).
- P9 a repair round rechecks only part of what it affects (#404).
