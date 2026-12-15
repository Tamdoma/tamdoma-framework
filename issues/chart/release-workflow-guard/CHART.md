# Chart: release-workflow-guard

## Destination

The framework release publisher never runs in a repository other than the framework's own.

Route: lifecycle

## Forks taken

- [guard-shape](forks/guard-shape.md): the publish job runs only when the repository is Tamdoma/tamdoma-framework.

## Open forks

none

## Fog

none

## Off route

- Copies of the workflow already in consumer repositories: signposts 3a. The updater keeps listing them as unresolved-retired.
- A rename of the framework repository: forks/guard-shape.md O1 cost.

## Waiting steps

- none

## Done steps

- 2026-12-15 done: the release publisher still runs after publish-repo-guard landed (origin forks/guard-shape.md `## Taken`). Proof: origin/main release-branch.yml:16 holds the guard, and `gh run view 49518410791 --json jobs` and `gh run view 49519579237 --json jobs` show publish with conclusion success, not skipped.

## Mode record

- mode 2026-12-15T09:48:13Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4a1015be-44bf-4866-b215-dfd4b32e3375.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-15 (switch-on)`; signposts: A); handed label-period-coverage (#1066), release-workflow-guard (#1067), emdash-section-data (#1068, #1069); consultants B t69y fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created
- mode 2026-12-15T10:15:45Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4a1015be-44bf-4866-b215-dfd4b32e3375.jsonl: handover 2026-12-15T10:15:45Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/release-workflow-guard/door-reset.log: handed release-workflow-guard (next), emdash-section-data; label-period-coverage handed off 2026-12-15; consultants B t6dr fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created, every turn collected, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/label-period-coverage/forks/signposts.md; instructions operator, this door 2026-12-15, scope all handed charts, verbatim in each INTAKE.md `## Source: operator door message 2026-12-15 (switch-on)`: "Okay, I just pulled a batch of four issues. We need to chart them out. Full autopilot mode. The consultant is already active in this tab. When you're done, run Akrogon next." (A's reading: run `akrogon next` once, at the registered root, after the last handed chart is handed off); operator, earlier door 2026-12-12, scope every chart: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."; operator, earlier door 2026-12-10, scope every chart: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door 2026-12-14, scope every chart then: "ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent." (today's words replace the per-chart timing; the watcher is t1xw); A's notes: the shared opening map and its rebuttal are done for all three charts (label-period-coverage/slots/merged/map.md, originals slots/map-A.md, map-B.md, map-rebuttal-B.md), so start from that map, not a new one; release-workflow-guard: no open fork, settled shape is P7, P9 as corrected by R3, P10. Evidence read 2026-12-15: `gh api repos/Tamdoma/tamdoma-framework` gives full_name Tamdoma/tamdoma-framework, id 1109512654; the last 4 release-branch.yml runs succeeded and run 49373283047 logs `repository: Tamdoma/tamdoma-framework`; GitHub docs facts are in forks/signposts.md `## Findings`. After merge a waiting step checks that the publish job ran and was not skipped (a guard-only change makes no new release commit); emdash-section-data: open forks from the map are the identity source with a block that has no binding (P11 to P13, R4, R5), the dataSource sections (P18, R5), the grid shapes (P19, R6) and one shared related-links row (P17, R7); exchange.ts ends early with `input` when a killed consultant's exit notice arrives during a restart: check `hc ls --table` for the new seat before any resend; exchange.ts writes seats.yaml times unquoted, so quote them after each collect
- mode 2026-12-15T10:16:17Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/84e3f330-05ac-4e9c-9be7-9730c76cf74d.jsonl: continue full autopilot (handover 2026-12-15T10:15:45Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-15 (switch-on)`
- consultant: B pi openai/gpt-6.3-astra high, door-created
- signposts: A — original in issues/chart/label-period-coverage (forks/signposts.md)
- route: lifecycle
- handed off: framework/publish-repo-guard (issues/open/release-workflow-guard, sources Tamdoma/tamdoma-framework#1067), 2026-12-15T10:19:53Z
- consultant: B restarted on chart entry (t6dr to t6dt) for the leaf review, no drops
- recorded only: seed 1067 full match, owned by the leaf; seeds 1066, 1068, 1069 and 1070 belong to other work; flaky tests outside this chart
- closed: none
- friction: none
- usage: chart release-workflow-guard - operator wait 3.6 min, operator turns 1; A=11570 (subagents 0), B=2110 (subagents unmeasured) output (USAGE.md)

## Left open

- none

Handed off 2026-12-15
