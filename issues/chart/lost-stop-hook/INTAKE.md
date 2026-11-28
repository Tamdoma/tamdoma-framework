# Intake: lost-stop-hook

## Scope

Destination: framework (registered key `framework`). Grouping 2026-11-24 (A, after B G1 and C G in issues/chart/satellite-batch-state/slots/signposts-{B,C}.md moved #865 into its own chart): #865. Goal: A forked worker that finished and wrote its log can be closed after its stop hook is lost.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#865
- Operator: door message 2026-11-24 "We'll chart them" (the seeds #864-#871 listed by A), then "Ok, I'm back, do it." and "and restart the two consultants in this tab. The panes are still there."

## Source: Tamdoma/tamdoma-framework#865

# recheck-completion refuses "no recorded stop" for a finished forked batch whose SubagentStop hook hit the 8 s timeout, when the ledger holds only its start

Source: Tamdoma/tamdoma-framework#865
URL: https://github.com/Tamdoma/tamdoma-framework/issues/865

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

Rendered review r8 batch b1 finished with a DONE log and all 10 `site-review.json` files written. Its SubagentStop hook was cancelled; the worker transcript records `hook_cancelled`, hookEvent SubagentStop, durationMs 8831, timedOut true, timeoutMs 8000 (2026-11-23T16:20:11Z). The machine was under heavy load from another project's test run. The agent ledger held one event, `start`. No unit outcomes were recorded for b1, while b2 closed normally.

Then:
- `advance-phase.ts --from network-rendered-review` refused: `manifest coverage incomplete ... missing unit outputs: site-1 ... site-10`.
- Re-dispatching the same handoff was blocked `log-collision`.
- The batch was re-run under a new handoff id and passed. `advance-phase` still refused on the first attempt's unfinished record.
- `recheck-completion.ts --step network-rendered-review --session ... --window ...rendered-review-r8-b1.json --opened_at 1795450574627` printed `unresolved: no recorded stop for agent a04e93e1c6f79d4da`.

## Location

`.claude/hooks/scripts/recheck-completion.ts` (line 312 on main), `.claude/hooks/posttool/subagentstop-skill.ts`, `.claude/settings.json` (SubagentStop timeout 8). Phase `network-rendered-review`.

## Reproduction

1. Let a forked batch write its DONE log and outputs.
2. Make its SubagentStop hook exceed 8 s so it is cancelled after the start event is in the ledger.
3. Run advance-phase, then recheck-completion.

Frequency: once, under load average about 80.

## Expected behavior

A worker that finished and wrote its log can be closed after its stop hook is lost.

## Urgency

High when it happens: the phase cannot close by the printed recheck command. Workaround found: send the finished agent a message asking it to repeat its final line with no work; the resumed agent's second SubagentStop succeeded and the attempt closed. A full second review batch was also spent.

## Suspected cause

Supported hypothesis: the 8 s SubagentStop timeout loses the stop event, and the recheck re-judge treats a ledger that has a start but no stop as still running and refuses, without falling back to the worker transcript's terminal reply. #533 covered the case with no ledger entry at all. The refusal is intended for a worker that may still run (`lost-receipt-replay.test.ts` asserts it), so the start-only case after a cancelled stop hook is uncovered. Main's later taskstop change needs a taskstop evidence record, which this attempt would not have.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `.claude/hooks/scripts/recheck-completion.ts` (header and main diff), `.claude/settings.json`, the worker transcript attachments, the agent ledger events, `.claude/workflow/scripts/stop-excluded-worker.ts` header.

Not inspected or would disprove: the stop re-judge body beyond line 312; whether `stop-excluded-worker.ts` would have closed it.

Related reports: Tamdoma/tamdoma-framework#533 (closed, no ledger entry), Tamdoma/tamdoma-framework#513 (closed, children lost stops to the lock timeout), Tamdoma/tamdoma-framework#488 (closed, gates inside the 8 s stop hook). Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: operator door message 2026-11-24 (signposts reply, switch-on)

1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip

## Agent findings

- B G1 and C G: the mechanism is the stop ledger (`recheck-completion.ts`, `subagentstop-skill.ts`, `.claude/settings.json` SubagentStop timeout 8), shared by every forked skill; B names earlier reports #488, #513, #533 and the open walk-stop-truth epic; C: walk-stop-truth covers running shells and missing logs, not timed-out stop hooks (signposts-{B,C}.md in issues/chart/satellite-batch-state/slots/).
