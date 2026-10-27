# Chart: header-logo-size

## Destination

In the framework repo, a newly built satellite site's header logo reserves its box before it loads, so it adds no layout shift. Delivered by the open leaf `issues/open/satellite-generated-design/renderer-package-cutover` criterion 1. No new leaf, no 1.11.3 freeze. #416 closes once that leaf lands and main passes the check under Pending steps.

Route: lifecycle (no leaf from this chart)

## Forks taken

- [owner](forks/owner.md): full match with renderer-package-cutover criterion 1, close #416 after it lands and main is checked (A's pick)

## Open forks

## Fog

## Off route

- A 1.11.3 freeze sizing `site-mark`: it patches a pooled renderer that only rebuilds already-built sites (forks/owner.md).

## Pending steps

- After `renderer-package-cutover` lands on main: owner, a chart door on this repo. Check that main's 1.12.0 header emits the package logo with a box sized from its `viewBox` (width and height, or an aspect ratio, present before load) and that a new site cannot resolve a 1.11.x renderer. Then run `akrogon close Tamdoma/tamdoma-framework#416 --by "renderer-package-cutover <merge sha>: header logo box sized from the package logo viewBox (criterion 1); new sites cannot resolve pooled 1.11.x"`. Proof done: #416 closed on GitHub. If the header logo still has no reserved box on main, #416 stays open and returns as new intake.

## Mode record

- mode 2026-10-26T19:16:23Z wA:pMT 4d737fc0-e0eb-45da-b809-baebc10805ce: on — operator words in INTAKE.md "Source: operator 2026-10-26"; handed: satellite-slugs (#402), lens-gallery-restyle (#401), mockup-data-attrs (#395), recheck-child-paths (#394), repair-review-staleness (#404), header-logo-size (#416); consultants B wA:p1KS codex
- mode 2026-10-26T20:06:16Z wA:pMT 348db0b7-81db-4811-89a7-2cfdedf593d6: handover 2026-10-26T20:06:16Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/348db0b7-81db-4811-89a7-2cfdedf593d6/scratchpad/door-reset-2026-10-26T20:06:16Z.log: handed header-logo-size (#416); consultants B wA:p1KS codex; instructions operator 2026-10-26 door pane, scope every chart this session: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; operator 2026-10-26 door pane, scope the handed list: "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."; A's split pick, scope the handed list: #416 recorded as delivered by issues/open/satellite-generated-design/renderer-package-cutover criterion 1, closed with akrogon close after that leaf merges, no new leaf; fresh A checks the live leaf before accepting it (repair-review-staleness did the same for #404 and confirmed); opening map and B rebuttal in issues/chart/satellite-slugs/slots/; A's reading, scope the handed list: the no-testing lock rules out live and model runs, own deterministic tests stay (B dissent recorded in issues/chart/lens-gallery-restyle/CHART.md)
- mode 2026-10-26T20:06:40Z wA:pMT 639db9dc-9d7e-4e0a-8527-ea2f5fbe0b79: continue autopilot (handover 2026-10-26T20:06:16Z)
- mode 2026-10-26T20:08:10Z wA:pMT 639db9dc-9d7e-4e0a-8527-ea2f5fbe0b79: off — every handed chart's last marker is Handed off or Closed

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-26"
- consultant: B wA:p1KS (codex) active; not prompted or restarted on this chart because the shared opening map holds B's K4 agreement and the live check found no fork
- route: lifecycle
- pending step: after renderer-package-cutover lands, open a chart door to check main and close #416 (Pending steps)
- recorded only: network `cvva-pbn-2026-q4` (pinned 1.11.0, halted `LIGHTHOUSE_FLOOR_FAILED`) gets the fix by building on 1.12.0 after the leaf lands. Already-built 1.11.x sites keep the unsized mark on rebuild, by the epic's design.
- usage: see USAGE.md
Closed 2026-10-26
