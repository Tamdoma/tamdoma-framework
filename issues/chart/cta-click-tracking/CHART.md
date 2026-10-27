# Chart: cta-click-tracking

## Destination

In the framework repo, cta_click and selector-based click goals count every click on their target once, including child icons and spans, in the manually imported GTM container JSON and the GA4-direct handler (#149).

Route: lifecycle

## Forks taken

- [Click acceptance gate](forks/click-acceptance-gate.md): ship the fix now; live-container census and click set held in ../click-acceptance-live/ (operator 1a).
- [Click fix shape](forks/click-fix-shape.md): serializer expands All Elements selectors through one shared function and sets Just Links flags false; GA4-direct handler binds each click event's selector (A's picks).

## Open forks

None.

## Fog

None.

## Off route

- Live-container census and click set (click-targets Taken 3a): released by the operator to the held chart ../click-acceptance-live/.
- gtm-managed-reconcile and API reconcile (Taken 19b): API only, dropped by the operator's manual-import correction.
- Re-importing existing client containers such as Stopsol: the operator re-runs the declined import and imports with Merge, overwrite conflicting; trigger names are stable so the same trigger updates in place.
- gtm.md dataLayer `cta_click` push: no generated customEvent trigger listens for `cta_click`; cleanup outside #149.

## Pending steps

None.

## Mode record

- mode 2026-10-25T07:46:59Z wA:pMT c4d36736-fa45-456d-b092-2cce5f00c548: on handed G1 mockup-lane-false-stops, G2 extension-manual-checkpoint, G3 cta-click-tracking; consultants B wA:pMS, C wA:pTE
- mode 2026-10-25T08:11:15Z wA:pMT c4d36736-fa45-456d-b092-2cce5f00c548: handover 2026-10-25T08:11:15Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c4d36736-fa45-456d-b092-2cce5f00c548/scratchpad/door-reset-g2.log: handed G2 extension-manual-checkpoint, G3 cta-click-tracking; consultants B wA:pMS, C wA:pTE
- mode 2026-10-25T08:24:05Z wA:pMT 7736a2d9-1dfb-4a83-a739-c9ff2a620f38: handover 2026-10-25T08:24:05Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7736a2d9-1dfb-4a83-a739-c9ff2a620f38/scratchpad/door-reset-g3.log: handed G3 cta-click-tracking; consultants B wA:pMS, C wA:pTE
- mode 2026-10-25T08:24:35Z wA:pMT c5240542-7ba1-4709-92d4-fe389686f65e: continue autopilot (handover 2026-10-25T08:24:05Z)
- mode 2026-10-25T08:59:26Z wA:pMT c5240542-7ba1-4709-92d4-fe389686f65e: off (every handed chart handed off: G1, G2, G3)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) "Source: operator 2026-10-25 autopilot switch-on"
- consultant: B wA:pMS codex, C wA:pTE pi, none lost
- route: lifecycle (autopilot; direct not offered)
- consultant: B and C restarted on G3 entry (B session none until first exchange, C pi session 2026-10-25T08-25-03-706Z); none lost
- friction: a machine restart cut off C's rebuttal turn; it was re-sent on a fresh return path, C not dropped.
- wait cleared: operator answered 1a on forks/click-acceptance-gate.md 2026-10-25.
- handed off: click-selector-expansion and ga4-direct-click-binding (issue cta-click-tracking, #149); akrogon status shows both at plan.synthesis, the second blocked-by the first
- recorded only: seed #391 matched the word click only, unrelated
- main step: created held chart issues/chart/click-acceptance-live/ (Held 2026-10-25)
- usage: chart cta-click-tracking - operator wait 0.0 min, operator turns 0; B=1489, C=6169, A=unmeasured output (outcome partial, USAGE.md)

Handed off 2026-10-25
