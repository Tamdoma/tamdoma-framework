# Chart: framework

## Destination

The six website-build checkers stop reporting correct content as defects: "Label: text" prose is not a link target (#448), link-only paragraphs count as covered (#449), mdInline inside `<p>` passes check 8 (#452), check 12 applies map prose classes (#453), ref bindings to object props pass composition checks (#455), and render coverage skips the analytics sink (#458). Four parallel leaves under issues/open/checker-false-reports/, one issue holding all six sources.

Route: lifecycle (autopilot)

## Forks taken

- [checker-rules](forks/checker-rules.md): Q1-Q7 taken by A under autopilot; corrections after leaf review and the final-shape check recorded

## Open forks

none

## Fog

none

## Off route

- Tamdoma/tamdoma-framework#483 (composition checks 16-18 and verify-composition-coverage key on file names): a related false-report checker outside the handed list; recorded only.
- A loud component-map error for off-contract `astroComponent` forms: not needed once the lookup accepts the `src/components/` prefix.

## Pending steps

none

## Mode record

- mode 2026-10-28T20:34Z wA:pMT 47617a36-6510-434f-b514-956442509acb: on handed: release-hygiene (#447 #460 #461), checker-false-reports (#448 #449 #452 #453 #455 #458), satellite-sameness (#462 #463 #464 #465 #468 #469), pipeline-plumbing (#450 #451 #454 #457 #459 #466 #467), in that order; consultants B codex wA:p1PH (default model and effort), C pi wA:p1PJ (meta/muse-wonder-full-1.0-contributor)
- mode 2026-10-28T20:52:53Z wA:pMT 47617a36-6510-434f-b514-956442509acb: handover 2026-10-28T20:52:53Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/release-hygiene/handover-2026-10-28T20:52:53Z.log: handed checker-false-reports, satellite-sameness (#462 #463 #464 #465 #468 #469), pipeline-plumbing (#450 #451 #454 #457 #459 #466 #467); consultants B codex wA:p1PH, C pi wA:p1PJ; instructions "Then tell watch-framework watcher tab when you're done." (operator, door pane, 2026-10-28T20:34Z; scope: once every handed chart is handed off, send the watch-framework herdr tab (label watch-framework, tab wA:t7V at 2026-10-28T20:53Z) a note listing the handed-off leaves); door practice carried from this session: one chart per group, slugs satellite-sameness and pipeline-plumbing for the later groups, intake copies each seed verbatim from issues/seeds/<n>-*.md, consultants restart at each chart entry, stay in turn while consultants work (no background peer waits)
- mode 2026-10-28T20:53:48Z wA:pMT e092df7f-5c00-4ef3-82ff-54cc8fca4fce: continue autopilot (handover 2026-10-28T20:52:53Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-10-28T20:34Z`
- consultant: B codex wA:p1PH; C pi wA:p1PJ
- route: lifecycle (direct not offered under autopilot)
- handed off: framework issues/open/checker-false-reports/binding-checks, link-paragraph-coverage, architecture-gate, analytics-sink-skip (no blocked-by); akrogon status validated 2026-10-28.
- recorded only: seed #483 matches the checker theme but is outside the handed list; flaky tests from `akrogon flaky` at open are outside the handed list.
- friction: the leaf review produced three mechanism corrections and the final-shape check found that `group` does not identify a record; both peers proposed the same fix.
- usage: chart checker-false-reports - operator wait 33.1 min, operator turns 1; A=58249, B=36349, C=43205 output

Handed off 2026-10-28
