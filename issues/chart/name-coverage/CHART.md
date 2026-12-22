# Chart: name-coverage

## Destination

A mockup that drops a title or initial from a person's name fails the mockup content check.

Route: lifecycle

## Forks taken

- [name-start](forks/name-start.md): a short piece that starts a person's name is checked as the whole name instead of being skipped.

## Open forks

none

## Fog

none

## Off route

- Render check, sentence splitter, 12-character floor: unchanged (forks/name-start.md O1 to O4).
- "Dr. Smith" found inside "Dr. Smithson": the limit label-sentence-end accepted for every label.
- Titles outside dr, mr, mrs, ms, prof: keep today's skip.

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-16T13:39:52Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7f3f4fb5-3fe8-4ff2-b3fc-f936d5596019.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-16 (switch-on)`; signposts: A); handed name-coverage (#1070), first-update-scripts (#1074), composition-refs (#1071), variant-rounds (#1072, #1073); consultants B door-created pi openai/gpt-6.3-astra high

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-16 (switch-on)`
- consultant: B pi openai/gpt-6.3-astra high, door-created
- signposts: A — original in issues/chart/name-coverage (forks/signposts.md)
- route: lifecycle
- handed off: framework/name-start-checked (issues/open/name-coverage, sources Tamdoma/tamdoma-framework#1070), 2026-12-16T14:10:06Z; `akrogon next` run on the operator's words, dispatched to t6h1
- consultant: B started at t6gy, restarted before the leaf review (t6gy to t6gz), no drops
- recorded only: flaky tests outside this chart
- closed: none
- filed: none
- friction: subagent reports ended one exchange wait early; the same command resumed it
- usage: chart name-coverage - operator wait 31.4 min, operator turns 1; A=199467 (subagents 131809), B=38694 (subagents unmeasured) output

## Left open

- none

Handed off 2026-12-16
