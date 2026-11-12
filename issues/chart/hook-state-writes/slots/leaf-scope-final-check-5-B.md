# Slot B fifth final-shape check

T1 blocks covered workers in the checked claim path. It does not yet provide the proposed general block: later admissions, sentinel output collisions and R1's narrower description remain unresolved.

## Remaining disagreements

### F2. T1's conversion snapshot and T2's removal rule do not cover later dispatches

An old `recheck-completion --step ...` can remain in `executeVerificationGates` across the switch, then resolve the step again at `main`:883–885. `resolveAttempt`:845–857 can select a different, newly admitted dispatch. A bound worker admitted after conversion has no conversion-time tombstone. Old `replayForkAttempt`:671 then ignores its file ledger and uses transcript proof; `bindAndClaimDispatchAttempt`:935–944 accepts index -1 when the state key has no start for that worker.
T2 also reopens a previously covered agent: remove a session's last dispatch and its tombstones, then admit another dispatch in that session. A delayed old step-only command can select the new live record. “No longer has a live record” protects the removed attempt, not this re-resolved attempt. No command lifetime bound excludes this schedule.
Evidence: a local probe of the extracted base `bindAndClaimDispatchAttempt` returned `rejected` for a covered tombstone and `bound-claimed` for a later bound worker without one. Other state checks were satisfied identically.
Correction: maintain tombstones for later known workers atomically with dispatch admission/binding as well as at conversion, or exclude old commands before later records become visible. T2 is safe only with that renewed coverage. Keeping a removed session's old tombstones alone does not cover newly named agents.

### F7. T1's shell sentinel does not inherently fail closed

`stop-excluded-worker.ts`, `closeEndedSession`:493–510 treats every shell id as an ordinary output-file name. If `<sentinel>.output` exists and is unheld, the sentinel passes. Replacing the real shell list then removes the real output obligations. The tombstone itself has introduced a fail-open path.
Evidence: a temporary probe ran the extracted base `closeEndedSession` with all unrelated proofs satisfied. The real ledger naming missing `real-shell.output` refused with `STOP_EXCLUDED_SHELL_OUTPUT_MISSING`. After replacing it with the tombstone and providing the sentinel's output file, the same function reached `closeSessionEndedAttempt`. No real hook or real close was executed.
Correction: specify a sentinel whose output path cannot be a valid existing filesystem path for the supported runtime, and prove the old function refuses on it. An unusual fixed printable name is not that guarantee. Alternatively retain real shell obligations and use a separate refusal mechanism that the old code cannot mistake for ordinary evidence.

### R1. A second start is not required for the remaining unknown-worker case

An unknown-at-conversion worker can first publish a file-only suspended stop whose frozen offer is `unknown`. Its transcript can become readable afterward and show a successful handback. Old replay has no tombstone and accepts the transcript, without any second start. New replay must respect the stored unknown offer and refuse.
Evidence: `legacyTerminalEvidence`:509–510 accepts a successful handback; `rejudgeLatestWorkerStop`:434 preserves `latestStop.offer`, and `evaluateAgentStopBefore`:1836 suspends an unknown offer even when a handback exists. This is the existing frozen-evidence rule, not a new obligation.
Correction: describe the limit as any authoritative file-ledger evidence contradicting the old transcript-only route, including frozen suspended stops. Also include later dispatches from F2. R1 is not currently the only uncovered case, and its “wrong only when ... starts again” condition is too narrow.

## Settled

- T1: a covered tombstone has no stop, so post-conversion `rejudgeLatestWorkerStop` refuses. A pre-conversion fork-attempt proof is rejected at the guarded claim against either the missing stop or the sentinel start. Its current shape supplies the fields those readers require.
- Pre-conversion reads: `replayDeferred` and `replayForkCompletion` can still finish from their prior snapshots, as T1 acknowledges. `closeEndedSession` can likewise finish after reading the real shell list before conversion. Those already have the same read/write gap on the base; the tombstone does not add it.
- C3c: committing the converted flag and tombstones in one atomic state rename, then publishing the hint, closes the specified crash gap. A missing hint must lead to a fresh flag read under the lock, as proposed. There is no intermediate committed state containing tombstones without the converted flag.

## What I did not check

The probe extracted base functions into a temporary folder and supplied deterministic stubs for unrelated state/proof operations. It verified claim decisions and reachability of the guarded close, not full CLI completion. It exited 0 and its folder was deleted. No implementation of tombstone admission/removal or C3c exists to execute. No real hooks, repository tests, `.spec` writes, git writes, network, paid calls or other agents. Only this return file was written in the repo.
