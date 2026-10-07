# Intake: analytics-setup

## Scope
Analytics setup receives operator consent decisions as inputs, tracks clicks on CTA links including their children exactly once, and fetches documentation for the exact installed library.

Early analytics install delivered (#168, closed). Territory code M14 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#148
- GitHub: Tamdoma/tamdoma-framework#149
- GitHub: Tamdoma/tamdoma-framework#150
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#148
# analytics-config cannot ask its consent and Clarity questions in blueprint mode, and requirements input skips goal derivation

Source: Tamdoma/tamdoma-framework#148
URL: https://github.com/Tamdoma/tamdoma-framework/issues/148

Unverified intake.

## Observation
In blueprint mode, `arch-create-analytics-config` runs as a forked skill whose allowed tools do not include AskUserQuestion. The plan route still requires an operator answer for consent jurisdiction (`prep/analyze-requirements` Step 0c / Step 2, which halts `MISSING_INPUT` when unattended) and for Clarity (`decisions/clarity-decision` Step 2). The only way to pass these is a handoff `analytics_requirements` file, but supplying it skips goal derivation from `conversion.md` entirely (Step 0), so the orchestrator must also hand-write the `goals` array.

## Location
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` Steps 0, 0c, 2
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` Step 2
- Phase `analytics-config`, blueprint `local-business-website`

## Reproduction
Stopsol, 2026-10-05. Dispatch the analytics-config phase without `analytics_requirements`. The skill cannot ask and halts. With it, goals are not derived.

## Expected behavior
The orchestrator collects consent and Clarity answers before dispatch (or the phase declares them as inputs), and goal derivation still runs when only those answers are supplied.

## Urgency
Every blueprint run needs a hand-built requirements file and goals list. Workaround: supply both in the handoff.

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

## Source: Tamdoma/tamdoma-framework#150
# context7 docs lookups resolve core libraries to unrelated packages and record them as evidence

Source: Tamdoma/tamdoma-framework#150
URL: https://github.com/Tamdoma/tamdoma-framework/issues/150

Unverified intake.

## Observation
The context7 docs connector resolves library names to unrelated libraries and still records them as documentation evidence. Seen in one day: `gtm` -> `/gtm-api/docs`, `ga4` -> `/jeffersongoncalves/laravel-ga4`, `tailwindcss` -> `/jamiebuilds/tailwindcss-animate`, `@astrojs/sitemap` -> `/ekalinin/sitemap.js`. Skills noticed and ignored them, but the evidence tables list them as sources.

## Location
- `connectors/context7` (shared connectors)
- `arch-create-analytics-config` `api/fetch-docs`
- `dev-build-astro` `phases/environment-check` docs preload

## Reproduction
Stopsol, 2026-10-05. Run analytics-config plan and dev-build-astro data-extraction-prep. Check the Documentation tables in their logs.

## Expected behavior
Resolution pins known library IDs (for example `/tailwindlabs/tailwindcss.com`, `/withastro/docs`) or rejects mismatched matches instead of recording them.

## Urgency
Docs-grounding is unreliable for core libraries. Workaround: none; skills fall back to built-in knowledge.

## Agent findings
- LESSONS:69 version suffix vs valid library identity (B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
