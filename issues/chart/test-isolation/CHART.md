# Chart: test-isolation

## Destination

An ad-hoc multi-file bun test run gives the same result in any file order (#997, #974, #988); the step-commit forced-git-failure test holds when TMPDIR is inside a worktree (#984); createFixtureRoot callers do not strand roots (#987).

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): copy of issue-loops original
- [test-isolation](forks/test-isolation.md): A's picks Q1c Q2b Q3a Q4a

## Open forks

none

## Fog

## Off route

## Pending steps

none

## Mode record

- mode 2026-12-02T07:51:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dbd944d8-af12-4111-8975-82cf0531a5bc.jsonl: on full autopilot; handed all unowned pulled seeds (#957-#1001, consolidated into category charts by the map); consultants B (agy gemini-4-neon-high, high), C (pi opencode/claude-fable-5-2, medium)

- handover 2026-12-02T08:20:22Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/door-reset.log: handed satellite-walk-gates, blepsis-browser-owner, test-isolation, satellite-truth, small-truths; consultants B t4qn (agy gemini-4-neon-high high), C t4qq (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw); this overrides the default no-akrogon-next rule. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dbd944d8-af12-4111-8975-82cf0531a5bc.jsonl
- handover 2026-12-02T08:47:04Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/door-reset.log: handed blepsis-browser-owner, test-isolation, satellite-truth, small-truths; consultants B t4qw (agy gemini-4-neon-high high), C t4qx (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw); this overrides the default no-akrogon-next rule. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1aba472b-3236-4750-a83d-0d33861b0865.jsonl
- handover 2026-12-02T09:18:59Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/door-reset.log: handed test-isolation, satellite-truth, small-truths, blepsis-browser-owner (waiting: N10 and blepsis/close-tab landed); consultants B t4r1 (agy gemini-4-neon-high high), C t4r2 (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: (1) operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw). (2) operator 2026-12-02 door messages during the blepsis-browser-owner probes (scope: every chart of this session and every leaf test the session writes), verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce.jsonl
- mode 2026-12-02T09:19:56Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f35e4ea9-2886-45d3-8e68-e38d40ccf1ae.jsonl: continue full autopilot (handover 2026-12-02T09:18:59Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-12-02 message 2`
- signposts: A — original in issues/chart/issue-loops/forks/signposts.md
- consultant: restarted at chart entry 2026-12-02; B t4r5 (agy gemini-4-neon-high high), C t4r6 (claude claude-fable-5-2 medium)
- handoff review (A): issues/open/test-isolation/test-run-isolation, one standalone issue, one leaf, repo framework, lifecycle; sources #997 #974 #988 #984 #987; no seats block, grants, paid launches or live-run criteria; usage `chart test-isolation - operator wait 32.6 min, operator turns 1; A=65894, C=64922, B=unmeasured output` (outcome partial); answer: go
- seed match: Tamdoma/tamdoma-framework#723 (bare `bun test` path read as a name filter) is a different outcome, recorded only
- closed: none
- usage at handoff: `chart test-isolation - operator wait 33.1 min, operator turns 1; A=68544, C=64922, B=unmeasured output` (outcome partial)

## Left open

- none

Handed off 2026-12-02
