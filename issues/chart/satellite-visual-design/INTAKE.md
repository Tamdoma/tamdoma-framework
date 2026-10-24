# Intake: satellite-visual-design

## Scope

Destination: A satellite network ships sites with distinct, finished designs that work at phone widths, and the review can fail sites that are plain or look alike. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#344
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#344

# Satellite network passes every check and reaches the human gate with plain, look-alike template sites: broken phone headers, raw "Menu" details element, primitive logos, favicons unrelated to logos (suspected: no design step and a review that cannot fail visual quality)

Source: Tamdoma/tamdoma-framework#344
URL: https://github.com/Tamdoma/tamdoma-framework/issues/344

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, renderer `dev-render-satellite` 1.8.7, 5 info_or_blog sites.

Every check passed (per-site audit, network audit, rendered review r4, gate r5) and the network reached `network-human-gate`. The operator judged the built sites unshippable: they look like plain 1990s template sites and look alike, especially sites 1-3.

Defects seen:
- Headers break on phone widths.
- The mobile menu is a raw native `<details>`/`<summary>` labeled "Menu", unstyled, with no close button.
- Logos are primitive.
- Favicons do not match the logos.
- Every page is text, image, text.
- Every site uses `font-family: system-ui, sans-serif` with about 100 lines of CSS where only color tokens change.

Per-site module assignments (`modules.json` slots):

| Site | header_nav | hero | hierarchy | columns | footer |
|---|---|---|---|---|---|
| site-1 | brand-left | hero-plain | standard | single | single-line |
| site-2 | brand-left | hero-lede | standard | single | grid |
| site-3 | brand-center | hero-plain | standard | two-col | single-line |
| site-4 | brand-center | hero-split | deep-nav | two-col | single-line |
| site-5 | brand-center | hero-lede | standard | two-col | single-line |

## Location

`satellite-network-v2` blueprint, `dev-render-satellite` (`scripts/render-page.ts` `siteMenu()`, `modules.json`, `scripts/favicon-assign.ts`), `design-bootstrap-image-slots/scripts/generate-logo.mjs` with `.claude/shared/logo-templates/`, and `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`.

## Reproduction

Run `satellite-network-v2` through `network-rendered-review` and the review gate, then open the built `site-N/07-build/dist` pages at 360/390 px and at desktop width side by side. Seen on all 5 sites of this network.

## Expected behavior

A satellite network ships sites with distinct, finished visual designs: their own type and layout, a logo with a matching favicon, a styled responsive menu with a close control, and headers that fit at phone widths. The review fails sites that are plain or visually alike.

## Urgency

The network cannot be approved. `/satellite-approve` buys domains and deploys, so the operator is holding it. No workaround exists yet.

## Suspected cause

Suspected, two conditions:
1. The blueprint has no design step. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` runs arch-plan-satellite-network, arch-discover-providers, write-satellite-content/batch, write-review-copy, dev-render-satellite, test-audit-satellite-network, test-rendered-satellite-batch, manual, dev-cf-domain-purchase and dev-cf-pages-deploy. It never runs design-create-design-system, design-create-mockup or design-create-components. So the renderer's fixed template is the entire visual design. `modules.json` gives 5 slots with 2-3 choices each, and only color tokens vary per site. `generate-logo.mjs` picks one of 8 templates of about 9 lines each and rules out model-drawn SVG. `favicon-assign.ts` draws letter marks from `.claude/shared/favicon-marks/` independently of the logo. `siteMenu()` emits a bare `<details class="site-menu">` with one Escape-key script.
2. The rendered review cannot fail visual quality:
   - The header-fit check (`header`, measured `header_fit`) runs only on home at 1024 and 1440 (rubric line 78), so phone-width header breakage passes.
   - The menu-open check needs only open, controls > 0 and last_link_visible.
   - Impeccable rules fail a page only on an unwaived `hard-fail`. `density-capped` and `advisory` findings become notes only (line 71).
   - P2 `main` fails a pair only when two sites share both hero and columns, and the rubric says "section order or styling overlap on its own never fails `main`" (line 88).
   - The network audit compares DOM structure, slug Jaccard and content overlap only.

Whose view: both. The operator saw the defects. The agent traced the causes.

Files read: `satellite-network-v2.md`, `dev-render-satellite/scripts/render-page.ts` (siteMenu), `dev-render-satellite/modules.json`, `dev-render-satellite/scripts/favicon-assign.ts`, `design-bootstrap-image-slots/scripts/generate-logo.mjs`, `.claude/shared/logo-templates/`, `rendered-satellite-review.md`. These are this consumer's installed framework copies. Renderer 1.8.5-1.8.7 carry local changes (h1 hoist, focus-order capture), but none of them touch styling, menu, logo or favicon.

Not inspected: whether an earlier blueprint version had a design chain that was removed on purpose. Closed #38 and #34 mention a `design-pick-from-pool` layout-plan producer. That intent would change the framing.

Related reports:
- #321: also covers sites sharing layout and chrome pairs, but its cause is assignment ordering, not missing design.
- #215 (closed): it added the separate favicon now seen as unrelated to the logo.
- #84 (closed): the satellite design chain never decided header behaviour.
- #38 and #34 (closed): design-pick-from-pool layout plans were not wired or consumed.
- #334, #320 and #335: phone-width overflow defects of the same template.

Searched Tamdoma/tamdoma-framework, state all: author @me since 2026-10-19 (limit 30), "satellite design" (limit 15), "rendered-satellite-review" (limit 10).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
