# Brief: page-keys-give-office

## What

The scripts that need a service page's office or main page work it out from the page keys already in `page-plan.yaml`, such as `city/new-providence/trt`. A one-office local site then goes from its page plan to wireframes and to writing specs with no hand edit.

## Why

On a one-office site every service page holds only `pages: [city/<city>/<service>]`. `plan-units.ts` finds no office for it and wireframes stop `EVIDENCE_STALE` (#1056). `carry-wireframe-briefs.ts` takes it for a town page with no main page and stops `SIBLING_PARENT_MISSING` (#1057). Both stop every one-office site. The live-site audit has its own copy of the office lookup and quietly records no office for those pages.

## Done-criteria

1. Route facts and the live-site audit plan give a city service page its city's office when the page carries neither `office` nor `parent`, on a one-city plan and on a plan with several office cities. On the several-city plan each page gets its own city's office, also when its `parent` names another city's landing page.
2. On a one-city plan the writing prep succeeds: a city service page gets no town-page mark, and a geo service page is marked with the city service page of its service, merged services included.
3. A plan with two city service pages for one service and no main page for it still stops `SIBLING_PARENT_MISSING`, naming the route.
4. Plans that worked before give the same offices and the same town-page marks.
5. The written rules state the new order: the office rule in `arch-create-wireframe/kit/contracts.md`, the header of `carry-wireframe-briefs.ts`, and the town-page sentence in `extract-unit-specs.md`.
