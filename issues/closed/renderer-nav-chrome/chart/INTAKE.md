# Intake: renderer-nav-chrome

## Scope
v2 renderer chrome gives usable navigation on every site, varies header behaviour on purpose, and handles 404 correctly. Owns #79, #84.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#79
- GitHub: Tamdoma/tamdoma-framework#84
- Operator: 2026-09-28 "go, create the handoff structure", "for everything needed"

## Source: Tamdoma/tamdoma-framework#79
# Satellite site chrome converges across the network (identical boilerplate strings, one mobile-menu pattern, repeated section headings) and no gate compares it across sites

Source: Tamdoma/tamdoma-framework#79
URL: https://github.com/Tamdoma/tamdoma-framework/issues/79

Unverified intake.

## Observation
The ten satellite sites were each built separately through per-site-build, with their own tokens, fonts and components. Even so, the chrome around the content converged across the network. A scan of short visible text nodes in every built page (`07-build/dist/**/*.html`) found these strings on several sites.

**Shared strings, with the sites they appear on:**

- "aesthetic treatments in los angeles": sites 4, 5, 6, 7, 8, 9, 10
- "aesthetic medicine in los angeles": 1, 2, 4, 5, 9, 10
- "who writes this": 1, 2, 5, 9, 10
- "related topics", "where to go next", "introduction": 1, 2, 3, 4, 5
- "los angeles aesthetic clinic": 1, 2, 3, 9, 10
- "about the editors": 2, 3, 4, 5, 6
- "independent editorial": 1, 2, 3, 4
- "the guides in this hub", "related reading": 2, 3, 4, 5
- "this page has gone to press elsewhere": 1, 2, 3
- "return to the front page": 1-8
- "read how the editors work", "does first place mean the best results?", "what should a first consultation cover?", "read the full reviews": 6, 7, 8
- "before booking": 6, 9, 10

**Repeated home-page headings:**

- "Reader questions set the calendar/schedule" on sites 1, 3, 5
- "Recent articles/notes/guides" on 1, 3, 4, 5
- "Featured guides" on 3, 5
- "Start with a …" on 1, 2, 6, 8, 10
- "How the order is set" on 6, 8

**Mobile menu:** all ten sites open their menu the same way. A flat list is pushed down under the header at the top of the page, with no drawer, overlay or sheet variation. This was checked by opening each menu at 390x844.

**Desktop nav:** nav labels are the full hub titles (for example "Laser Skin Tightening: Start Here"). On site-5 and site-7 this wraps the header onto two rows at desktop widths. The site-6 mockup audit also flagged the same wrap at 1024px.

Operator report during localhost review, 2026-09-25:

- "All the responsive menus, when opened, resemble each other… They cannot just open up at the very top of the page."
- "1 says start with a topic, 2 says start with a hub - sounds too similar, probably occurred across more sites"
- "both 1 and 2 share the same header line: Los Angeles Independent editorial"
- "recent notes/recent articles/start with - all share the same layout and formatting"
- "5 -> header looks broken with nav items breaking into 2 rows"
- "7 -> header is a mess with all these items laying out in two rows"

**Related, but not the same:**

- #63: layout-plan.json is never consumed, and `dom_structural_similarity` can't see homogeneity.
- #41: byte-identical 404 page.
- #72: bare footer client links.

This report is about copy strings, the menu interaction pattern and nav-label fit. None of these are covered by a DOM-structure metric, and no cross-site gate compares them.

## Location
satellite-network blueprint, release 44612466. The phases that write the chrome copy and header/nav components: `design-create-components`, `design-create-compositions`, `dev-build-astro` (per-site-build). Also `test-audit-satellite-network`, which passed the network. Observed on network `my-aesthetic-doctor-2026-q3`, all 10 sites.

## Reproduction
Build a 10-site network, then collect visible short text nodes per site and intersect them across sites, and open each site's mobile menu at phone width. The duplicates and the identical menu pattern shown above appear. This network-wide result was seen on this network.

## Expected behavior
Chrome copy (section headings, eyebrows, nav, footer, 404 lines), the mobile menu pattern and the home section layouts differ per site. A network-level check flags repeated chrome strings and identical interaction patterns before deploy. Nav labels fit the desktop header on one row at the audited breakpoints.

## Urgency
A reader-visible and crawler-visible footprint that links the sites to each other, plus a broken-looking header on two sites. Workaround: a manual per-site rewrite of the chrome copy, the menus and the section layouts before launch.

## Source: Tamdoma/tamdoma-framework#84
# Satellite design chain never decides header behaviour, so 7 of 10 sites shipped non-sticky headers by default

Source: Tamdoma/tamdoma-framework#84
URL: https://github.com/Tamdoma/tamdoma-framework/issues/84

Unverified intake.

## Observation
After per-site-build on a 10-site network, only 3 sites had a header that stays on screen when scrolling:
- site-5 and site-9, through a `sticky top-0` class on `<header>`
- site-8, through `.masthead { position: sticky }` in its carried `variant.css`

The other 7 shipped static headers that scroll away.

No step in the satellite design chain states header behaviour as a decision:
- `design-create-mockup` / `design-variant-batch` don't specify it.
- `design-create-components` doesn't specify it.
- `test-audit-design-impeccable` doesn't check it.

The only mention found is an adaptation tip in `_shared/libraries/impeccable-design-contract/reference/adapt.md:68` ("Sticky headers for context"). Whether a site's header sticks therefore depends on what each mockup variant happened to do.

Operator report during localhost review, 2026-09-25/26: "some headers should be sticky … I think that's the standard practice nowadays", and "Headers should be sticky, at least most of them should be … I'm curious to see why that is not so."

Operator workaround applied by hand: sticky headers on 8 of 10 sites, some pinning only the main bar or compacting when scrolled. Two sites were left static on purpose, so the network doesn't look uniform. Each change needed menu, dropdown and anchor-offset (`scroll-margin-top`) fixes alongside it.

## Location
satellite-network blueprint, release 44612466. Design chain: `design-create-mockup` → `design-variant-batch` → `design-create-components` → `dev-build-astro`, with `test-audit-design-impeccable` auditing between steps. Observed on network `my-aesthetic-doctor-2026-q3`.

## Reproduction
Build a satellite network through the per-site design chain, then scroll each built site past its first screen. The header scrolls away on most sites. This happened on 7 of 10 sites on this network.

## Expected behavior
Header behaviour is an explicit per-site design decision: sticky, compact-on-scroll, pinned nav row only, or static by intent. It varies across the network, defaults to sticky or pinned on most sites, and the chain gives anchor offsets and menu behaviour under a pinned header as a stated requirement.

## Urgency
Low to moderate. It's a usability and convention gap readers notice on long articles. Workaround: hand edits to each site's header, CSS and menu script after the build.

## Agent findings
Full drain maps: [merged](../legacy-route-retirement/slots/drain-map-merged.md), with A, B, C maps and rebuttals beside it. Framework read at 2708b59f1 on 2026-09-28. All reports came from legacy Astro runs.
- #79: satellite-build added header variants and satellite-review judges cross-site chrome. Residue: shared nav and 404 copy (render-page.ts:107,114,143,221,243-248), nav wraps (styles.ts:69), no mobile menu, no open-menu or scrolled-state review (rendered-satellite-review.md:60,76). (A,B,C)
- Functional nav defect: site-dist.ts:397 builds nav from depth-0 pages only, and generate-sitemap.ts:480 gives every non-home route positive depth, so v2 nav omits sections. (B)
- #84: static header only, no behaviour axis in modules.json (styles.ts:67). (A,B,C)
- 404 residue from #70: render-page.ts:240-251 gives the 404 a self canonical and no noindex. (A,B)
- #73 residue on v2: no raster photo ships, but site-dist.ts:355 still runs bootstrap and build-image-model.mjs:58,69 emits subjectless prompts. (B)
- Renderer fixes need a new frozen renderer version and explicit upgrade for pinned sites (satellite-update-loop Q40-44). (B)
