# Chart: update-dropped-paths

## Destination

After `framework:update` on a consumer that started from a main clone, every HEAD path under a framework-reserved dev root is shown under `remove:` in `--check` and removed by the apply, whether never shipped or shipped with other bytes, and `bun run hooks:typecheck` passes on the updated consumer. The reserved roots are one constant owned beside run-factory-update.ts and spread into RELEASE_DROPS. Consumer directories (`issues`, `learnings`, `.spec`) and glob-only names (`**/*.test.*`) stay outside it. Paths outside the reserved roots keep today's #255 behaviour. Cause: planUpdate's retired loop (run-factory-update.ts:488-505) ignores the drop list (merged map slots/merged/map.md).

Route: lifecycle

## Forks taken

- [removal-set](forks/removal-set.md): O1, reserved literal roots in one constant beside the updater, removed in full after --check shows them, docs line beside getting-started.md:67 (A's pick).

## Open forks

none

## Fog

none

## Off route

- Flaky `cheap release build drops the scoreboard folder` (akrogon flaky, 2026-12-06): release-build test, not reached by this trigger, recorded only.
- tsconfig.hooks.json `.claude/scoreboard/**/*.ts` include: the clean release passes with it (B's replay), not needed.
- `.github/workflows/release-branch.yml` kept in main-clone consumers, push trigger without a repository guard: different mechanism, filed https://github.com/Tamdoma/tamdoma-framework/issues/1067. Last operation: created https://github.com/Tamdoma/tamdoma-framework/issues/1067 / Next: none intake submitted.
- Glob-only test names: never removed by name; shipped exact matches already go through shipped identity.

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-14T18:29:32Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`; signposts: A); handed update-dropped-paths (#1065), emdash-listing-links (#1064); consultants B door-created pi openai/gpt-6.3-astra high (not yet started)
- mode 2026-12-14T18:36:25Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl: handover 2026-12-14T18:36:25Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-dropped-paths/door-reset.log: handed update-dropped-paths (next, signposts boundary; map by fresh A), emdash-listing-links; consultants B t69q fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created, every turn collected, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-dropped-paths/forks/signposts.md; instructions operator, this door 2026-12-14, scope both handed charts, verbatim in each INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`: "yes, chart both, full autopilot. Slot b: pi gpt astra 6.3 high effort. Akrogon next when you're done with each chart."; operator, same door 2026-12-14, scope every chart: "ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent." (watcher w-framework t1xw: after each handoff run `akrogon next`, then `hc send t1xw`); operator, earlier door 2026-12-12, scope every chart: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."; operator, earlier door 2026-12-10, scope every chart: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: the signposts research (slots/signposts-research-B.md) covers both charts and serves as map input: #1065 never-shipped dev paths are kept silently by `planUpdate`'s retired loop (run-factory-update.ts) while getting-started.md installs by cloning main; #1064 loses names, links, groups and featured lines in the in-memory EmDash conversion (B E2); exchange.ts writes seats.yaml in flow style with unquoted timestamps, so rewrite it with ISO strings after each collect; flaky `cheap release build drops the scoreboard folder` (akrogon flaky, 2026-12-06) touches #1065's area; #1065 arrived with the 2026-12-14 pull, nothing else outside the two charts
- mode 2026-12-14T18:37:07Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7b20ad9d-74d4-4506-8e68-bdf81c677086.jsonl: continue full autopilot (handover 2026-12-14T18:36:25Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`
- consultant: B pi openai/gpt-6.3-astra high, door-created
- signposts: A — original in issues/chart/update-dropped-paths (forks/signposts.md)
- route: lifecycle
- handed off: framework issues/open/update-dropped-paths/reserved-dev-paths (sources Tamdoma/tamdoma-framework#1065)
- consultant: B restarted fresh for leaf review 1 (t69q -> t69s), 9 findings, all fixed (slots/merged/leaf-review-1.md)
- recorded only: flaky `cheap release build drops the scoreboard folder` (release-build test, outside this outcome)
- closed: none
- filed: https://github.com/Tamdoma/tamdoma-framework/issues/1067 (release workflow without a repository guard, different mechanism)
- usage: chart update-dropped-paths - operator wait 22.5 min, operator turns 2; A=56483 (subagents 0), B=32209 (subagents unmeasured) output (USAGE.md)

## Left open

- none

Handed off 2026-12-14
