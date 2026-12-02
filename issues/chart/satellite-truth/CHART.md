# Chart: satellite-truth

## Destination

No satellite citation, dilutor or page link points at a ranked provider's or the client's site or subdomain (#998, #999); a stale audit is refused when the config omits the TTL (#990); a replay whose fetch trap never armed fails (#994). Three standalone issues in framework: provider-site-links, audit-ttl-default, armed-fetch-trap.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): copy of issue-loops original
- [satellite truth](forks/satellite-truth.md): A's picks Q1a Q2a Q3a Q4a

## Open forks

none

## Fog

## Off route

- Platform-host rule, excluded-provider domains, and folding the other client-host matchers (`verify-network.ts` `isClientDomain`, `link-payload-core.ts` `isClientHost`, `audit-core.ts` QA attribution): no report (signpost 1a).
- Other optional-with-default config fields read raw, such as `lighthouse_sample_size_per_site || 0` against a schema default of 5 and `lighthouse_floors || {}` in `audit-core.ts` (B, C): recorded for the operator, no report (signpost 1a).
- Bun scripts started inside `claude -p` sessions of the live replay are not trapped (sessions never carry the preload); outside #994, recorded only.

## Pending steps

none

## Mode record

- mode 2026-12-02T07:51:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dbd944d8-af12-4111-8975-82cf0531a5bc.jsonl: on full autopilot; handed all unowned pulled seeds (#957-#1001, consolidated into category charts by the map); consultants B (agy gemini-4-neon-high, high), C (pi opencode/claude-fable-5-2, medium)

- handover 2026-12-02T08:20:22Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/door-reset.log: handed satellite-walk-gates, blepsis-browser-owner, test-isolation, satellite-truth, small-truths; consultants B t4qn (agy gemini-4-neon-high high), C t4qq (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw); this overrides the default no-akrogon-next rule. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dbd944d8-af12-4111-8975-82cf0531a5bc.jsonl
- handover 2026-12-02T08:47:04Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/door-reset.log: handed blepsis-browser-owner, test-isolation, satellite-truth, small-truths; consultants B t4qw (agy gemini-4-neon-high high), C t4qx (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw); this overrides the default no-akrogon-next rule. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1aba472b-3236-4750-a83d-0d33861b0865.jsonl
- handover 2026-12-02T09:18:59Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/door-reset.log: handed test-isolation, satellite-truth, small-truths, blepsis-browser-owner (waiting: N10 and blepsis/close-tab landed); consultants B t4r1 (agy gemini-4-neon-high high), C t4r2 (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: (1) operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw). (2) operator 2026-12-02 door messages during the blepsis-browser-owner probes (scope: every chart of this session and every leaf test the session writes), verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce.jsonl
- handover 2026-12-02T09:53:36Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/door-reset.log: handed satellite-truth, small-truths, blepsis-browser-owner (waiting: N10 and blepsis/close-tab landed); consultants B t4r5 (agy gemini-4-neon-high high), C t4r6 (claude claude-fable-5-2 medium); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md; instructions: (1) operator 2026-12-02 door message 2 (scope: every chart of this session), verbatim "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework)." A's reading: after each chart's handoff run akrogon next at the registered root and hc send a notice to w-framework (t1xw). (2) operator 2026-12-02 door messages during the blepsis-browser-owner probes (scope: every chart of this session and every leaf test the session writes), verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window. Shared map and carried slot positions: issue-loops/CHART.md `## Map`. A t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f35e4ea9-2886-45d3-8e68-e38d40ccf1ae.jsonl
- mode 2026-12-02T09:54:15Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8f8052f2-79d2-4b9b-a3c4-3777d79f90f7.jsonl: continue full autopilot (handover 2026-12-02T09:53:36Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-12-02 message 2`
- signposts: A — original in issues/chart/issue-loops/forks/signposts.md
- consultant: restarted at chart entry 2026-12-02; B t4r9 (agy gemini-4-neon-high high), C t4rb (claude claude-fable-5-2 medium)
- picks: satellite-truth Q1a Q2a Q3a Q4a, A's, with final-shape corrections (forks/satellite-truth.md)

## Left open

- none

Handed off 2026-12-02
