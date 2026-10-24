# Merged notes: pruned-child-evidence

## Q1 evidence for a pruned child
- 1a (A,B) child transcript at `deriveAgentTranscriptPath`. Narrowed (B, A accepts): the only accepted positive shape is the existing pre-ledger rule, a final attributed successful SubagentHandback result with no unresolved launch (`inspectWorkerTranscript`), with `resolveHandbackOffer` not `unknown`; a not-offered child without a successful handback stays unresolved, because a final assistant message can be a waiting stop (B). Cost: children with nested background Agents or no handback are not recovered (A,B).
- 1b rejected (A,B): missing is not terminal; C2e is a locked exclusion.
- 1c rejected as policy (A,B): stays the outcome when proof is insufficient.
- Time: the handback result's timestamp must be strictly before the retained worker stop; the whole child transcript is read so later attributed activity (a resumed child) refuses; a relevant entry without a parseable timestamp refuses (A,B). `TranscriptEntry` does not declare `timestamp` today (B); live transcripts carry ISO `timestamp` (A, checked 2026-10-23).
- Pitfalls and removers: unparseable line -> refuse like `resolveHandbackOffer` does, not skip like `readTranscriptEntries` (B); wrong attribution -> agentId and sessionId must match (A,B); missing file -> unresolved naming the child (A,B).

## Q2 where it runs
- 2a (A,B) recheck-completion only, one shared re-judge used by `replayDeferred`, `replayForkCompletion` (via `ledgerRefusal`) and `replaySuspended`; `replayKind` order unchanged (B); live SubagentStop and C2e unchanged (A,B).
- Retained ledger evidence stays authoritative: transcript proof fills only an absent child entry and never overrides a retained non-terminal child (B, A agrees).
- Every other refusal condition (offer unknown, missing handback, running shell, later worker start) is kept (B).
- 2b rejected (A,B).

## Q3 write-back
- 3a (A,B) nothing written to `agent_lifecycle`; the original suspended stop is not rewritten; ordinary completion writes stay (B).
- Difference: provenance. A: the replay's stdout report names each recovered child and its transcript path; no new durable field, since no consumer reads one. B: persist child ids, transcript digest and accepted boundary with the completion evidence before progression.
- 3b rejected (A,B).

## Open questions
- Recursion into a child's own pruned children: A no (unresolved names it); B says nested Agent launches stay unresolved. Agree.
- Incident feasibility: whether dr-v-wellness children have the supported shape is unknown; the leaf proves a recovery class, the consumer run is off route (A,B).
