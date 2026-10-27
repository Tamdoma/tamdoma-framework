# Chart: mockup-data-attrs

## Destination

Mockup scanners read only real file-reference attributes: `data-*` hooks no longer stop Lens publish, import, freshness, selection or the mockup recorders, and `<video data-src>` background videos are still collected.

Route: lifecycle

## Forks taken

- [data-attribute-refs](forks/data-attribute-refs.md): exact names `src href poster action srcset xlink:href`, plus `data-src` on `<video>`; one rule shared by both scanners (A's pick)

## Open forks

## Fog

## Off route

- Lens app: upload validation already checks complete parsed names (`integrations/lens/shared.ts:623`), so no Lens seed.
- JS branch `\bsrc\s*[:=]` in `mapMockupReferences`: no reported failure; #395 is HTML.
- `record-mockup-video.ts` own background-video checks: separate bounded contract, unchanged.

## Pending steps

none

## Mode record

- mode 2026-10-26T19:16:23Z wA:pMT 4d737fc0-e0eb-45da-b809-baebc10805ce: on — operator words in INTAKE.md "Source: operator 2026-10-26"; handed: satellite-slugs (#402), lens-gallery-restyle (#401), mockup-data-attrs (#395), recheck-child-paths (#394), repair-review-staleness (#404), header-logo-size (#416); consultants B wA:p1KS codex
- mode 2026-10-26T19:43:58Z wA:pMT 3f0be631-5d3d-4303-b3ed-500f6111e5d7: handover 2026-10-26T19:43:58Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3f0be631-5d3d-4303-b3ed-500f6111e5d7/scratchpad/door-reset-2026-10-26T19:43:58Z.log: handed mockup-data-attrs (#395), recheck-child-paths (#394), repair-review-staleness (#404), header-logo-size (#416); consultants B wA:p1KS codex; instructions operator 2026-10-26 door pane, scope every chart this session: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; operator 2026-10-26 door pane, scope the handed list: "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."; A's split pick, scope the handed list: #395 and #394 lifecycle leaves with no fork (map found none); #404 recorded as delivered by issues/open/satellite-generated-design/all-kind-design-review criterion 4 and #416 by renderer-package-cutover criterion 1, each closed with akrogon close after that leaf merges, no new leaf; opening map and B rebuttal in issues/chart/satellite-slugs/slots/; A's reading, scope the handed list: the no-testing lock rules out live and model runs, own deterministic tests stay (B dissent recorded in issues/chart/lens-gallery-restyle/CHART.md)
- mode 2026-10-26T19:44:36Z wA:pMT 02b3f30b-8294-4218-af7b-635755dbf162: continue autopilot (handover 2026-10-26T19:43:58Z)

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-26"
- route: lifecycle
- consultant: B wA:p1KS codex (restarted on entry, session 01a179bf-cc1f-7aa2-97b3-53f44eab8a63)
- pick against recommendation: none. data-attribute-refs round: A took 1a 2a as recommended, 1a already carrying B's rebuttal (exact names instead of the lookbehind).
- handoff review (A, autopilot): tree issues/open/mockup-data-attrs/mockup-attribute-names; repo framework; grants none, no paid model launch, no needs, no external operation; seats: no model-sensitive work, no `slots:` block; route lifecycle (direct not offered under autopilot); live-run line: none, no criterion needs a live run. Approved by A.
- recorded only: destination seed check after `akrogon pull` (exit 0, 23 open issues): only #395 matches, confirmed by A as this chart's source.
- leaf review: B 4 points ([leaf-review-B](slots/leaf-review-B.md)). R1 adopted (criterion 2 exempts and rewrites `<video data-src>`). R2 adopted by narrowing (recorder media guards `assertVariantPhotoRefs`/`assertVariantMediaRefs` excluded as a deliberate wider media net; leaf claims only the `localAssetRefs` reference check). R4 adopted by narrowing (`url(...)` pass unchanged, excluded). R3 held: B reads the no-testing lock as no automated tests; A keeps no live or model runs, own deterministic tests allowed; dissent carried into the design.
- handed off: mockup-attribute-names (issues/open/mockup-data-attrs, presence check [], preflight exit 0, akrogon status exit 0, phase plan.synthesis)
- usage: chart mockup-data-attrs - operator wait 11.0 min, operator turns 1; A=30786, B=10477 output (rerun at handoff, outcome done; [USAGE.md](USAGE.md))

Handed off 2026-10-26
