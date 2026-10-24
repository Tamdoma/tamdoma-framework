# Fork notes, slot A: pruned-child-evidence (written before reading B)

## Q1
Pick 1a. Reason: the child's transcript is the only surviving first-hand record; `deriveAgentTranscriptPath` locates it, transcript entries carry ISO `timestamp` (checked on a live subagent transcript 2026-10-23), and `resolveHandbackOffer` + `inspectWorkerTranscript` already judge offer, handback and open launches. Mirrors the live child stop rule (offer/handback, open shells, own children). Cost: a child that itself launched background Agents stays unresolved (inspectWorkerTranscript leaves them open), so recovery is partial for nested trees.
Rejected 1b: a long-running child with only a start event older than the TTL was also pruned while running; C2e locks the opposite. Rejected 1c: repeats a whole content-review worker run and the reporter says no legitimate path exists.
Evidence: better-than-training, hook-state-tracking.ts deriveAgentTranscriptPath, effort-evidence.ts resolveHandbackOffer/inspectWorkerTranscript, 2026-10-23.
Pitfalls: transcript missing or unparseable -> unresolved naming child (no pass); last entry at or after worker stop -> unresolved (time order); open launch -> unresolved.

## Q2
Pick 2a. Reason: C2e is a locked exclusion from #361; live stops have ledger entries for every child they launched. One shared re-judge in recheck-completion removes the stored-outcome refusal for both deferred and completion routes and serves replaySuspended. Cost: none beyond the shared function.
Rejected 2b: changes live hook semantics and breaks a locked decision.

## Q3
Pick 3a. Reason: writing derived entries makes a second ledger writer and blurs first-hand vs derived evidence; nothing downstream needs them after the completion lands. Cost: a replay repeated later re-reads transcripts (cheap).
Rejected 3b: forged-looking ledger state, the exact concern the reporter names.

## Questions the fork does not ask
- Grandchildren: should 1a recurse through a child's own pruned children? I say no (YAGNI; unresolved names it).
