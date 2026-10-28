# Merged notes: progression (A + B)

Sources: A's own research (forks/progression.md Findings, inspected at HEAD 4d6c1ff7f, 2026-10-27), [progression-B.md](progression-B.md). Tags show which slot holds each point. Five independent mechanisms, one systemic cause: progression reads a proxy (launcher name, prose verdict, final-message string, armed gate) instead of the record that answers the decision (A,B). No general progression-evidence subsystem (A,B).

## Q1 (#424) pruned-child terminal proof

- **Pick (A,B):** the replay recovers the child's stop from its transcript, then applies the live stop obligations of `evaluateAgentStopBefore`. Terminal shape: the last attributed entry is either the correlated successful SubagentHandback result, or an assistant entry with `stop_reason: end_turn`, non-empty text and no `tool_use` block. Obligations: offer evidence known (unknown refuses); offered means a successful handback exists anywhere in the child's run before the terminal entry (mirrors `recordHandback`'s ledger receipt, so a37's earlier handback then a final reply passes); not offered needs none; no open launch; terminal timestamp strictly before the worker stop; transcript hash kept. Background Bash notices close against the selected terminal entry, not only the handback call (A,B). Cost: one change in `inspectWorkerTranscript` terminal detection and `proveAbsentChildTerminal`; live `lastEntryClosesRun` unchanged.
- Rejected: handback-only replay (A,B); any last assistant text or an earlier end_turn (A,B); end_turn overriding an offered handback (B); inventing a stop or editing the ledger (A,B).
- Pitfalls: killed/tool-pending child (final entry must be terminal shape, text-bearing tool_use refused) (A,B); resumed work after an earlier reply (judge the final entry only) (A,B); offer drift (resolve from the child's own evidence; unknown blocks) (A,B); a plain final without `end_turn` refuses (B; A agrees).
- Proof field: `RecoveredChildProof.handback_timestamp` becomes the terminal entry's stamp for both shapes (B: give it a meaning covering both; A: rename to `terminal_timestamp` only if no reader needs the old key, otherwise keep the key with the wider meaning). Open for the plan.
- Exclusion (A): the worker-level `legacyTerminalEvidence` still requires the worker's own handback, because its return value is the handback report; out of scope.

## Q2 (#426) FAIL verdict on a phase without repairs_with

- **Pick (A,B):** the log's existing `result` field carries the verdict. A FAIL that writes no repair envelope is `result: FAILED` with `coverage: complete`; PASS stays `DONE`. `skill-completion.ts` already blocks FAILED (`LOG_RESULT_FAILED`), records failure evidence and skips progression; a later clean rerun supersedes the failed record through `recordSuperseded`. Delete the "DONE whatever the verdict" sentence. No prose parser, no new verdict file (A,B).
- Repair gates keep `result: DONE` plus repairs.json (A,B). Rejected for them (A): FAILED on every route, because a failed gate record changes the refusal `advance-phase` prints (failure_evidence instead of "lists N repair units"), skips the run's verification gates and changes the repair loop the orchestrator docs and `run-gate-receipts-live.ts` prove.
- **Where the slots differ:** how the worker knows it is on a repair gate. B: from the effective phase's `repairs_with`, never from the adapter's `ROUTE_KINDS`, injecting the declaration once if needed. A: keep the worker's existing determination (the Repairs epilogue applies when `handoff.phase` is a `ROUTE_KINDS` key) and make the two agree: a test reads every blueprint and `ROUTE_KINDS` and asserts each phase whose name is a `ROUTE_KINDS` key declares `repairs_with`; `_template.md` `development-render-verify` (the only phase found today with a `ROUTE_KINDS` name and no `repairs_with`) gets the `repairs_with` its real siblings declare. A's reason: no new handoff field or adapter output; the drift becomes a red test instead of a silent advance.
- Pitfalls: repair routing regresses (prove repair PASS and FAIL behave as today) (A,B); explicit close bypasses (prove completion then `advance-phase` refuses the failed record and a clean rerun closes) (B; A agrees); old DONE logs with FAIL prose are not reinterpreted, a real rerun is needed (B).

## Q3 (#444) hard-break replacement

- **Pick (A,B):** compare worker identity, not launcher name. A: compare the `skill` field of the fact's handoff and the candidate's handoff, the same files `hardBreakReplaced` already parses for phase, blueprint and units, and delete `factDispatchSkill`; this is the rule `recordSupersededByRerun` in advance-phase.ts already uses ("a rerun through a different dispatch name (meta-batch-slot-N vs a direct skill) still matches on worker identity"). B: normalize both through `resolveDispatchIdentity` (pooled slot resolves to its handoff skill), moving its pure body below both callers to avoid the tracking→triage import cycle. Same result; A's form needs no move.
- Same class, same leaf (A): `recordSuperseded` in advance-phase.ts compares raw `record.skill`, so a failed pooled-slot record is never superseded by a clean direct-worker rerun; it switches to handoff skill too. Only these replacement readers change.
- Keep: later open and completion than the break, same blueprint and phase, candidate covers every origin unit, candidate evidence passed or accepted (`attemptEvidenceClear`), missing handoff or skill keeps the break live (A,B).
- B extra: bind the origin to its recorded attempt and prefer preserved `work_identity` over rereading a mutable handoff; refuse ambiguity when several attempts share `fact.dispatch`. A: the current reader already takes scope from the fact's handoff file; adding attempt-binding is a new mechanism no report needs. Disagreement carried to rebuttal.
- Rejected: raw launcher equality (A,B); no skill match (A,B); re-dispatch through the old slot or accepting the break (A,B); full WorkIdentity equality (B).
- Pitfalls: different worker, blueprint, phase, or partial unit set clears the break (negative cases) (A,B); unfinished, denied, blocked or failed-unaccepted candidate (A,B).

## Q4 (#430) SKIP on an unrun checkpoint

- **Pick (A,B):** on SKIP only, when no live gate exists, `resolveGateTransition` derives a transient target from the locked snapshot (current effective phase must be `checkpoint: true`, with blueprint, index, phase, skill and `phase_entered_at`), then runs the same checked skip transition: `approval_required` refuses, phase match, skipped outcome recorded, advance once, next gate armed. Nothing persisted as awaiting approval. Remove the no-gate veto in `handleCheckpointOverride` and in `resolveCheckpointGate`'s early return for skip. A present gate keeps its stopped/stale/entry refusals (A,B). APPROVE with no gate stays refused (A,B). The existing `deliverableRefusal` call stays (with no completed dispatch it reads only recorded problems) (A,B).
- Rejected: arming every checkpoint on entry (A,B); hand edit or `skipped_phases` (A,B); a separate skip script or persisted temporary gate (B); no-gate as success no-op (B).
- Pitfalls: approval accepts unfinished work (APPROVE without gate neither advances nor arms) (A,B); a running dispatch of the skipped phase later completes (existing stale-phase-completion refuses it; nothing added) (A); double SKIP (lock; second SKIP judges the new phase) (B).

## Q5 (#445) analytics record update

- **Pick (A,B):** `arch-create-analytics-config` declares exactly `/.spec/shared/business/integrations/google-analytics.yaml` in `produces`; its targeted route records operator-confirmed analytics decisions and public IDs from handoff inputs, reads the existing YAML, changes only the named fields, preserves the rest, validates IDs with the existing rules used by `apply-config.md` (`analytics-id-rules.js`), runs no provider API call. The business write gate and the create-only admin lane stay unchanged (A,B).
- Rejected: opening business writes after info-gathering (A,B); overwrite mode in `admin-add-business-records` (A,B); a general record editor (A,B); re-entering info-gathering or moving IDs to .env (A,B).
- Pitfalls: produces entry without a usable route (prove admitted handoff, targeted dispatch, existing-file update and the build's read) (B; A agrees); unrelated fields overwritten (A,B); grants general editing (unrelated business and from-client paths still refused) (A,B); provider work launched (no API) (B).
- Open (B): only this integrations file is in scope; general record mutation stays out (A agrees).

## Split (A,B)

One standalone issue `progression-evidence`, five parallel leaves, no blocked-by: `pruned-child-terminal` (Q1), `verify-fail-blocks` (Q2), `worker-identity-replace` (Q3), `unrun-checkpoint-skip` (Q4), `analytics-record-update` (Q5).

## Points where slots differ

1. Q2 repair-gate detection: B effective `repairs_with` (inject if needed); A existing `ROUTE_KINDS` determination plus an agreement test and the `_template.md` fix.
2. Q3 origin binding: B binds to the recorded attempt and preserved work identity; A keeps the current handoff-file reads.
3. Q3 scope: A adds `recordSuperseded`; B did not name it.
