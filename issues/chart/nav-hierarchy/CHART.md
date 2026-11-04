# Chart: nav-hierarchy

## Destination

A satellite site's header can show section children from its own sitemap, so menu structure is a per-site design choice instead of one flat list on every site.

Route: lifecycle

## Forks taken

- [Split](../fixture-clock/forks/split.md): this chart's grouping (A's pick, carried).
- [Nav groups](forks/nav-groups.md): group selected `nav_routes` by sitemap parent (home never groups, two levels), renderer-owned `<details class="site-nav-group">` disclosures in `{{{nav_links}}}` with Escape/focus-leave close, plain nested lists in `{{{nav}}}`, header measure and open-group check plus design-lane activation in one leaf on a new frozen renderer (A's pick 1a 2a 3a)

## Open forks

none

## Fog

none

## Off route

- Sites pinned to renderer 1.13.5 or older keep the flat menu until `00-network/renderer-upgrade.json` names them; no forced migration (fork F7).
- A cross-site nav form quota or similarity detector (opening map R3).

## Pending steps

none

## Mode record

- mode 2026-11-02T18:26:29Z wA:pMT 467583ed-6040-4e63-9d13-7bae34ed0d37: on handed: the issues pulled 2026-11-02 (#521-#532 in issues/seeds; #506-#518 already charted), split into charts fixture-clock, lost-completion-replay, recorded-plan-fit, sameness-contracts, nav-hierarchy, same-client-hosting, shopify-launch-steps; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0
- mode 2026-11-02T19:00:26Z wA:pMT 467583ed-6040-4e63-9d13-7bae34ed0d37: handover 2026-11-02T19:00:26Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/lost-completion-replay/slots/door-reset.log: handed lost-completion-replay (#522; next), recorded-plan-fit (#523, #524), sameness-contracts (#526-#530), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions none
- mode 2026-11-02T19:00:57Z wA:pMT 535e7d31-4e14-4aa8-8bed-5b25f1284ca9: continue autopilot (handover 2026-11-02T19:00:26Z)
- mode 2026-11-02T19:34:11Z wA:pMT 535e7d31-4e14-4aa8-8bed-5b25f1284ca9: handover 2026-11-02T19:34:11Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/recorded-plan-fit/slots/door-reset.log: handed recorded-plan-fit (#523, #524; next), sameness-contracts (#526-#530), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock and lost-completion-replay handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions none
- mode 2026-11-02T20:50:19Z wA:pMT 31935775-ffd3-4452-97b0-4b68aef75a34: handover 2026-11-02T20:50:19Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/sameness-contracts/slots/door-reset.log: handed sameness-contracts (#526-#530; next), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock, lost-completion-replay and recorded-plan-fit handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ) model now swe-2-max set inside pi; the nudge was done; a peer-restart may start pi on its default model, so check C's model after restart
- mode 2026-11-02T23:41:14Z wA:pMT 3a192239-e73c-469f-8ff8-04250711d16d: handover 2026-11-02T23:41:14Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/nav-hierarchy/slots/door-reset.log: handed nav-hierarchy (#531; next), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock, lost-completion-replay, recorded-plan-fit and sameness-contracts handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ) runs swe-2-max; a peer-restart may start pi on its default model, so check C's model after restart and switch it with /model swe-2-max
- mode 2026-11-02T23:41:57Z wA:pMT 52698635-0df0-45d0-8c71-1be26dc56da7: continue autopilot (handover 2026-11-02T23:41:14Z)

## Autopilot

- switch-on: INTAKE.md "Source: operator door pane wA:pMT 2026-11-02T18:26:29Z"
- consultant: B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0, created fresh at open (no loss)
- route: lifecycle
- consultant: entry restart failed 2026-11-02T23:42Z: peer-restart.ts refused seat B because its pane runs `codex resume 01a19e08-0b59-7d22-bc8e-83873d514be5` (restores history); printed states B untouched, C untouched, D untouched; B, C and D dropped for the rest of the session per the failed-restart rule; nav-hierarchy runs single slot
- friction: B's codex pane had been relaunched with `resume`, which the restart guard refuses, and the all-or-nothing refusal also cost C and D
- handed off: grouped-site-nav (issues/open/nav-hierarchy/), sources #531
- main step: none
- recorded only: pre-handoff pull 2026-11-02 (15 open seeds); #531 is this chart's full match (A confirmed); no other seed matches this scope; no close offers under autopilot
- recorded only: Explore observation, unverified: `dev-render-satellite/scripts/freeze-renderer.ts` builds an expectations path with a doubled `renderer-expectations` segment, so its existence check may always miss and always re-record
- friction: single slot after the consultant drop; no leaf review by peers
- usage: USAGE.md, chart nav-hierarchy - operator wait 6.0 min, operator turns 1; A=23344 output

Handed off 2026-11-02
