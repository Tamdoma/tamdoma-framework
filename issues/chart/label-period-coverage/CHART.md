# Chart: label-period-coverage

## Destination

Both coverage checks count a "label: body" line as covered when its label is a name with an initial or title and both parts render as separate elements, and still report it missing when a part is gone. Cause: the shared matcher (matcher.ts `labelBodyPair`) refuses any label holding a period.

Route: lifecycle

## Forks taken

- [label-rule](forks/label-rule.md)

## Open forks

none

## Fog

none

## Off route

- A mockup that drops "Dr." from a name still passes (sentence splitter plus the 12-character floor): different mechanism. Last operation: https://github.com/Tamdoma/tamdoma-framework/issues/1070. Next: none, intake submitted.
- Middle initials ("John D. Smith") with other words between name and text, in the rendered-page check: forks/label-rule.md `## Taken`.
- Changing the shared sentence splitter: forks/label-rule.md O4.

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-15T09:48:13Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4a1015be-44bf-4866-b215-dfd4b32e3375.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-15 (switch-on)`; signposts: A); handed label-period-coverage (#1066), release-workflow-guard (#1067), emdash-section-data (#1068, #1069); consultants B t69y fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-15 (switch-on)`
- consultant: B pi openai/gpt-6.3-astra high, door-created
- signposts: A — original in issues/chart/label-period-coverage (forks/signposts.md)
- route: lifecycle
- handed off: framework/label-sentence-end (issues/open/label-period-coverage, sources Tamdoma/tamdoma-framework#1066), 2026-12-15T10:15:45Z
- consultant: B restarted on chart entry (t69y to t6dp) and before leaf review (t6dp to t6dr), no drops
- recorded only: seed 1066 full match, owned by the leaf; seed 1070 is this chart's own filing; flaky tests outside this chart
- filed: https://github.com/Tamdoma/tamdoma-framework/issues/1070
- closed: none
- friction: the restart's exit notice ended the first exchange call early; A recorded the confirmed start by hand and resent nothing
- usage: chart label-period-coverage - operator wait 26.9 min, operator turns 1; A=45981 (subagents 1206), B=34212 (subagents unmeasured) output (USAGE.md)

## Left open

- none

Handed off 2026-12-15
