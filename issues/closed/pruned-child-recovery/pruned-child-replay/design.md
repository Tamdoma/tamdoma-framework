# Design: pruned-child-replay

## Binding decisions, verbatim

From [pruned-child-evidence](/home/ivan/Work/infra/tamdoma/framework/issues/chart/pruned-child-recovery/forks/pruned-child-evidence.md), A's pick under autopilot, 2026-10-23: `1a 2a 3a`.

- Q1 1a: a pruned child counts terminal only from its own transcript at `deriveAgentTranscriptPath`, when every line parses, entries attributed to that child and session end on a successful SubagentHandback result answering its own call, no launch is unresolved (`inspectWorkerTranscript`), the offer is not `unknown`, and that result's `timestamp` is strictly before the retained worker stop; any later attributed entry, a missing or unparseable timestamp on an attributed entry, a missing file or wrong attribution leaves it unresolved naming the child and reason. Reason: the only first-hand surviving record, judged by a rule the code already trusts for pre-ledger workers. Rejected 1b (C2e lock; a running child older than the TTL was pruned too) and 1c (repeats a whole worker run; stays the outcome when proof fails). Cost: children with nested background Agents or no handback are not recovered.
- Q2 2a: one shared re-judge in `recheck-completion.ts`, used by `replayDeferred` and `replayForkCompletion` in place of the stored-outcome refusal in `ledgerRefusal`, and by `replaySuspended`; retained ledger entries stay authoritative and transcript proof fills only an absent child entry; every other refusal (offer unknown, missing handback, running shell, later worker start, retained non-terminal child) is kept; `replayKind` order, live SubagentStop evaluation and test C2e are unchanged. Rejected 2b (breaks the C2e lock and adds transcript I/O to every live stop).
- Q3 3a: `agent_lifecycle` is never written and the original suspended stop is never rewritten; the effort-evidence record the replay writes before progression carries, per recovered child, its id, transcript path, sha256 of the transcript content and accepted handback timestamp. Reason: keeps the proof checkable after the file changes, with no second ledger. Rejected 3b (synthetic entries ordinary callers would trust). A first proposed stdout-only provenance; B's rebuttal held, and A adopted the durable field. No standing dissent.

Correction (A, 2026-10-23, from B's leaf review F2-F5, `slots/leaf-review-B.md`):
- Q1 time rule: only the final successful SubagentHandback result entry must carry a parseable ISO `timestamp`, strictly before the retained worker stop; `inspectWorkerTranscript` already requires that result to be the last attributed entry, so any later attributed entry refuses. Untimed metadata records (such as `api-request-blob`, present in committed child transcripts `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p6-child.jsonl` and `transcript-p12-grand.jsonl`) do not refuse. Every line must still parse. Replaces "a missing or unparseable timestamp on an attributed entry".
- Q2 placement: `evaluateAgentStopBefore` in `hook-state-tracking.ts` takes an optional absent-child judge; live callers pass none and behave as today, so one rule definition serves live and replay. The replay passes the transcript judge.
- Q3 scope: the replay creates and rewrites no `agent_lifecycle` entry or event and never rewrites the worker's stop; existing pruning that completion already runs (`finalizeDispatch` -> `pruneSkillDispatches` -> `pruneAgentLifecycle`, `claimDispatch`) is unchanged. Recovered-child proof travels in the completion context to `recordEffortEvidence` in `.claude/hooks/posttool/skill-completion.ts`; it is written only when every absent child's proof passed, and a proved record may survive a later completion failure under the existing write order.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the proof is the hooks test suite's own tests at the real boundary, `recheck-completion.ts` driven in-process or through the existing sandbox harness (`.claude/hooks/tests/harness/spec-sandbox-preload.ts`), never the real hooks against the checkout cwd. Fixture transcripts are hand-written JSONL in the shape of the committed `.claude/hooks/tests/fixtures/fork-terminal-stop/` transcripts (hand-written negative and edge inputs are allowed). Each criterion-2 refusal is a consequential negative written at charting. A deliberate break (for example accepting a handback stamped at the stop time) must turn a criterion test red. No model or outside call, no live run, no machinery. Criterion 6 is proven by the existing test `C2e: a missing child still reads child-not-terminal (locked exclusion)` in `.claude/hooks/tests/lifecycle-prune.test.ts`; the leaf does not add a second copy of it. Positive fixtures keep untimed metadata records like the committed `fork-terminal-stop` child transcripts.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/scripts/recheck-completion.ts`: `ledgerRefusal` and its callers `replayDeferred`, `replayForkCompletion`, plus `replaySuspended`, all routed through one shared re-judge of the worker's latest stop.
- A transcript-proof function for one absent child (placement for the plan: `recheck-completion.ts` or `.claude/hooks/infrastructure/effort-evidence.ts` beside `inspectWorkerTranscript`), reusing `deriveAgentTranscriptPath`, `inspectWorkerTranscript` and `resolveHandbackOffer`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `evaluateAgentStopBefore`: an optional absent-child judge parameter; with none passed, behavior is today's.
- `.claude/hooks/infrastructure/effort-evidence.ts` `EffortEvidenceRecord`: an optional recovered-children field.
- `.claude/hooks/posttool/skill-completion.ts` `CompleteDispatchContext` and `recordEffortEvidence`: carry the recovered-child proof from the replay and write it on the record.
- Own tests under `.claude/hooks/tests/`.

Changed states and their consumers:
- The re-judge now runs where `ledgerRefusal` returned the stored outcome. Consumers: `replayDeferred` (after refusal it rebuilds effort from `workerTranscript` and drains through `completeDispatch`) and `replayForkCompletion` (reads `terminalEvidence` from `ledger.handback?.message ?? judged?.message`). Open for the plan: which terminal evidence message the deferred and fork routes pass to the completer when the worker's own stop event was `suspended` (its `message` and `entry.handback`), and whether `replaySuspended`'s `evidence` expression applies unchanged.
- `evaluateAgentStopBefore` reads children only from `state.agent_lifecycle`. The decision (correction Q2): an optional absent-child judge consulted only for a launched child with no entry; callers `evaluateAgentStop` (live SubagentStop) and every existing replay caller that passes none keep today's verdicts.
- `inspectWorkerTranscript` uses `readTranscriptEntries`, which skips unparseable lines; the decision requires refusal on any unparseable line, as `resolveHandbackOffer` does. The proof function checks parse strictly itself; `readTranscriptEntries` is not changed for its other callers.
- `TranscriptEntry` declares no `timestamp`. The proof reads `timestamp` only on the final handback result entry, as ISO, and refuses when it is missing or unparseable.
- Completion already prunes during a replay (`finalizeDispatch` -> `pruneSkillDispatches` -> `pruneAgentLifecycle`, and `claimDispatch`); this is unchanged and outside criterion 5.
- `EffortEvidenceRecord` gains an optional field. Consumers that read records: `latestEvidenceRecord` in `recheck-completion.ts`, `recordEffortEvidence` in `.claude/hooks/posttool/skill-completion.ts`, and any schema or reader of `effort-evidence.jsonl`. The decision (correction Q3): the proof is written only when every absent child's proof passed; a proved record may survive a later completion failure under the existing write order in `completeDispatchResult`. Open for the plan: list every reader of `effort-evidence.jsonl` and confirm an extra optional key is accepted.

Exclusions:
- Live SubagentStop / `evaluateAgentStop` behavior and test C2e (D Q2).
- `pruneAgentLifecycle` and the #361 retention rule.
- Recursion into a child's own pruned children: a child with an unresolved background Agent launch stays unresolved.
- Repairing the dr-v-wellness network: an operator run after the consumer updates.

Dependencies: none.
