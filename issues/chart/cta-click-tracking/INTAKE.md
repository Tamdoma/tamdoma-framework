# Intake: cta-click-tracking

## Scope

Destination framework. #149 CTA click goals, carried from issues/chart/analytics-setup Held scope (operator asked for it here, 2026-10-25). Taken decisions in issues/chart/analytics-setup/forks/click-targets.md stay binding except where the operator's manual-import correction below changes them: GTM is applied by exporting the JSON and importing it manually, no client uses the GTM API apply path, and that path stays in the framework untouched.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#149
- Operator: door session wA:pMT 2026-10-25, messages quoted below

## Source: Tamdoma/tamdoma-framework#149

# Link-targeted cta_click goals use a Click - All Elements trigger and miss clicks on child elements

Source: Tamdoma/tamdoma-framework#149
URL: https://github.com/Tamdoma/tamdoma-framework/issues/149

Unverified intake.

## Observation
A `cta_click` goal whose selector targets links (Google Maps directions: `a[href*="maps.google"]`, `a[href*="google.com/maps"]`) maps to a GTM "Click - All Elements" trigger with a `cssSelector` filter on `{{Click Element}}`. Clicks on child elements inside the link (icon, span) do not match, so the goal undercounts. The skill's own log told the build to keep link text directly in the `<a>` or set `pointer-events: none` on icons.

## Location
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` (Click - All Elements vs Click - Just Links)
- `arch-create-analytics-config` `planning/generate-desired-state`
- Stopsol `gtm-desired-state.json`, goal "Directions Click"

## Reproduction
Stopsol, 2026-10-05. Plan analytics with a `cta_click` goal on Maps links. The trigger is type `click`.

## Expected behavior
Link-targeting selectors use a Just Links trigger, or the selector matches ancestors (for example `a[href*="maps.google"], a[href*="maps.google"] *`).

## Urgency
Silent undercount of a conversion goal. Workaround: build-side markup constraints.

## Source: operator 2026-10-25 open

10 new issues came in. We need to consolidate them and chart them out. Use slot b and c consultants (already here in this herdr tab). Show me what these issues are about after you consolidate them, and then I'll decide on the autopilot mode.

## Source: operator 2026-10-25 GTM correction

We're not doing GTM through the API, we're doing it by exporting the json and importing manually.

## Source: operator 2026-10-25 GTM API use

I just need these issues to be fixed and closed. No client uses automatic GTM setup. We will eventually do this, but not now.

## Source: operator 2026-10-25 autopilot switch-on

yes close both, autopilot on G1 G2 G3 with B and C

## Agent findings

See the opening map in mockup-lane-false-stops/slots/ and this chart's forks.
