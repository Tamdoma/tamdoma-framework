# Intake: header-logo-size

## Scope

Pending map by fresh A. The shared opening map (`issues/chart/satellite-slugs/slots/map-merged.md`, K4) records #416 as a full match with `issues/open/satellite-generated-design/renderer-package-cutover` criterion 1, no 1.11.3 freeze (A,B), and A's split pick records it as delivered by that leaf, closed with `akrogon close` after that leaf merges, no new leaf.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, three messages after the satellite-copy-variety handoff
- GitHub: Tamdoma/tamdoma-framework#416

## Source: operator 2026-10-26

what are the next charts that need to be mapped out?

ok, do it. If the Lens issues are related to the lens workspace (repo), seed those over there.

You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there.

## Source: Tamdoma/tamdoma-framework#416

# Satellite header logo <img class="site-mark"> has no width or height, so it shifts the header on load and adds to LIGHTHOUSE_FLOOR_FAILED on designed homepages

Source: Tamdoma/tamdoma-framework#416
URL: https://github.com/Tamdoma/tamdoma-framework/issues/416

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network `cvva-pbn-2026-q4` (renderer pinned 1.11.0 via `00-network/renderer-upgrade.json`, Linux, bun 1.4.3). `run-sites.ts` halted `HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit: index:performance` (`LIGHTHOUSE_FLOOR_FAILED`). Lighthouse performance was 82 against a floor of 85. Every metric was fast except CLS 0.34, attributed to `main#main`.

Lighthouse named two causes:
1. Design font faces without weight or style. This is already reported as #410.
2. The header brand image `<img class="site-mark" src="/favicon.png" alt="">` has no `width` or `height` attributes. This report covers that one.

site-1 passed with the same code by a small margin.

## Location

`dev-render-satellite`, network-build phase. `.claude/skills/dev-render-satellite/scripts/render-page.ts` `headerModule()` (about line 229). Present in the frozen bundles 1.11.0 to 1.11.2.

## Reproduction

Build a satellite network whose sites have saved homepage designs, then let the per-site audit run Lighthouse on the homepage. The halt is intermittent per site. It hit 1 of 2 sites before the build stopped.

## Expected behavior

The header image reserves its box before the image loads, so it adds no layout shift.

## Urgency

This blocks network-build for designed networks when the font shift from #410 pushes the total CLS over the floor.

The local workaround: add `width="96" height="96"` to the `site-mark` img, together with a fix for #410. Then freeze a bumped renderer (1.11.3) and point `renderer-upgrade.json` `to_version` at it. Note that `design-prep.ts` writes `to_version` from `DESIGN_MIN_RENDERER` (1.11.0), so rerunning prep pins the designs back to a renderer without the fix.

## Suspected cause

Supported hypothesis:
- `headerModule()` emits the img with no intrinsic size.
- `templates/styles.ts:190` sets `.site-mark { height: 2rem; width: auto; }`, so the width is 0 until the PNG decodes.
- The header then reflows, which shifts `main`.
- `favicon-assign.ts` always renders the favicon at 96x96 (`size: 96`), so the aspect ratio is fixed and known when the page renders.

Whose view: both the reporter and the agent.

Files read:
- `render-page.ts` `headerModule()`
- `templates/styles.ts:190-191`
- `favicon-assign.ts:325-360`
- `site-dist.ts:1040-1060`

Not inspected: how much of the 0.34 CLS each cause contributes on its own. Lighthouse's per-element shift breakdown would settle that.

Related reports:
- #410: font faces lack weight and style. This is the other CLS cause in the same failure.
- #396 and #372: font preload and CLS on the Lighthouse floor. These are a different mechanism.
- #406: the header shows the favicon instead of the logo. Same element, different defect.

Searched Tamdoma/tamdoma-framework, all states:
- `--author @me created:>=2026-10-24`, limit 30
- "font-face designStylesheet", limit 10
- "site-mark CLS", limit 10
- "LIGHTHOUSE_FLOOR_FAILED", limit 10

## Agent findings

- Opening map for all six seeds: `issues/chart/satellite-slugs/slots/map-A.md`, `map-B.md`, `map-merged.md`, rebuttal `map-rebuttal-B.md`.
