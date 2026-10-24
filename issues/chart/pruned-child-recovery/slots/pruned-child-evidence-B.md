# Blind fork notes B: pruned-child-evidence

Read the permitted intake, my opening map and only Question/Carries from the fork. Positions below are independent of A. Evidence inspected 2026-10-23. No consumer incident artifacts or live recovery were available. No tests or model sessions were run. Only this return file was written.

## Q1. What proves a missing child was terminal before the parent stop?

### 1. Pick, reason and cost

**Pick 1a with an explicit evidence limit.** Accept only an attributable transcript that establishes a supported terminal boundary strictly before the retained parent stop, satisfies the child's handback obligation and has no unresolved launches. Missing, malformed, wrongly attributed, temporally ambiguous or insufficient evidence stays unresolved naming the child and reason.

The existing readers are useful components, but their present outputs do not implement all of 1a. `inspectWorkerTranscript` returns only open launches and a successful final handback message. `resolveHandbackOffer` returns offer state, not a terminal time. A small replay-specific evidence boundary must establish time and attribution without weakening those readers' other callers.

For an initial implementation, the supported positive case can be a child with a successful final attributed handback result and no unresolved launches, following the existing legacy transcript-terminal rule. Do not infer terminality from an ordinary final assistant message merely because the offer is `not-offered`. Without the child's recorded stop/last-message evidence, that message could be a waiting stop. Such cases remain unresolved until a genuine host stop/end proof is identified. The fork should state this coverage limit instead of implying all not-offered children are recoverable.

Cost: strict timestamp/identity validation, attributable evidence provenance, integration tests for both acceptance and refusal, and some legitimately finished children remaining unrecoverable. Nested Agent launches remain unresolved under the existing reader. Recursive reconstruction is additional behavior, not already supplied by 1a's named helpers.

### 2. Rejected options

- **1b:** Missing is not terminal evidence. It would approve incomplete children after pruning, corruption or partial state loss and contradicts the protected missing-child invariant.
- **1c as the universal policy:** It discards a recoverable class already supported by successful-handback transcript evidence. Retain unresolved behavior when proof is insufficient. Do not describe a step rerun as a verified workaround for this incident without checking how that dispatch can legitimately be resumed or replaced.
- **Unqualified 1a:** The words “handback obligation is met” alone do not establish an actual terminal stop for a not-offered child. Nor do the named readers currently prove the historical cutoff. Avoid promising either guarantee without the missing boundary implementation.

### 3. Evidence, tier, source and date

- **operator, intake named by the brief, read 2026-10-23:** `issues/chart/pruned-child-recovery/INTAKE.md`, source #378, reports eight missing child records and a suspended parent stop. It does not supply those children's transcripts or prove their terminality. Incident feasibility remains unknown.
- **better-than-training, repository source, inspected 2026-10-23:** `.claude/hooks/infrastructure/hook-state-tracking.ts`, `evaluateAgentStopBefore`, requires a child's latest event before the parent cutoff to be a terminal stop. `pruneAgentLifecycle` preserves references prospectively, not lost records. `.claude/hooks/tests/lifecycle-prune.test.ts`, C2e, protects refusal for a child without terminal evidence.
- **better-than-training, repository source, inspected 2026-10-23:** `.claude/hooks/infrastructure/effort-evidence.ts`, `inspectWorkerTranscript`, requires the final attributed entry to be the successful result of the final handback call to return a handback message. It closes qualifying Bash completion notices but never closes background Agent launches. Neither its result nor `resolveHandbackOffer` exposes a timestamp. `TranscriptEntry` does not currently declare a timestamp field.
- **better-than-training, repository source, inspected 2026-10-23:** Same file, `readTranscriptEntries`, skips malformed JSON lines, while `resolveHandbackOffer` rejects them as unknown. Calling launch inspection alone is therefore insufficient for a conservative recovery proof.
- **better-than-training, recorded repository artifacts, inspected 2026-10-23:** `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p6-child.jsonl` and `transcript-p12-grand.jsonl` contain attributed successful handback results with timestamps. These establish that a supported evidence shape exists. They do not establish that the incident children have that shape or that every transcript record has a timestamp.

### 4. Pitfalls and what removes each

- **R1.1. Later evidence authorizes an earlier stop.** Compare against the retained parent stop, require strict precedence and inspect the full current child transcript for later attributable activity. Do not truncate at the cutoff and silently hide a resumed child. Unknown or equal ordering cannot prove precedence.
- **R1.2. A waiting message is accepted as completion.** Require the supported terminal evidence shape. `buildForkEvidence`'s last-message equality uses a stop-supplied message. Comparing the transcript's final text with itself would create no independent stop proof.
- **R1.3. Metadata is mistaken for lifecycle activity.** Define relevant activity explicitly. Recorded transcripts contain metadata such as `api-request-blob` without timestamps. Neither assume every line is timestamped nor silently skip an untimed message or launch that could change the verdict.
- **R1.4. Truncation hides launches or an unmet offer.** Parse the entire evidence boundary strictly and preserve `offer-unknown` refusal. A successful final result must match its own call, child and session.
- **R1.5. A child with nested work is “recovered” from its own report.** Keep unresolved Agent launches unresolved. Do not parse “my child finished” prose into lifecycle authority.

### 5. Questions missing from the fork

- **Q1.B1.** Is the initial recovery deliberately limited to final successful handbacks with no unresolved launches, or must not-offered and nested-Agent children also recover? The latter needs evidence beyond the named helpers' current contracts.
- **Q1.B2.** What authenticated event establishes a not-offered child's actual stop when its lifecycle entry is gone?
- **Q1.B3.** Can the affected consumer supply the exact parent stop and child transcript snapshots? Without them, the leaf can prove a recovery class but cannot claim to unblock this incident.

## Q2. Where does the judgment run?

### 1. Pick, reason and cost

**Pick 2a.** One shared replay re-judge serves deferred, ordinary/killed fork completion where applicable, and suspended replay. Keep live stop evaluation and C2e unchanged. Reuse the existing evaluator for the retained worker's offer, handback, shell and child conditions, with transcript proof supplying only missing-child evidence for this exact historical replay.

Cost: integrate the shared decision at all relevant replay entry points and prove that each still passes through selection, lease locking, effort/context checks and the normal completer. Do not “fix” this by changing `replayKind` ordering. Deferred progression must retain its own replay semantics.

### 2. Rejected option

**2b:** Generalizing `evaluateAgentStopBefore` to read transcripts for live callers expands the authority and I/O of the live stop path. It changes the deliberate missing-child rule and makes an old-state recovery mechanism part of every new stop. No destination here requires that expansion.

### 3. Evidence, tier, source and date

- **better-than-training, repository source, inspected 2026-10-23:** `.claude/hooks/scripts/recheck-completion.ts`, `replayKind`, selects deferred progression first. `replayDeferred` and `replayForkCompletion` use `ledgerRefusal`, which trusts a stored suspended verdict. `replaySuspended` separately re-judges with `evaluateAgentStopBefore`. These are the source-level integration points, not a missing live-stop rule.
- **better-than-training, repository source, inspected 2026-10-23:** `.claude/hooks/infrastructure/hook-state-tracking.ts`, `noStartAfterStop`, uses ledger position to detect later starts even with equal timestamps. `evaluateAgentStopBefore` already defines the historical child boundary.
- **operator, intake named by the brief, read 2026-10-23:** The requested outcome is completion of one exact historical attempt with sufficient evidence. There is no requested change to ordinary live stop evaluation.

### 4. Pitfalls and what removes each

- **R2.1. Only suspended replay is repaired while deferred replay still refuses.** Exercise the same absent-child positive and negative cases through both routes, and the ordinary fork route when its stored stop is suspended.
- **R2.2. Re-judging clears unrelated failures.** Preserve unknown offer, missing handback, running shell, later worker start and retained nonterminal child refusals. Transcript recovery fills a missing child's evidence, not arbitrary failures.
- **R2.3. Evidence is applied to a replaced attempt.** Keep exact selector resolution and final state checks under the existing lease. Reuse completion idempotency rather than introducing another progression path.

### 5. Questions missing from the fork

**Q2.B1.** Does the common replay decision explicitly preserve retained ledger evidence as authoritative and refuse rather than replace a retained nonterminal child with transcript evidence? My pick is yes. The reported defect concerns deleted entries, not conflicting evidence.

## Q3. Is recovered evidence written back?

### 1. Pick, reason and cost

**Pick 3a.** Compute proof for this replay and record its provenance with the replay's completion evidence. Never manufacture ordinary child lifecycle entries or rewrite the original suspended stop.

The durable record must distinguish recovered terminal proof from verified model/effort evidence. Record the exact dispatch and parent stop, recovered child identities, transcript identity/content digest and the accepted terminal boundary. This can extend the existing completion-evidence path. It does not justify a second lifecycle database or persistent recovery cache.

Cost: a small provenance contract and its consumer/write path. Repeated unresolved attempts may reread transcripts. That is preferable to maintaining synthetic lifecycle records with special semantics.

### 2. Rejected option

**3b:** A marker does not stop ordinary callers from trusting the synthetic stop event. It also requires defining recovered start history, descendant launches, timestamps, pruning and later host events. This widens historical proof into lifecycle authority and creates more state than the replay needs.

### 3. Evidence, tier, source and date

- **better-than-training, repository source, inspected 2026-10-23:** `.claude/hooks/infrastructure/hook-state-core.ts`, `AgentLifecycleEvent` and `AgentLifecycleEntry`, represent host-fed start/stop events, handback and launches. `evaluateAgentStopBefore` consumes event kind/outcome/time without a recovered-provenance distinction.
- **better-than-training, repository source, inspected 2026-10-23:** `.claude/hooks/infrastructure/effort-evidence.ts`, `EffortEvidenceRecord`, records dispatch, worker transcript, expected/observed model evidence and source, but has no recovered-child proof field. `.claude/hooks/posttool/skill-completion.ts`, `recordEffortEvidence`, records that effort evidence for completion. A `cli-replay` label alone cannot attest which missing child was proved or how.
- **operator, intake named by the brief, read 2026-10-23:** Hand-editing state to forge lifecycle evidence is excluded. That does not logically forbid a well-designed provenance-bearing migration, but no migration is necessary for this replay destination.

### 4. Pitfalls and what removes each

- **R3.1. Source files disappear or change after successful replay.** Persist the decision's child identities, boundaries and content digests with the completion evidence. A pathname alone is insufficient provenance.
- **R3.2. Provenance is logged only after progression and lost on failure.** Attach the accepted proof to the existing completion evidence flow before progression consumes it. A failed proof must never be recorded as a successful completion.
- **R3.3. “No writes” is interpreted to prohibit ordinary completion writes.** State the narrower rule: no reconstructed lifecycle writes. Existing dispatch completion, evidence and progression writes remain necessary and authorized by a successful replay.

### 5. Questions missing from the fork

**Q3.B1.** Which existing durable completion record will carry the child proof, and which consumer can inspect it later? Set that location explicitly. An ordinary effort record marked `cli-replay` does not satisfy 3a's provenance promise today.
