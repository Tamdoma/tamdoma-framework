# Pruned child evidence

## Question

Q1. When a launched child's `agent_lifecycle` entry is gone, what proves that child was terminal before the worker's recorded stop?
- 1a. The child's own transcript at the path `deriveAgentTranscriptPath` gives, judged with the existing transcript readers (`resolveHandbackOffer`, `inspectWorkerTranscript`): it counts only when its last attributed entry precedes the worker stop, no launch is still open and its handback obligation is met; anything else stays unresolved naming the child.
- 1b. A missing entry counts as terminal.
- 1c. No recovery: the stop stays suspended and the operator reruns the step.

Q2. Where does that judgment run?
- 2a. Only in `recheck-completion.ts`: every replay route that today refuses on a stored suspended stop (`ledgerRefusal` in deferred and completion routes) and `replaySuspended` call one shared re-judge; live SubagentStop evaluation, including test C2e, is unchanged.
- 2b. Inside `evaluateAgentStopBefore` for every caller, live stops included.

Q3. Is recovered evidence written back?
- 3a. No: computed at replay, `agent_lifecycle` is never written; the completion the replay drives records that the child proof came from transcripts.
- 3b. Yes: rebuilt child entries are written to `agent_lifecycle` with a provenance marker.

### Carries

- Intake: [INTAKE.md](../INTAKE.md).
- Locks: the #361 retention fix (`pruneAgentLifecycle`, commit c0e5b80de) stays; hand-editing `.hook-state.json` is excluded by the reporter as forged evidence.
- Related forks: none.
- Operator corrections: none.

## Findings

Merged notes: [slots/pruned-child-evidence-merged.md](../slots/pruned-child-evidence-merged.md); blind notes [A](../slots/pruned-child-evidence-A.md), [B](../slots/pruned-child-evidence-B.md); rebuttal [B](../slots/pruned-child-evidence-rebuttal-B.md).

- better-than-training · `.claude/hooks/infrastructure/hook-state-tracking.ts` `deriveAgentTranscriptPath`, `evaluateAgentStopBefore`, `noStartAfterStop`; `.claude/hooks/scripts/recheck-completion.ts` `replayKind`, `ledgerRefusal`, `replayDeferred`, `replayForkCompletion`, `replaySuspended`, `legacyTerminalEvidence` · read 2026-10-23 · the reported refusal is `ledgerRefusal` in the deferred route; `replaySuspended` already re-judges but cannot see pruned children · Q2 covers all three routes (A,B).
- better-than-training · `.claude/hooks/infrastructure/effort-evidence.ts` `inspectWorkerTranscript`, `resolveHandbackOffer`, `readTranscriptEntries`, `TranscriptEntry`, `EffortEvidenceRecord` · read 2026-10-23 · positive shape is a final attributed successful SubagentHandback result with no open launch; `readTranscriptEntries` skips bad lines while `resolveHandbackOffer` refuses them; `TranscriptEntry` declares no `timestamp`; effort records carry no recovered-child field · narrowed 1a, set 3a's durable field (B; A accepts).
- better-than-training · live subagent transcript under `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/*/subagents/` read 2026-10-23 · entries carry ISO `timestamp` · the time rule is checkable (A).
- better-than-training · `.claude/hooks/tests/lifecycle-prune.test.ts` test `C2e: a missing child still reads child-not-terminal (locked exclusion)` · rules out 1b and 2b (A,B).
- Incident feasibility: the dr-v-wellness children's transcripts are not on this machine; the leaf proves a recovery class, not this incident (A,B).

## Taken

A's pick under autopilot, 2026-10-23: `1a 2a 3a`.

- Q1 1a: a pruned child counts terminal only from its own transcript at `deriveAgentTranscriptPath`, when every line parses, entries attributed to that child and session end on a successful SubagentHandback result answering its own call, no launch is unresolved (`inspectWorkerTranscript`), the offer is not `unknown`, and that result's `timestamp` is strictly before the retained worker stop; any later attributed entry, a missing or unparseable timestamp on an attributed entry, a missing file or wrong attribution leaves it unresolved naming the child and reason. Reason: the only first-hand surviving record, judged by a rule the code already trusts for pre-ledger workers. Rejected 1b (C2e lock; a running child older than the TTL was pruned too) and 1c (repeats a whole worker run; stays the outcome when proof fails). Cost: children with nested background Agents or no handback are not recovered.
- Q2 2a: one shared re-judge in `recheck-completion.ts`, used by `replayDeferred` and `replayForkCompletion` in place of the stored-outcome refusal in `ledgerRefusal`, and by `replaySuspended`; retained ledger entries stay authoritative and transcript proof fills only an absent child entry; every other refusal (offer unknown, missing handback, running shell, later worker start, retained non-terminal child) is kept; `replayKind` order, live SubagentStop evaluation and test C2e are unchanged. Rejected 2b (breaks the C2e lock and adds transcript I/O to every live stop).
- Q3 3a: `agent_lifecycle` is never written and the original suspended stop is never rewritten; the effort-evidence record the replay writes before progression carries, per recovered child, its id, transcript path, sha256 of the transcript content and accepted handback timestamp. Reason: keeps the proof checkable after the file changes, with no second ledger. Rejected 3b (synthetic entries ordinary callers would trust). A first proposed stdout-only provenance; B's rebuttal held, and A adopted the durable field. No standing dissent.

Correction (A, 2026-10-23, from B's leaf review F2-F5, `slots/leaf-review-B.md`):
- Q1 time rule: only the final successful SubagentHandback result entry must carry a parseable ISO `timestamp`, strictly before the retained worker stop; `inspectWorkerTranscript` already requires that result to be the last attributed entry, so any later attributed entry refuses. Untimed metadata records (such as `api-request-blob`, present in committed child transcripts `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p6-child.jsonl` and `transcript-p12-grand.jsonl`) do not refuse. Every line must still parse. Replaces "a missing or unparseable timestamp on an attributed entry".
- Q2 placement: `evaluateAgentStopBefore` in `hook-state-tracking.ts` takes an optional absent-child judge; live callers pass none and behave as today, so one rule definition serves live and replay. The replay passes the transcript judge.
- Q3 scope: the replay creates and rewrites no `agent_lifecycle` entry or event and never rewrites the worker's stop; existing pruning that completion already runs (`finalizeDispatch` -> `pruneSkillDispatches` -> `pruneAgentLifecycle`, `claimDispatch`) is unchanged. Recovered-child proof travels in the completion context to `recordEffortEvidence` in `.claude/hooks/posttool/skill-completion.ts`; it is written only when every absent child's proof passed, and a proved record may survive a later completion failure under the existing write order.
