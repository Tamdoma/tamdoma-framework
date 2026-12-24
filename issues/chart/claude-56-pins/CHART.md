# Chart: claude-56-pins

## Destination

Every framework skill, batch slot, new-skill template and recording driver that ran on Opus 5.5 or Sonnet 5.5 runs on Opus 5.6 or Sonnet 5.6 at the same effort. Recordings and test records of 5.5 runs still say 5.5.

Route: direct
Checked: 2026-12-24T16:37:05Z framework@651bbe02ac95a318a4620e4c9626aec9efa8efa0

## Forks taken

- [signposts](forks/signposts.md): A's picks under full autopilot
- [scope](forks/scope.md): move live pins, keep evidence, keep efforts (A)

## Open forks

- none

## Fog

- none

## Off route

- Re-recording the 5.5 sessions on 5.6: paid, and no test needs it.
- Re-tuning efforts for 5.6: the operator asked for a version swap only. Reopen evidence: a skill's output gets worse on 5.6 at its pinned effort.
- Haiku 5.5 and Fable 5.2 pins: not named by the operator, and both are current.
- Older IDs (agents/_template claude-opus-4-8, run-gate-receipts-live.ts claude-sonnet-4-5): not 5.5.
- Main red on Bun 1.5.0: owned by Tamdoma/tamdoma-framework#1091. It blocks landing, not the build.
- Walk tests time out under load: https://github.com/Tamdoma/tamdoma-framework/issues/1102
- The named rerun skips walk tests: https://github.com/Tamdoma/tamdoma-framework/issues/1101

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-24T16:37:05Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1f295117-af46-4636-affb-a5992fe2032e.jsonl: on full autopilot; handed the operator note 2026-12-24 (claude-56-pins); consultants none named

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator door message 2026-12-24`
- consultant: none named; t71t (pi openai/gpt-6.3-astra high, door-created 2026-12-21) serves only as the direct route's reviewer B
- signposts: A, original in this chart's forks/signposts.md
- route: direct, by the operator's own words, which win over the door's default of lifecycle under autopilot
- wait, cleared 2026-12-24T17:25:47Z: main red #1091. The operator chose to approve Bun 1.5.0 (../bun-1-5-0-runtimes), landed as e9ecb91bad.
- 2026-12-24T16:57:31Z: B passed head 3bfde62242. Land run 20673bba-091e-4711-ba44-de50b03a9926 went red on two walk timeouts (#1102), not on #1091: it stopped before the core stage that #1091 breaks. The named rerun could not start (#1101). The walk retry is green. The leaf waits in check.fix, because a new land run would still meet #1091.

## Direct attempt

- slug: move-pins-to-56
- landed SHA: 1da656e337aed9cda69667174146639e11b2b91b
- trigger: none

## Left open

- Output quality on 5.6 is not measured. Opus 5.6 needs 30-day data retention on the account.
- #1101 and #1102 are open.

Closed 2026-12-24
