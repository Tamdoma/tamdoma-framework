# Intake: completion-evidence-gate

## Scope

Phase completion and replay evidence (recheck-completion, effort-evidence, hook-state-tracking): two reports where finished phases can never advance.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#303
- GitHub: Tamdoma/tamdoma-framework#305
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#303

# recheck-completion refuses pre-update records whose worker ran a background Bash, even after it completed, so the #295 phase can never close

Source: Tamdoma/tamdoma-framework#303
URL: https://github.com/Tamdoma/tamdoma-framework/issues/303

Unverified intake.

## Observation
A `content-review` record completed as a killed run under #295 (forked `write-review-copy`, satellite route) can no longer be replayed after updating to release 2b0ad8e45457ba5224cc7efc555d29a84f352805, which carries the #295 fix.

- `bun .claude/workflow/scripts/advance-phase.ts --from content-review` refuses: `failed record .spec/workspaces/seo/orchestrator/handoffs/20261017T140000__content-review.json for phase content-review is neither superseded nor accepted; recheck with bun .claude/hooks/scripts/recheck-completion.ts --step content-review --session <id> --window <handoff> --opened_at <ms>`
- Running that exact recheck command returns: `recheck-completion: unresolved: recorded launches still open: Bash background task toolu_01RRUtgKdpRzyagN5DYrbZRq`
- The worker transcript shows that background Bash finished. A `<task-notification>` with that `<tool-use-id>` and `<status>completed</status>` ("completed (exit code 0)") reached the worker, which then wrote its log (result DONE, coverage complete) and ended on a successful `SubagentHandback`.

`inspectWorkerTranscript` in `.claude/hooks/infrastructure/effort-evidence.ts` counts every `run_in_background` Bash (and Agent) tool_use as an open launch and never looks for its completion notice. `legacyTerminalEvidence` in `.claude/hooks/scripts/recheck-completion.ts` rejects any launch, so a pre-ledger record whose worker ever used a background command can never be replayed. Before the update, this same recheck was the documented way out of #295.

## Location
`.claude/hooks/scripts/recheck-completion.ts` (`legacyTerminalEvidence`), `.claude/hooks/infrastructure/effort-evidence.ts` (`inspectWorkerTranscript`), `advance-phase.ts` refusal hint. Blueprint `satellite-network-v2`, phase `content-review`.

## Reproduction
1. Before the #295 fix, run a forked skill whose worker launches a `run_in_background` Bash, waits for its completion notice, writes its log and hands back. The record is completed as a killed run (#295).
2. Update the framework to a release that carries the #295 fix.
3. Run the `recheck-completion.ts` command printed by `advance-phase.ts`.

Frequency: every time for this record.

## Expected behavior
A background launch whose completed task notification is in the worker transcript is treated as closed, so a pre-update record that really ended on a successful handback replays and the phase advances. Otherwise the refusal should not point at a command that cannot succeed.

## Urgency
The phase cannot advance by any supported path. The only alternative is rerunning the whole phase (a full review of 284 pages). Known workaround: a local patch to `inspectWorkerTranscript` that skips background Bash launches whose `<status>completed</status>` notification appears in the same worker's transcript.

## Source: Tamdoma/tamdoma-framework#305

# Auto-mode phase never advances when Claude Code does not offer SubagentHandback to the forked worker (missing handback in auto mode)

Source: Tamdoma/tamdoma-framework#305
URL: https://github.com/Tamdoma/tamdoma-framework/issues/305

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In auto mode, phase `foundation-init` (blueprint `seo/satellite-network-v2`, skill `arch-plan-satellite-network`, `context: fork`) never advances.

- The worker finished DONE twice:
  - handoffs `.spec/workspaces/seo/orchestrator/handoffs/20261019T000000__foundation-init.json` and `20261019T010000__foundation-init.json`
  - logs `.spec/workspaces/seo/logs/architecture/arch-plan-satellite-network/2026-10-19-foundation-init.md` and `2026-10-19-foundation-init-rerun.md`
- `bun .claude/hooks/scripts/recheck-completion.ts --step foundation-init` returns `unresolved: missing handback in auto mode (CLAUDE_CODE_SENDMESSAGE_HANDBACK)`. The `--session/--window/--opened_at` replay for the rerun returns the same.
- Both worker transcripts end on a plain `end_turn` text reply. They contain no `SubagentHandback` call and no "Your final report is delivered through SubagentHandback" instruction, so Claude Code never offered the tool to these workers.
- Setting `CLAUDE_CODE_SENDMESSAGE_HANDBACK=1` in `.claude/settings.local.json` `env` and restarting did not change it.
- Comparison: on the same machine, same Claude Code 2.1.303, same skill and same Skill-tool launch (agentType `general-purpose`, requestShape `background`, requestNonInteractive `true`), a worker in a different consumer repo was offered the tool and ended on `SubagentHandback`.

Platform: Linux. Not Windows-related.

## Location

Blueprint phase completion in auto mode: `.claude/hooks/infrastructure/hook-state-tracking.ts` `evaluateAgentStopBefore`, `.claude/hooks/posttool/lifecycle-posttool.ts`, `.claude/hooks/scripts/recheck-completion.ts`. Framework release 2b0ad8e45 (latest `tamdomasource/release`).

## Reproduction

1. Run Claude Code 2.1.303 in auto mode.
2. Dispatch a `context: fork` skill phase (here `arch-plan-satellite-network`, route init) through the Skill tool.
3. When the worker is not offered `SubagentHandback`, it ends on `end_turn` text, and the phase does not advance.

Frequency: 2 of 2 runs in this repo. It happens only on runs where Claude Code does not offer the tool, which varies between runs.

## Expected behavior

A worker that Claude Code never offered `SubagentHandback` to, and that finished with a DONE log, can complete its phase in auto mode. Otherwise the refusal should not point at a check that cannot pass for that run.

## Urgency

Every auto-mode phase advance is blocked whenever the tool is not offered, and no supported path recovers the run.

Workaround: leave auto mode and rerun the phase with a new log path. The original handoff is then refused by `log-collision`, so a new handoff file is needed.

## Suspected cause

`evaluateAgentStopBefore` in `.claude/hooks/infrastructure/hook-state-tracking.ts` (~line 1189) adds `missing-handback` whenever `stop.permission_mode === 'auto'` and `entry.handback` is undefined. `entry.handback` is only recorded by `.claude/hooks/posttool/lifecycle-posttool.ts`, on a successful `SubagentHandback` call. `recheck-completion.ts` likewise requires the transcript to end on a handback. So the framework assumes every auto-mode worker is offered `SubagentHandback`.

Claude Code 2.1.303 does not guarantee that. In the installed binary (strings inspection, not source), the offer requires all of these:
- permission mode `auto`
- `CLAUDE_CODE_SENDMESSAGE_HANDBACK`, or the feature flag `tengu_lively_waffle` when the env var is unset
- per-spawn conditions: handback opt-in (off for conversation forks), not `useExactTools`, no required structured output

It also has an explicit path that tells the worker "SubagentHandback is not available in this run ... Write your final report as plain text". Which condition failed for these two runs was not established.

- Whose view: agent.
- Files read: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/posttool/lifecycle-posttool.ts`, `.claude/hooks/scripts/recheck-completion.ts`, `.claude/settings.json` (PostToolUse matcher `SubagentHandback`), and the worker transcripts and meta files. These are the consumer's installed copies of release 2b0ad8e45, not the destination source.
- Not inspected: Claude Code source and the server-side flag value per session. Evidence that the tool was offered in these runs would disprove this.
- Related reports, from searching Tamdoma/tamdoma-framework with `--state all`, author `@me` since 2026-10-17 with limit 30, and keyword `SubagentHandback` with limit 10:
  - Tamdoma/tamdoma-framework#303 involves the same completion-replay gate, but its worker did call `SubagentHandback`. Its block comes from background Bash launches.
  - Tamdoma/tamdoma-framework#295 (closed) involves the fork completion lifecycle, but its worker also called `SubagentHandback`.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Grounded at framework c71f316ec on 2026-10-19 by A, with the shared opening map [map-merged](../satellite-audit-blockers/slots/map-merged.md) section C4 and [B's rebuttal](../satellite-audit-blockers/slots/map-rebuttal-B.md) R2.

- Both reports confirmed in code (A,B). #303: `inspectWorkerTranscript` (`.claude/hooks/infrastructure/effort-evidence.ts`) lists every `run_in_background` Bash and Agent tool_use as a launch and never reads a completion notice; `legacyTerminalEvidence` (`.claude/hooks/scripts/recheck-completion.ts`) refuses any launch. #305: `evaluateAgentStopBefore` (`.claude/hooks/infrastructure/hook-state-tracking.ts`) adds `missing-handback` whenever `permission_mode` is `auto` and no handback is recorded; `replaySuspended` and `legacyTerminalEvidence` reuse that rule, so the printed recheck cannot pass.
- The exclusion of background launches from legacy replay is the prior chart's pick, taken under autopilot after probe p12 showed a fork's handback succeeding before its resumed Agent child stopped (`issues/chart/dispatch-records/forks/terminal-evidence.md`, Leaf review amendments R1). A separate lock says the operator decides every change to what blocks (same file, Carries). Both stand (B R2).
- Host completion notice (A, better-than-training, recorded probe p10, `issues/chart/dispatch-records/probes/transcripts/p10-fork-a9d813455d4e72a30.jsonl.gz` line 26, Claude Code 2.1.302): a background Bash completion reaches the worker as a `user` entry with `isMeta: true`, `origin: {kind: task-notification, producer: session-task}`, the worker's `agentId`, and a `<task-notification>` body carrying `<tool-use-id>` equal to the launch's tool_use id and `<status>completed</status>`. The 2.1.303 binary's notice template lists statuses `completed|failed|killed|blocked`.
- Host handback offer (A, better-than-training, 2.1.303 binary strings and recorded probes p6, p10, p12): when the host offers SubagentHandback it writes an `isMeta` user entry beginning `<system-reminder>\nYour final report is delivered through SubagentHandback` into the worker transcript (p6 line 27, p10 line 28, p12 line 27), beside a `deferred_tools_delta` attachment adding the tool. A withdrawn offer is a later entry beginning `<system-reminder>\nSubagentHandback is not available in this run`. The host's own scanner `eIs` reads the latest of these two markers to decide the offer state. The default-mode fork p11 carries neither. An offered worker that stops without handing back is re-prompted with `[handback-send-enforce]` at most 3 times (p6 row 16 then 17), so in an offered run a stop without a handback is not terminal.
- The #305 consumer transcripts were not inspected: reading the Sun Aesthetic Clinic folder was refused by the session's auto-mode classifier. No recording of an auto-mode fork that was not offered handback exists in the probe set.
- `advance-phase.ts` `replayHint` prints the recheck command for every failed or deferred record, including records the replay can never resolve (A).
