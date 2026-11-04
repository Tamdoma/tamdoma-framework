# Design: forked-final-reply

## Binding decisions, verbatim

From issues/chart/stale-dispatch-close/forks/forked-final-reply.md, Taken:

A's pick (autopilot, 2026-11-03), all slots agree: on the no-ledger route accept `inspection.terminal.shape === 'final-reply'` when `resolveHandbackOffer` resolves `not-offered`; `unknown` stays unresolved and `offered` without a handback stays refused; `ended` stays refused; open launches refuse first as today; pass the final reply text as `lastAssistantMessage` into the existing bind/claim and completer, which keep judging effort and the DONE log. Scope: the forked routes (replayForkAttempt, replayForkCompletion); replayDeferred changes only if the leaf shows the same refusal blocks it.
Reason: reuses the terminal and offer judgments that already exist; removes a refusal that can never pass for workers that are never offered a handback.
Rejected: synthesize a ledger stop (invents a host event, second writer); require a handback (never offered to forked workers, #305); accept DONE-log existence alone (does not prove the worker ended); accept `ended` (harness end is not success).

Carried locks: issues/chart/lost-completion-replay/ (receipt recovery and one checked bind-and-claim write stay as landed); issues/chart/satellite-walk-unblock/forks/dispatch-close.md (trailing hook attachments ignored; later terminal stop supersedes a suspended snapshot).

Exclusion: the dead-session close (leaf dead-session-close) is not part of this leaf; this leaf does not edit `stop-excluded-worker.ts`.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: the bug fix shows its test failing before and passing after; proof is the real `recheck-completion.ts` CLI and `advance-phase.ts` over seeded hook state and transcripts in the existing hooks test fixtures (lost-receipt-replay.test.ts helpers), no model or outside call; negative cases in criterion 2 are written at charting; no new test machinery.

## Leaf architecture

- Owned: `legacyTerminalEvidence` in .claude/hooks/scripts/recheck-completion.ts and its forked callers `replayForkAttempt` and `replayForkCompletion`; the hooks tests for these routes.
- Reused unchanged: `inspectWorkerTranscript` (terminal shapes, trailer skipping, launches) and `resolveHandbackOffer` in .claude/hooks/infrastructure/effort-evidence.ts; `bindAndClaimDispatchAttempt` (hook-state-tracking.ts, called from recheck-completion.ts) (B,C) and `completeDispatchResult`.
- State altered: a no-ledger forked record becomes claimable on a final-reply terminal. Consumer relying on it: `completeDispatchResult` with fork effort evidence; `buildForkEvidence`'s `lastEntryClosesRun` (effort-evidence.ts) needs `lastAssistantMessage` equal to the final reply text, which this leaf passes.
- Fixture note: advance-phase closes the phase only on proven units; `test-rendered-satellite-batch` units are kind `rendered-review`, whose domain check needs a schema-valid review artifact (unit-outcomes.ts `domainCheck`), so the seeded fixture carries one. (C)
- Open for the plan: whether `legacyTerminalEvidence` returns a terminal kind so `replayDeferred` keeps handback-only behaviour without a flag; the plan reads replayDeferred's offer evidence before choosing (single-purpose functions preferred over a mode flag).
