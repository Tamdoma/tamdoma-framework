# Chart: website-speed

## Destination

Website builds pass a measured Lighthouse floor on the built dist before they ship (#377), raster non-photo assets are encoded like photos (#375), and the technical SEO audit ranks the pagespeed data it collected instead of reporting a data gap (#376).

Route: lifecycle (debate no)

## Forks taken

- [measurement-home](forks/measurement-home.md): a blocking `lighthouse-floor` dev-build-astro gate on the built dist, Lighthouse 12.8.2 pinned, Playwright Chromium, performance floor 85 (A's pick)
- [asset-weight](forks/asset-weight.md): the site media publisher encodes non-chrome raster brand-lane files to WebP with the optimizer's shared encode (A's pick)
- [pagespeed-rank](forks/pagespeed-rank.md): the analysis preflight ranks `pagespeed.json` on every run; C3's rank line is removed (A's pick)
- [split](forks/split.md): three standalone issues, one leaf each, no blocked-by, debate no (A's pick)

## Open forks

none

## Fog

none

## Off route

- Moving the satellite audit's Lighthouse runner to `_shared`: it would change the satellite audit's PATH binary resolution and its PATH-stub tests (`test-audit-satellite-network/test/run-fixtures.ts:1372-1389`), outside these three reports.
- GTM and gtag loading before first paint (#377 "Open" bullet): the gate reports it as a failing score with its blocking URLs; changing how analytics loads is not in these reports' fixes.

## Pending steps

none

## Mode record

- mode 2026-10-22T18:28:08Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: on handed #357-#377 as charts hook-evidence-integrity, review-prep-contract, satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-22T18:53:34Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: handover 2026-10-22T18:53:34Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/door-reset.log: handed review-prep-contract, satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-22T19:01:33Z wA:pMT b3309e61-e52c-401c-8bd9-f4399217f76e: handover 2026-10-22T19:01:33Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b3309e61-e52c-401c-8bd9-f4399217f76e/scratchpad/door-reset.log: handed satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-23T07:04:44Z wA:pMT b3309e61-e52c-401c-8bd9-f4399217f76e: on (operator words 2026-10-23, [INTAKE.md](INTAKE.md) section "Source: operator 2026-10-23 door message"); the 2026-10-22T19:01:33Z handover never started (door-reset.log: herdr agent list row without `agent` failed peer-wait.ts schema), fixed in peer-wait.ts and peer-ask.ts and proven on a throwaway pane; handed satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-23T07:04:44Z wA:pMT b3309e61-e52c-401c-8bd9-f4399217f76e: handover 2026-10-23T07:04:44Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b3309e61-e52c-401c-8bd9-f4399217f76e/scratchpad/door-reset-2.log: handed satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-23T07:21:44Z wA:pMT 6d3b0426-e564-460f-8c74-f1596179a183: handover 2026-10-23T07:21:44Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/6d3b0426-e564-460f-8c74-f1596179a183/scratchpad/door-reset.log: handed satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-23T07:40:39Z wA:pMT a04b70cd-1859-40e2-9e07-fb87c957637b: handover 2026-10-23T07:40:39Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a04b70cd-1859-40e2-9e07-fb87c957637b/scratchpad/door-reset.log: handed satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-23T08:10:29Z wA:pMT 190d9332-c283-42cb-86e8-209b90b2a473: handover 2026-10-23T08:10:29Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/190d9332-c283-42cb-86e8-209b90b2a473/scratchpad/door-reset.log: handed website-speed; consultants none (B wA:pMS dropped 2026-10-23, codex server_overloaded, see issues/chart/satellite-renderer-1-10-3/CHART.md Autopilot)
- mode 2026-10-23T08:11:12Z wA:pMT fe0d0677-3e57-489f-a040-f5c46cf4ebcb: continue autopilot (handover 2026-10-23T08:10:29Z)
- mode 2026-10-23T08:20:49Z wA:pMT fe0d0677-3e57-489f-a040-f5c46cf4ebcb: off, every handed chart's last marker is Handed off or Closed

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) section "Source: operator 2026-10-22 door message"
- consultant: B wA:pMS (codex), active; shared opening map and rebuttal in issues/chart/hook-evidence-integrity/slots/
- route: lifecycle (debate no)
- consultant: B wA:pMS (codex) dropped 2026-10-23 (server_overloaded, see issues/chart/satellite-renderer-1-10-3/CHART.md); website-speed run single slot by fresh A fe0d0677
- pick: measurement-home, asset-weight, pagespeed-rank, split taken as A's per their fork files
- handed off: pagespeed-rank-preflight (#376), brand-raster-webp (#375), lighthouse-floor-gate (#377), each a standalone issue at plan.synthesis, debate no; `akrogon status` validated all three
- recorded only: seeds #371 and #372 (satellite Lighthouse floor halts, satellite renderer surface) matched the Lighthouse topic, not this work
- usage: chart website-speed - operator wait 9.0 min, operator turns 1; A=47848 output (USAGE.md)

Handed off 2026-10-23
