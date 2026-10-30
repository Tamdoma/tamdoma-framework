# Intake: satellite-nav-contract

## Scope

A site-design package can ship its desktop navigation in more than the one collapsed disclosure form, and rendered review measures and judges whichever navigation a site ships without false failures or empty passes.

Split by A under autopilot at the shared opening map (merged notes: issues/chart/design-prep-reruns/slots/map-merged.md). Six charts, one per destination: design-prep-reruns (#496, #499), satellite-answer-attribution (#501), satellite-nav-contract (#497, #498, #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504). Reason: each outcome has its own authority and can pass alone (B rebuttal B6, C rebuttal R4); #500 sits with the measures because what the measures must locate depends on the nav contract (B,C; C rebuttal R5). Rejected: A's first grouping of #501/#502/#504 into one chart by shared feedback loop (a shared detection gap is not a shared destination), and #500 with #503 by renderer-version owner (version numbering is sequencing, settled at merge). Rejected: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6, B rebuttal B1). Standing dissent: B would split client-first ranking out of archetype-templates into its own chart; A keeps it as a fork there.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#497
- GitHub: Tamdoma/tamdoma-framework#498
- GitHub: Tamdoma/tamdoma-framework#500
- Operator: door pane wA:pMT, 2026-10-29T15:24Z, /chart-issues arguments

## Source: Tamdoma/tamdoma-framework#497

# Rendered-review capture fails on site-design packages whose chrome has no details.site-menu (custom {{{nav_links}}} menus): prep crashes on the menu click, phone-header and pinned-header measures read nothing

Source: Tamdoma/tamdoma-framework#497
URL: https://github.com/Tamdoma/tamdoma-framework/issues/497

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On 2026-10-28, network `sanara-lodi-2026-q4`, all 10 sites built at renderer `1.12.1-local` from site-design packages whose `chrome.html` builds its own menu on `{{{nav_links}}}` instead of `{{{nav}}}`. The rendered dist therefore has no `details.site-menu`, `.site-header` or `.site-topbar`. Each site's menu is a differently classed `<details>` holding a `<nav>` (`contents-fold`, `nb-toc`, `dm-drawer`, `logfold`, `guide-fold`, `browse`, `vsfold`, `asknote`, `fq-ask`, `al-sunfold`), and each page has one `<header>` whose first link is the brand.

1. `prepare-rendered-review.ts` crashed on site-1 with `ActionFailedError action_failed: click details.site-menu > summary: Element not found` (`captureMenuOpen`).
2. After a local menu-selector change, `rendered-review-verify` halted `PAGE_CONTENT_REPAIR_REQUIRED: site=site-1 url_path=/` on phone header 360/390: `EXPR_PHONE_HEADER` returned `brand_text: ''`, `toggle_visible: false`, while `home-360-header.png` and `home-390-header.png` show both visible.
3. `EXPR_HEADER_FIT` (`'.site-header nav ul, .site-topbar nav ul'`) matched nothing and returned `rows: 0`, which reads as a pass. A real 1024px nav defect (labels wrapping mid-word on site-2) surfaced only from the screenshot.
4. `JS_PINNED_COVER` (`header[data-behaviour="pinned"], .site-topbar`) found no pinned surface on sticky package headers. `pinned_visible` came out false in the scrolled state and the anchor `covered_by_pinned` check could not fire. After a local fallback it correctly flagged headings hidden under the sticky header on site-3 and site-6.
5. A measure change did not force recapture: `prepare-rendered-review.ts` resumed the old request because its fingerprint (`CAPTURE_CONTRACT_VERSION = "6"`, build record, dist, sitemap, capture manifest, package hash) does not cover `page-measure.mjs`. Moving `08-review/request.json` aside was needed.

## Location

`.claude/skills/_shared/libraries/page-measure.mjs` (`captureMenuOpen`, `EXPR_MENU_STATE`, `EXPR_PHONE_HEADER`, `EXPR_HEADER_FIT`, `JS_PINNED_COVER`), reached through `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` in `review-prep` / `network-rendered-review` / `network-review-verify` of `satellite-network-v2`.

## Reproduction

1. Build sites from site-design packages whose `chrome.html` uses `{{{nav_links}}}` with a custom `<details>` menu and an unclassed or custom-classed `<header>`, some with `position: sticky`.
2. Run review-prep. It crashes on the menu click.
3. With the menu selector patched, run rendered review and review-verify. Phone-header fails falsely, header-fit passes vacuously, pinned checks never engage.

Seen on 10 of 10 sites.

## Expected behavior

Capture and measures locate the menu, header and pinned surface of any package chrome, so measured fields match the render, and a change to the measure library invalidates prior captures.

## Urgency

Blocks the human gate for the network. False header failures route to design repair and spend the one repair per cycle. Vacuous passes hide real defects. Local workaround applied in the consumer (`details.site-menu` to `details:has(nav)`, phone-header and pinned lookups fall back to `header` with pinned meaning computed `position` sticky or fixed, header-fit adds `header nav ul`); `page-measure*.test.ts` pass 34/34. The workaround is being overwritten by the framework update, so the consumer will recheck against the release.

## Suspected cause

Supported hypothesis: the measures key on renderer-default chrome classes. Upstream `page-measure.mjs` at `dbeb9a1de` resolves chrome through `JS_CHROME_ROOT` = `.site-topbar ?? .site-header ?? details.site-menu?.closest('header')`, and menu checks still query `details.site-menu`. That covers package headers that keep the renderer's `{{{nav}}}` menu (the #435 case) but not packages that replace it with `{{{nav_links}}}`, which the renderer permits. Contributing: the capture fingerprint omits the measure library.
View: both reporter and agent.
Files read: consumer `.claude/skills/_shared/libraries/page-measure.mjs`, upstream `tamdomasource/HEAD:.claude/skills/_shared/libraries/page-measure.mjs` (`dbeb9a1de`), `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:218`, rendered `site-{1..10}/07-build/dist/index.html`.
Not inspected: whether the current release renderer rewrites package menus to carry `site-menu`; that would disprove the hypothesis for current releases.
Related reports: Tamdoma/tamdoma-framework#435 (closed, same symptom class for `{{{nav}}}` package chrome, fix assumes `details.site-menu`); Tamdoma/tamdoma-framework#437 (closed, PAGE_CONTENT_REPAIR_REQUIRED routing for package-template defects). Searched Tamdoma/tamdoma-framework, all states: author @me last 2 days (limit 30), "page-measure site-menu" (limit 10), "package chrome measure" (limit 10), "pinned header anchor cover" (limit 5).

## Source: Tamdoma/tamdoma-framework#498

# Rendered review fails every deliberate vertical side-rail desktop menu: the rubric fails header_fit rows over 1, and a rail measures one row per stacked link

Source: Tamdoma/tamdoma-framework#498
URL: https://github.com/Tamdoma/tamdoma-framework/issues/498

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, release 7427df845 (the rubric line is unchanged in 80a5b4187), rendered review round 4. Sites 1 and 5 were designed on purpose with the main menu in a fixed left side rail (operator requirement that some sites put the menu on the left). The reviewer failed both at 1024 and 1440 in the `header` state with `header_fit.rows 4 (over 1)` / `rows 5`, because the rail's links stack vertically and page-measure counts each as a row. The screenshots show every link visible and readable with no overflow. The reviewer noted the rail is the intended design but the rubric left no room. These failures become `design` findings and route to the design repair lane, which would push the rail back to a top bar.

## Location

`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` line 74 (`header` state: "at 1024/1440 `rows` over 1 ... fails"); measurement in `.claude/skills/_shared/libraries/page-measure.mjs` measureHeaderFit / EXPR_HEADER_FIT. `verify-rendered-review.ts` measuredStateFailures only checks the phone-shape fields, so the desktop rows rule lives only in the rubric.

## Reproduction

Design a site package whose desktop chrome is a vertical side rail of 3+ links; run review-prep and the rendered review. Every time.

## Expected behavior

`rows` over 1 catches a top menu wrapping onto a second line. A deliberate vertical rail with every link visible and no overflow is not a wrapped header and passes on the screenshot.

## Urgency

Any network that uses side-rail menus for variety gets those sites failed and pushed toward the same top-bar chrome, which works against network variety. Local fix applied (below).

## Suspected cause

Agent view. The rubric equates desktop "rows" with wrapping, and the measurement cannot tell a rail from a wrapped bar. Local fix: rubric line 74 adds "A desktop menu designed as a vertical side rail (links stacked in one column beside the content, every link visible and readable, `overflow_px` 0) counts its stacked links as rows by design: judge it on the screenshot, and `rows` over 1 alone does not fail it." A measured orientation field in page-measure would be the stronger fix.

Files read: rendered-satellite-review.md line 74, verify-rendered-review.ts measuredStateFailures and its header branch, page-measure.mjs measureHeaderFit.
Not inspected: EXPR_HEADER_FIT row-counting logic.
Related reports: none found (Tamdoma/tamdoma-framework, "side rail header rows rendered review", all states, limit 10).

## Source: Tamdoma/tamdoma-framework#500

# Satellite renderer emits only a collapsed <details> disclosure for {{{nav}}}, so every site-design package shows the same boxed "Menu" toggle at desktop widths too, a network-wide fingerprint

Source: Tamdoma/tamdoma-framework#500
URL: https://github.com/Tamdoma/tamdoma-framework/issues/500

Origin repo: Tamdoma/tamdoma-framework consumer (Albert Yang Facial Plastic Surgery project)

Unverified intake.

## Observation

Network ayang-pbn-2026-q4, 10 sites, renderer 1.12.0, each site with its own site-design package. In a final localhost review the operator reported that the desktop menus on all ten sites look the same: one bordered box with a hamburger and the word "Menu" that opens a small drop-down.

`{{{nav}}}` always renders the same markup at every width:

```html
<details class="site-menu"><summary><span class="menu-icon"></span><span class="menu-label">Menu</span></summary><ul>…</ul></details>
```

The package contract offers no inline nav list for desktop, so a site-design package can only restyle a collapsed disclosure. None of the ten generated packages showed the links inline at desktop width. Renderer 1.13.0 emits the same markup.

## Location

`.claude/skills/dev-render-satellite/renderers/1.12.0/render.js` (package nav HTML, ~line 22188) and `1.13.0/render.js` (~line 22365). `{{{nav}}}` binding in the site-design `chrome.html` contract. `design-satellite-homepage` package authoring.

## Reproduction

Build any network on renderer 1.12.0 or 1.13.0 with site-design packages and open two sites at 1440px. Every site shows the collapsed toggle. Frequency: every site.

## Expected behavior

Desktop navigation can differ per site, for example an inline link list the package styles, so the nav is not a shared cross-site pattern.

## Urgency

The operator held approval of the network over it. Workaround applied: each package's site.css hides the summary at a desktop breakpoint and forces `.site-menu::details-content { content-visibility: visible; }` to lay the links out inline. This depends on `::details-content` support (current Chromium, Safari 18.4+, recent Firefox); older browsers keep the box.

## Suspected cause

Supported hypothesis (agent view): the renderer's package nav emitter has one disclosure form with no inline variant, and the design lane is not asked for a desktop nav treatment, so every package inherits the same desktop behaviour.
Files read: renderer 1.12.0 and 1.13.0 `render.js` nav emitter and base CSS lines, site-design `chrome.html` and `site.css` for sites 1–10.
Not inspected: design-satellite-homepage instructions for any desktop nav guidance.
Related reports: Tamdoma/tamdoma-framework#471 (same markup, about the hard-coded phone toggle label and ☰ glyph, not desktop layout), #407 and #79 (earlier menu convergence, closed). Searched all states for "site-menu details menu", "menu_label renderer", "menu-icon glyph", "nav desktop identical", "cross-site fingerprint menu".

## Source: operator 2026-10-29T15:24Z

Look at the latest pooled issues, use consultant slot B and slot c which are already active in this herder pane. Make sure to use autopilot mode, chart them out. After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production.

## Agent findings

See the merged opening map at issues/chart/design-prep-reruns/slots/map-merged.md (A, B, C independent maps and rebuttals in the same folder). Chart-specific findings are recorded in this chart's forks.
