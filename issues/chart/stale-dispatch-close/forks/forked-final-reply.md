# Forked final reply (#533)

## Question

Q1. When a forked Skill attempt has no ledger stop (receipt and SubagentStop both lost) and no SubagentHandback call, what evidence lets recheck-completion close it?

### Carries

- Lock: issues/chart/lost-completion-replay/ (receipt recovery, one checked write).
- Lock: issues/chart/satellite-walk-unblock/forks/dispatch-close.md (trailing hook attachments ignored; later terminal stop supersedes a suspended snapshot).

## Findings

- Mechanism holds on main 7720675756 (A,B,C): `legacyTerminalEvidence` (.claude/hooks/scripts/recheck-completion.ts:432-449) refuses unless `inspection.handbackMessage !== null`; callers replayDeferred :471, replayForkAttempt :642, replayForkCompletion :707. `inspectWorkerTranscript` (.claude/hooks/infrastructure/effort-evidence.ts:510-636) returns `terminal` (handback / final-reply / ended) and skips trailing hook attachments (:587). Only `proveAbsentChildTerminal` (recheck-completion.ts:299-331) reads `terminal`.
- `resolveHandbackOffer` (effort-evidence.ts:715-759) returns `not-offered` when a readable, attributable transcript has no offer signal, `unknown` for unreadable or unattributed evidence (A read 2026-11-03).
- On the legacy route `lastMessage` stays null (recheck-completion.ts:630-645), so `lastAssistantMessage` falls back to the held message; `buildForkEvidence`'s `lastEntryClosesRun` (effort-evidence.ts:415-435) needs the final reply text (C).
- No test covers the both-lost forked case; lost-receipt-replay.test.ts seeds ledger stops (A,B,C).
- Evidence tier: better-than-training (source on main, 2026-11-03). Slot files: slots/map-{A,B,C}.md, map-merged.md, map-rebuttal-{B,C}.md.

## Taken

A's pick (autopilot, 2026-11-03), all slots agree: on the no-ledger route accept `inspection.terminal.shape === 'final-reply'` when `resolveHandbackOffer` resolves `not-offered`; `unknown` stays unresolved and `offered` without a handback stays refused; `ended` stays refused; open launches refuse first as today; pass the final reply text as `lastAssistantMessage` into the existing bind/claim and completer, which keep judging effort and the DONE log. Scope: the forked routes (replayForkAttempt, replayForkCompletion); replayDeferred changes only if the leaf shows the same refusal blocks it.
Reason: reuses the terminal and offer judgments that already exist; removes a refusal that can never pass for workers that are never offered a handback.
Rejected: synthesize a ledger stop (invents a host event, second writer); require a handback (never offered to forked workers, #305); accept DONE-log existence alone (does not prove the worker ended); accept `ended` (harness end is not success).
Dissent: none.
Final-shape check 2026-11-03 (issues/chart/stale-dispatch-close/slots/final-shape-{B,C}.md): B and C hold.
Leaf review 2026-11-03: helper name corrected to `bindAndClaimDispatchAttempt` (B R7, C 1); fixture carries a schema-valid review artifact (C 2); `ended` named in the refusal criterion (C 3). No decision change.
