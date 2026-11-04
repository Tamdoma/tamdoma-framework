# Intake: stale-dispatch-close

## Scope

Destination framework. recheck-completion can close (a) a forked batch whose receipt and SubagentStop were both lost (#533) and (b) a dispatch whose worker and shells died with a Claude Code session restart (#534).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#533
- GitHub: Tamdoma/tamdoma-framework#534
- Operator: door pane t5 (herdr-app session infra), 2026-11-03T12:45Z, autopilot switch-on

## Source: Tamdoma/tamdoma-framework#533

# After #522, a forked batch that lost both its PostToolUse:Skill receipt and its SubagentStop has no ledger stop, so recheck-completion falls to the legacy rule and refuses its end_turn reply as "does not end on its own successful handback"

Source: Tamdoma/tamdoma-framework#533
URL: https://github.com/Tamdoma/tamdoma-framework/issues/533

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

After updating to release 047c522 (which closed #522 as "delivered by lost-receipt-replay"), recheck-completion still cannot complete the forked batch from #522.

```
bun .claude/hooks/scripts/recheck-completion.ts --step network-rendered-review --session 6f5894bd-7a15-41a6-b03f-6a55f1bc72ba --window seo/satellite-network/sun-aesthetic-2026-q4/08-review/handoffs/rendered-review-r11-b2.json --opened_at 1793369613864
recheck-completion: unresolved: worker transcript does not end on its own successful handback
```

State of this attempt:
- `skill_dispatches[<b2 window>]` has a tool_use_id (toolu_01UnkenLBRC5iUDjcsfw2uAp) but no agent_id, claim or completed_at. The PostToolUse:Skill receipt was lost to the hook-state lock timeout (#522).
- The caller transcript holds the forked receipt: `Skill "test-rendered-satellite-batch" completed (forked execution). Result: DONE Log: .../2026-10-30-rendered-review-r11-b2.md`.
- The worker's SubagentStop was also lost. The last line of the worker transcript (subagents/agent-a30da0d3a5fea3819.jsonl) is a `hook_cancelled` attachment: hookEvent SubagentStop, durationMs 9465, timedOut true, timeoutMs 8000.
- `agent_lifecycle` has no entry for a30da0d3a5fea3819, and `pending_skill_stops` holds nothing for it.
- The worker transcript has no SubagentHandback call (0 matches). It was not offered one. Its last real entry is an assistant `stop_reason: end_turn` text reply, `DONE` plus the log path. The log is written and valid.

## Location

`.claude/hooks/scripts/recheck-completion.ts`, `replayForkAttempt` (~line 610) and `legacyTerminalEvidence` (~line 432). network-rendered-review in satellite-network-v2.

## Reproduction

1. A forked Skill batch runs while hook-state lock contention is high (three forked batches stopping close together, `.hook-state.json` ~9.8 MB).
2. Both the PostToolUse:Skill receipt write and the worker's SubagentStop hook are lost (lock timeout and an 8 s hook timeout).
3. Run recheck-completion on the attempt.

Seen once (r11 b2). Its sibling b1 replayed fine after #513.

## Expected behavior

Not provided.

## Urgency

The network is blocked at network-rendered-review before network-review-verify and the human gate. advance-phase refuses with "missing unit outputs: network-variety". There is no workaround inside the workflow, and hook state may not be hand-edited.

## Suspected cause

Agent's view. `replayForkAttempt` recovers the agent id from the caller's forked receipt. `hasLedger` is false because the SubagentStop never reached `agent_lifecycle`, so it calls `legacyTerminalEvidence`. That function accepts only `inspection.handbackMessage !== null`, meaning a SubagentHandback call. It ignores `inspection.terminal`, which `inspectWorkerTranscript` already computes and which accepts an end_turn final reply and skips trailing hook attachments. A forked batch worker that was never offered a handback therefore can never pass the legacy route. The lost-receipt-replay tests (`.claude/hooks/tests/lost-receipt-replay.test.ts`) all seed a terminal ledger stop, so the both-hooks-lost case is not covered. The main condition is the legacy rule's handback-only check. The contributing condition is hook-state lock contention losing two hook writes for one worker.

Files read: `.claude/hooks/scripts/recheck-completion.ts` (lines 240-300, 360-460, 600-720), `.claude/hooks/infrastructure/effort-evidence.ts` (`inspectWorkerTranscript`, lines 500-600), `.claude/hooks/tests/lost-receipt-replay.test.ts` (header, worker transcript fixture). These are the installed framework copy at release 047c522.

Not inspected: `recoverForkedReceipt` internals, and whether the completer's effort rebuild would also refuse this transcript.

Related reports:
- Tamdoma/tamdoma-framework#522: the same attempt. Its fix needs a ledger stop that does not exist here.
- Tamdoma/tamdoma-framework#424: the same handback-only rule, fixed for the pruned-child route, not for `legacyTerminalEvidence`.
- Tamdoma/tamdoma-framework#513: the lock-timeout origin.
- Tamdoma/tamdoma-framework#305: forked workers not offered SubagentHandback.

Searched Tamdoma/tamdoma-framework, all states: author @me created since 2026-11-01 (limit 20), "legacyTerminalEvidence" (limit 10), "recheck-completion handback" (limit 10).

## Source: Tamdoma/tamdoma-framework#534

# After a Claude Code session restart, a network-build dispatch killed mid-run stays open forever: recheck-completion says its background shell is still running and TaskStop finds no task

Source: Tamdoma/tamdoma-framework#534
URL: https://github.com/Tamdoma/tamdoma-framework/issues/534

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-greenwich-ct-2026-11`, observed 2026-11-03.

1. A forked `dev-render-satellite` network-build dispatch (handoff `.spec/workspaces/seo/orchestrator/handoffs/2026-11-02-network-build-sbb-greenwich-ct-2026-11-r4.json`, worker `a02fe85d105cd19f9`) launched `run-sites.ts` in a background shell and stopped with "The render run is still going in the background" (a suspended stop).
2. The Claude Code session then ended and was restarted. The build died partway: the ledger's last entry is `site-render site-4 completed` at 2026-11-02T21:03:22Z, with no `08-audit site-4` entry and no log at `outputs.log_path`. No `run-sites`, `render-sites` or headless Chrome process exists.
3. The record cannot be closed:
   - `recheck-completion.ts --step network-build --session 811ac57f-… --window <r4 handoff> --opened_at 1793653175395` prints `unresolved: background shell bwyw9vm06 still running`.
   - `stop-excluded-worker.ts a02fe85d105cd19f9 --force` exits 3 with "still running, issue TaskStop".
   - Harness `TaskStop a02fe85d105cd19f9` returns `No task found`.
   - `enter-blueprint.ts … --at network-build` refuses with `Unfinished blueprint-mode records remain open: …-r4.json`.
   - Re-dispatching the r4 handoff is refused with `has an unfinished dispatch record`.

A new r5 handoff was admitted in the same phase and is running. Whether `advance-phase` will close the phase with the r4 record still open was not yet known when this was filed.

## Location

- `.claude/hooks/infrastructure/hook-state-tracking.ts:1664-1670` (`shell-running` comes from the stop event's recorded `background_tasks` status)
- `.claude/hooks/scripts/recheck-completion.ts:454`
- `.claude/workflow/scripts/stop-excluded-worker.ts`
- Workflow: satellite-network-v2 `network-build`, framework release `047c52241a74d8b79293160460a2a2f3998854d7`

## Reproduction

Dispatch network-build, let the worker suspend while its background `run-sites.ts` runs, then end the Claude Code session before the build finishes. Restart and try to recheck, stop or re-enter. Seen once.

## Expected behavior

A dispatch whose worker and shells no longer exist after a session restart can be closed as killed (or superseded by a new dispatch) through a sanctioned command, so the phase can be re-entered or advanced.

## Urgency

Blocks `enter-blueprint` for the network and may block `advance-phase` from network-build. Workaround: none confirmed. A new handoff in the same phase was admitted.

## Suspected cause

Supported hypothesis: liveness of a launched shell is judged only from the `background_tasks` snapshot stored on the worker's last stop event (`status: "running"`), and nothing re-checks it against the harness or the process table after a session restart. `stop-excluded-worker.ts` requires a TaskStop attestation the harness can no longer give, because the task belonged to the previous session.
Whose view: agent.
Files read: `recheck-completion.ts:425-470`, `hook-state-tracking.ts:1630-1675`, `hook-state-core.ts:496-516`, `stop-excluded-worker.ts` header, the r4 `skill_dispatches` record in `.spec/workspaces/seo/orchestrator/.hook-state.json`. Consumer repo's vendored copies from the release above, not the destination source.
Not inspected: whether `advance-phase` ignores a record superseded by a later admitted dispatch in the same phase.
Related reports: Tamdoma/tamdoma-framework#514 (closed: same `shell-running` dead end after a successful build that handed back; here the worker never handed back because the session ended), #522 (closed: forked completion lost the hook-state lock). Searched Tamdoma/tamdoma-framework, states all, own reports since 2026-11-01 (limit 20) and queries "background shell still running", "recheck-completion shell", "session restart dispatch" (limit 5).

## Source: operator door pane t5 2026-11-03T12:45Z

I've pulled the latest batch of issues. Spawn slot b (codex) and slot c (pi) consultants,  according to the new herdr-app issue (using you in the new environment), consolidate all of them and then chart them all out. Autopilot mode.

Mid-turn, same pane: Read ~/.config/herdr-app/AGENTS.md <- this is the new herdr-app instructions file.

## Agent findings

