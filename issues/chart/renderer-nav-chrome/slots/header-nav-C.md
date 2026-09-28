# header-nav: C

Read 2026-09-28, framework main. Paths under `.claude/skills/` unless stated. The v2 renderer ships no JavaScript and no media query today (`dev-render-satellite/scripts/render-page.ts:190` is the only script tag, `templates/styles.ts:46` the only `@media`).

## 1. Header behaviour

O1. Static only, as today. Good: nothing to build. Bad: #84 is the operator saying most headers should stick, so this is a no.

O2. One behaviour axis with three values: `pinned` (whole header `position: sticky`), `pinned-bar` (brand and menu button stick, the nav row scrolls away), `static`. CSS only, no scroll listener. Good: three visibly different behaviours, no JS, `scroll-margin-top` on headings is one CSS line per site set from the pinned height. Bad: no compact-on-scroll.

O3. O2 plus `compact` (header shrinks after scroll). Needs a scroll listener or `animation-timeline: scroll()`, which has partial browser support. Bad: JS in a renderer whose review checks `js_off_visibility` and `reduced_motion_visibility` (`rendered-satellite-review.md:60-70`), and one more thing to review in a scrolled state.

Recommend O2. Add `header_behaviour: ["pinned", "pinned-bar", "static"]` to `dev-render-satellite/modules.json` and the frozen copy the new version gets (`freeze-renderer.ts:90-92`). Weight the pick so `static` lands on about one site in five: list the value once and the other two twice each in the module table, since `seededAssignment` picks `sha256(site_id|seed|slot|version) mod count` (`variant-assignment.ts:134-147`). Peers keep their persisted assignment file (`:157-175`, `source: seed|fixture|review`), so an affected site never changes a peer. A network of ten then gets roughly two static sites, and a rerun gives the same pick.

## 2. Mobile menu

Below 720px the nav collapses behind a button. Three patterns as a `mobile_menu` slot: `drawer` (panel slides from the side, page dims), `sheet` (panel drops from under the bar with the page pushed), `overlay` (full-screen list). All CSS only, driven by a `<details>` element or a hidden checkbox, so the menu works with JS off, which the review already checks. Rules from the W3C ARIA APG disclosure navigation example (w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation, accessed 2026-09-28): the trigger is a button with `aria-expanded` and `aria-controls`, Enter and Space toggle it, Escape closes and returns focus to the button, Tab moves through the links, and site navigation does not use the `menu` or `menubar` roles. `<details><summary>` gives the button semantics and Enter and Space for free. Escape needs the one script the renderer would carry, or the pattern goes without Escape and the review notes it. I would carry that one script, under 20 lines, inline, with reduced motion respected. Under a pinned header the open panel must be `position: fixed` with `max-height: 100dvh` and its own scroll, or a long nav is cut off.

## 3. Nav contents and labels

`site-dist.ts:396-401` filters `depth === 0`, and `generate-sitemap.ts:480` gives every route except `/` depth 1 or more, so the nav is empty on every site. Fix: nav holds the pages whose parent rule is `/` in `data/parent-child-rules.json` (topic hubs, top-N lists, services, clusters, about, contact), in sitemap order, with a cap of six. `contact` and `about` go last. Labels come from a new `nav_label` field on the sitemap page, at most 22 characters, written by research beside the page record's title (topical-page-planning `page-records` criterion 1 already gives research the title) and by the sitemap for about and contact. The renderer never truncates, and `styles.ts:69` drops `flex-wrap: wrap` for `white-space: nowrap` so a wrap becomes an overflow the review catches as `overflow_x_px`.

## 4. Chrome copy and the check

Chrome strings the renderer writes today: `Skip to content` (`render-page.ts:220`), `aria-label="Site"` (`:111`), `Home` breadcrumb (`:145`), the 404 title, description and body (`:243-247`), `Page not found`. Section headings in main are the writer's and are covered by the editorial-identity repeat check (`verify-network.ts`, publisher-identity-contact). Renderer chrome is not. Give each site a `chrome_copy` record in the plan: skip link text, nav label, menu button label, 404 title and body, footer tagline. The writer drafts it from the identity in the home brief, and the renderer reads it from `04-content`. The check is one function in `audit-core.ts` beside `pairwiseResults` (`:1468-1476`): for every pair of sites, normalized chrome strings (header, nav, footer, 404, button labels) equal across the pair fail, and an identical (header_behaviour, mobile_menu, header_nav, footer) tuple across a pair is reported, since sixteen combinations cannot all differ on a big network. `dom_structural_similarity` (`:1495-1499`) already covers structure and stays.

## 5. Review

`_shared/libraries/satellite-site-capture.ts:196-205` captures each page at 360 and 1440 once, top of page, menu closed. Add two captures per home page: 360 with the menu open, and 1440 scrolled to 1200px. The review's P1 (`rendered-satellite-review.md:60-70`) judges them like any capture, plus three named checks: the open menu covers no heading and its last link is reachable, the pinned header does not cover the first heading after an anchor jump, and the header at 1440 is one row on the page with the longest nav labels. P2 (`:76`) compares the open-menu capture across peers in the `chrome` region, so an identical menu pattern is a named fail.

## 6. 404 and v2-photos

`render-page.ts:240-251` renders the 404 through `renderPage`, which writes a self canonical (`:209`) and no robots meta. Fix: `renderPage` takes a `noindex` flag, and the 404 sets `<meta name="robots" content="noindex">` and no canonical. The contact-page leaf adds `noindex` on sitemap entries for its thank-you page, so one flag serves both and that leaf should own it or take it from here. Hand to v2-photos: the header module has no image slot except the SVG logo (`:116-117`), so a hand-made photo has no place in chrome, and the hero variants (`:128-138`) are where a purpose-based image slot would go.
