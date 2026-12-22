# Chart: ia-route-parse

## Destination

Every route `parseIaRows` returns from the `## Page Hierarchy` rows of the supplied IA is a known route for composition Gates 12/13 (`check-candidate-bindings.js`) and for the post-extraction check (`check-extracted-entries.js`), in either URL policy spelling. Text outside the hierarchy rows, such as a Notes link or a backticked line, supplies no route.

Route: lifecycle
Checked: 2026-12-18T22:40Z framework@e7a086156c

## Forks taken

- [signposts](forks/signposts.md): session direction, A's picks 1a 2a 3a 4a 5a (copy; original in shared-promotion-path).
- [extracted-entries-reader](forks/extracted-entries-reader.md): both checkers and the spine move to one routes-only reader owned by arch-create-ia, with the fixtures converted.

## Open forks

none

## Fog

none

## Off route

- The reporter's backticked `/privatnost/` line followed by an em dash is not a contract row (`.claude/skills/arch-create-ia/kit/contracts.md:216-224`). Under signpost 4a the consumer writes `/privatnost/` as a `## Page Hierarchy` row; no reader accepts the backtick form.
- `check-extracted-entries.js` accepts `--ia` beside its required landing census, while `check-candidate-bindings.js` refuses an IA file in census mode (`:365-370`). Which inputs each checker allows is unchanged here; the leaf changes only how a supplied IA is read.

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-18T22:21:07Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0487922b-eb17-4d20-aea1-004120f78274.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-18 (switch-on)`; signposts: A); handed shared-promotion-path (#1086), ia-route-parse (#1088), eyebrow-h1-claim (#1087); consultants B door-created pi openai/gpt-6.3-astra high
- mode 2026-12-18T22:38:01Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0487922b-eb17-4d20-aea1-004120f78274.jsonl: handover 2026-12-18T22:38:01Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-route-parse/door-reset.log: handed ia-route-parse (#1088, next), eyebrow-h1-claim (#1087); shared-promotion-path handed off 2026-12-18; consultants B t6tg fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created, every turn collected, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-promotion-path/forks/signposts.md; instructions operator, this door 2026-12-18, scope all handed charts, verbatim in each INTAKE.md: "Pull the latest issues and chart them. Full autopilot mode. slot b: pi gpt 6.3 astra high effort. When done with each chart, run akrogon next"
- mode 2026-12-18T22:39:04Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b0841bfd-f3cd-41b9-9f34-41c7166c6eee.jsonl: continue full autopilot (handover 2026-12-18T22:38:01Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-18 (switch-on)`
- signposts: A — original in issues/chart/shared-promotion-path (forks/signposts.md)
- consultant: B pi openai/gpt-6.3-astra high, door-created; restarted on chart entry (t6tg to t6tm) and before the leaf review (t6tm to t6ts); no drops
- route: lifecycle
- handed off: framework/ia-known-routes (issues/open/ia-route-parse, sources Tamdoma/tamdoma-framework#1088), 2026-12-18
- recorded only: none
- closed: none
- friction: leaf review found three proof gaps (legend-row edge, a guard that cannot see `.js` callers, no fixture route-set comparison); all fixed before handoff
- usage: chart ia-route-parse - operator wait 13.0 min, operator turns 1; A=39951 (subagents 0), B=9741 (subagents unmeasured) output

## Handoff review

A under Full autopilot, 2026-12-18. Tree: issues/open/ia-route-parse/ISSUE.md with leaf ia-known-routes (sources Tamdoma/tamdoma-framework#1088, blocked-by none). Registered repo framework; destination pull at 2026-12-18T22:51Z ok (origin/main 5d3503b963, the previous chart's leaf landing, outside this leaf's surfaces); seeds checked: #1088 is this chart's full match, #1087 is the session's next handed chart. Operator choices: signposts and the extracted-entries-reader fork, both A's picks; no seed-decision fork. Grants none; no paid launches; no live run. Seats: no `slots:` block, the work is not model-sensitive. Route: lifecycle (direct not offered under Full autopilot). Key parts: criterion 5's existing fixture expectations reached by the no-`--ia` probe and the parse probe in readiness.yaml; criteria 1 to 4 and 6 are fixed bugs and new behaviour proven inside the leaf. Waiting steps: none. Drops: none. Leaf review fixes F1-F3 changed criteria and design, not tree or scope (slots/merged/leaf-review-1.md). Presence check `[]`, `akrogon preflight` exit 0, `akrogon status` exit 0.

## Left open

- none

Handed off 2026-12-18
