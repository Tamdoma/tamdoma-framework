# Intake: emdash-prep-compare

## Scope
Join prep's unchanged-output gate on an EmDash hub compares the routes it protects, or refuses, instead of passing with zero routes compared. One standalone issue, completion owner for #121.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#121
- Operator: 2026-10-02 "Also, check the new issues that were just pulled. Let's chart them out so we can unblock the issues that are blocking currently", split answer "go"; 2026-10-02 "New issues have been pulled, we have to start charting immediately."

## Source: Tamdoma/tamdoma-framework#121
# Join prep unchanged-output gate passes on an EmDash hub without comparing any route

Source: Tamdoma/tamdoma-framework#121
URL: https://github.com/Tamdoma/tamdoma-framework/issues/121

Unverified intake.

## Observation
During the emdash-offer-join U7 live run, join prep's unchanged-output gate on an EmDash hub wrote `unchanged-output.json` with `pass: true` and `routesCompared: 0`. The dist held only `client` and `server`. The setup and spring-sale routes were listed under `notBuilt`. The gate passed without comparing anything. Join prep ran twice and passed both times (21.0 s and 19.2 s).

EmDash renders at request time, so the static dist has no HTML for these routes (`unchanged-output.ts` lines 139-152, `compareSites` lines 709-710).

## Location
`dev-cf-workers-deploy` join prep, unchanged-output gate: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`. Evidence is in `issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/report.md` (around line 158) and `issues/chart/launch-removed-paths/slots/map-merged.md` (F3).

## Reproduction
Run join prep for an add-offer on an EmDash hub (the emdash-offer-join U7 flow). Read `unchanged-output.json` in the join prep evidence folder. It happened on both join prep runs in U7.

## Expected behavior
On an EmDash hub, the gate compares the routes it is supposed to protect, or it refuses instead of passing with zero routes compared.

## Urgency
The gate gives false assurance on EmDash hubs, so unchanged-output regressions there go unnoticed. It does not mechanically block emdash-offer-join's criteria: criterion 4 compares on the local fixture, and criterion 12 compares live captures. A fix likely needs a runtime choice (local EmDash or an isolated Cloudflare preview). Related: #120. No known workaround.

## Source: operator 2026-10-02
Also, check the new issues that were just pulled. Let's chart them out so we can unblock the issues that are blocking currently

Split answer: "go" (A1 #119 handoff, A2 capture-hang next, A3 #120 chart, A4 prep-compare chart).

New issues have been pulled, we have to start charting immediately.

## Agent findings
- (B, A verified) unchanged-output.json shows pass: true, routesCompared: 0, with setup and spring-sale in notBuilt (emdash-offer-join implementation/report.md:158). EmDash renders at request time, so the static dist has no HTML (unchanged-output.ts:139-152, compareSites 709-710).
- (A) It does not mechanically block emdash-offer-join's criteria: criterion 4 compares on the local fixture, criterion 12 compares live captures.
- (B) A fix needs a runtime choice: local EmDash vs an isolated Cloudflare preview.
- Territory map shared with launch-removed-paths: ../launch-removed-paths/slots/map-B.md, map-merged.md, map-rebuttal-B.md.
