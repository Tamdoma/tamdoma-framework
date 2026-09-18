# Design: us-jurisdiction-default

## Binding decisions, verbatim
### consent-jurisdiction-path/forks/regions-empty-meaning.md · Taken
2026-09-18 operator: Q1 "1a, but make the us country default, and a check somewhere that checks. Use the agent inside of the process for that. Find out where. Cheaply and elegantly, look if there's a phase or subphase where it makes sense." Placement (delegated to charting, verified against source): `arch-create-analytics-config/subroutines/prep/analyze-requirements.md` Step 2 "Determine Consent Configuration" (:209-216), the single line where an absent `regions` acquires its default. It runs on both entry paths, whereas Step 0c (:128-160, the existing jurisdiction AskUserQuestion) is skipped whenever the handoff supplies `analytics_requirements` (:76-80). New Step 2 rule: absent `regions` reads the Step 0c business signals (info.md, goals/audience.md, customers/segments.md, service-area files); US-only evidence yields `regions: [us]`, `required: false`; any non-US or absent evidence asks the blocking jurisdiction question and halts `MISSING_INPUT` when unattended, per `_shared/subroutines/validation/blocking-input.md:20-40`. `[]` remains fail-closed consent-required. `us` is added to the enum at `config-schema.yaml:121` and the documented default changes at `config-schema.yaml:117-123`, `analyze-requirements.md:155,158,212,215-216,380-381`, `contracts.md:383-386,456`, `quickref.md:187`, `consent-patterns.md:14-16,235-238`, `SKILL.md:224,381`, `dev-build-astro/.../consent-lifecycle.md:112,121-129,190`, `apply-config.md:196,292`. Foreclosed: flipping `[]` to granted; a new `countries_served` IA field passed through a new handoff key (IA output is not an analytics input and IA is skipped for satellite/landing blueprints).
2026-09-18 operator: Q2 "2a". "Deny when in doubt" stays, conditioned on Clarity and ad tags; GA4-only configs do not trigger it. Foreclosed: deleting the rule.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: no user-visible flow changes in this leaf; the end-to-end check is the fixture command in criterion 4 invoking the analyze-requirements rules on both entry paths, with its output as the artifact. Negative tests are criteria 4a, 4c and 4d. No consumer repo is read or edited. Agent-owned. No secrets.

## Leaf architecture
Owned surfaces: `arch-create-analytics-config/kit/config-schema.yaml`, `kit/contracts.md`, `kit/quickref.md`, `subroutines/prep/analyze-requirements.md`, `libraries/consent-patterns.md`, `SKILL.md` consent lines, `dev-build-astro/subroutines/analytics/consent-lifecycle.md`, `dev-build-astro/subroutines/analytics/apply-config.md` consent lines, the new fixture directory and its `package.json` script.
Interfaces: `privacy.consent.regions` enum `[eu, us_ca, uk, br, us]`, default `[us]`; Step 2 jurisdiction check as the only place an absent `regions` acquires a value; blocking question text reused from Step 0c.
Exclusions: emitting Google's `region` parameter in the consent default call; legal determination of banner need; any form or lead-tracking change (formspark-static-lead leaves).
Dependencies: none.
Credentials: none.
