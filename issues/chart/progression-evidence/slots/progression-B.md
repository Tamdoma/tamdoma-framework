# Slot B blind notes: progression evidence

Inspected 2026-10-27 at HEAD `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Context: the brief, intake, named opening maps and repository source. No progression fork files or other progression slot returns read. No implementation or lifecycle changes made.

The common principle is to consume the existing fact that answers the decision. These are five independent mechanisms, not a reason to build a general progression-evidence subsystem. Q2 below revises my opening-map recommendation because the existing log outcome already represents a completed failed review.

## Q1: terminal proof for a pruned child (#424)

### Pick, reason and cost

**D1. Recover a terminal observation, then apply the live stop obligations.** Keep the child's transcript as the recovery source. Accept either a correlated successful terminal SubagentHandback result or an attributed final assistant reply with `message.stop_reason: end_turn`, real nonempty report text and no tool work pending. A normal final reply supplies the stop message that pruning removed. Do not require equality with a nonexistent stored `lastAssistantMessage`.

Terminal shape alone is insufficient. Offer evidence must be known. If the child was offered handback, a correlated successful handback must have occurred before its terminal observation, as the live ledger requires. It need not be the final transcript entry: live `recordHandback` preserves the earlier successful report even when the child continues and later finishes normally. If handback was not offered, a normal final reply needs no handback. An offered child that never handed back remains unresolved.

Keep exact session/agent attribution, valid transcript parsing, unresolved-child/background-shell checks, a parseable terminal timestamp strictly before the worker stop, and a hash of the bytes inspected. Do not resurrect child lifecycle records. Reuse `evaluateAgentStopBefore` for stop obligations rather than creating another offer/handback policy. Transcript observation must establish that a real terminal event occurred before feeding that policy.

Cost: extend the recovery observer and its tests, and give recovered proof timestamps a meaning that covers both terminal shapes. Keep historical handback proofs readable. The live stop rule itself need not be weakened or changed to depend on `stop_reason`.

### Rejected options

- **O1. Keep final-handback-only recovery.** Rejects valid unoffered plain finals and valid continued runs with an earlier successful handback.
- **O2. Accept any last assistant text or any earlier `end_turn`.** Can accept an interrupted run, a later tool call, or a child that resumed after an earlier reply.
- **O3. Treat `end_turn` as permission to ignore an offered handback.** Contradicts the live stop rule.
- **O4. Invent a stop event or edit the ledger/transcript.** Replaces evidence with a claim and breaks replay attribution.

### Evidence

- **operator, 2026-10-27:** intake #424 reports seven plain `end_turn` finals and one successful earlier handback followed by more work and a final reply. These consumer transcripts are reported evidence, not reproduced here.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/scripts/recheck-completion.ts:243` (`proveAbsentChildTerminal`) already parses, attributes, checks launches/timing and hashes the child transcript, but rejects when the final handback message is null.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/infrastructure/hook-state-tracking.ts:1251` (`recordHandback`) preserves the first successful handback. `evaluateAgentStopBefore` at `:1310` requires that receipt only when handback was offered, refuses unknown offers, and checks child/shell obligations. It does not require handback to be the child's last action.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/infrastructure/effort-evidence.ts:333` (`lastEntryClosesRun`) accepts live stop-message equality, while `inspectWorkerTranscript` at `:402` recognizes only a final handback result and closes background Bash notices relative to that final call. Supporting normal finals must also use their terminal boundary for those notice checks.
- **better-than-training, measured 2026-10-27:** an in-memory call to the current live predicate returned `terminal` for a known offered child with an earlier successful handback, and for a known unoffered child without one. This proves the obligation behavior, not transcript recovery.

### Pitfalls and what removes them

- **R1. Killed or tool-pending child passes.** Require the actual final attributed terminal shape and refuse unfinished tool calls. A text-bearing tool-use message is insufficient.
- **R2. Earlier success hides resumed work or later completion.** Judge the final execution boundary, not the first successful handback or an earlier final. Reject terminal timestamps equal to or after the worker stop.
- **R3. Offer obligation changes during recovery.** Resolve it from the child's own attributable evidence through the terminal boundary. Unknown evidence blocks. Successful handback earlier in that run satisfies the same obligation as the live ledger.
- **R4. New terminal form leaves launch checks tied to handback.** Bound background-shell completion notices by the selected terminal event. Keep unresolved Agent launches blocking unless their actual terminal evidence is established by the existing child rules.
- **R5. Tests preserve the obsolete policy.** Extend `.claude/hooks/tests/pruned-child-replay.test.ts` across deferred/suspended/killed replay. Its existing trailing-entry refusal must still reject unfinished trailing work, but permit a valid later final with the earlier successful receipt.

### Question missing from the fork

What terminal proof can the supported host persist when a plain final lacks an explicit `end_turn`? My pick refuses an absent terminal marker when there is no retained stop receipt. Live stop arrival and matching text are stronger evidence than standalone text, so replay must not pretend text alone recreates that receipt.

## Q2: FAIL without a repair producer (#426)

### Pick, reason and cost

**D2. Use the existing log outcome for non-repair verification.** A complete non-repair PASS writes `result: DONE`; a complete non-repair FAIL writes `result: FAILED`, both with `coverage: complete`. Preserve the incomplete/HALT contract. The body explains the outcome but is not another machine authority.

Retain the current completed-run and repairs.json behavior for phases with `repairs_with`. Determine that distinction from the resolved phase contract, not an independently maintained new allowlist or a new handoff flag. Existing `ROUTE_KINDS` controls adapter support, not whether a blueprint phase declares repair progression.

Delete the unconditional “DONE whatever the verdict” instruction for non-repair checks. `readLogFacts` and skill completion already block FAILED and persist failure evidence. Verify the completion and explicit-close paths with a failed review and a clean rerun before deciding any runtime additions are needed.

Cost: a small producer-contract correction and behavioral coverage. No new verdict file, mandatory findings envelope or prose parser. Historical logs incorrectly marked DONE require a real corrected verification run, not automatic reinterpretation of their prose.

### Rejected options

- **O1. Require findings.json on every verification route.** My opening map suggested this, but current log facts already express complete-and-failed. Universal findings would add a second record and expand a route-specific adapter unnecessarily.
- **O2. Parse the literal Markdown Final Verdict.** Duplicates the outcome authority and makes prose formatting part of progression.
- **O3. Add `repairs_with` only to mockups-content-verify.** Changes its workflow and leaves other non-repair verification phases exposed.
- **O4. Mark every FAIL as FAILED, including repair gates.** Risks disrupting the existing repair routing the question explicitly preserves.

### Evidence

- **operator, 2026-10-27:** intake #426 reports DONE frontmatter with a FAIL review advancing the consumer phase.
- **better-than-training, inspected 2026-10-27:** `test-verify/SKILL.md`, **Step 4: Write the Verification Log**, mandates unconditional DONE. **Repairs epilogue (every route)** actually limits findings/repairs emission to keys in `ROUTE_KINDS`; other phases write only a log.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/infrastructure/log-facts.ts:28` already permits FAILED. Its contradiction rules at `:150` permit FAILED with complete coverage. `.claude/hooks/posttool/skill-completion.ts:305` maps it to `LOG_RESULT_FAILED` before progression.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/posttool/posttool-core.ts:434` holds `repairs_with` phases for explicit close. `.claude/workflow/scripts/advance-phase.ts:860` refuses an ordinary phase's unaccepted, unsuperseded failed records. `national-brand-website.md:85` confirms mockups-content-verify has no repair producer at HEAD.
- **better-than-training, measured 2026-10-27:** current `parseLogFacts` returned FAILED for complete/FAILED and DONE for complete/DONE even with FAIL prose. This confirms that producer metadata is the existing authority and that changing prose alone has no effect.

### Pitfalls and what removes them

- **R6. Completed review is mistaken for approved work.** Record the negative outcome in FAILED, with complete coverage stating that every check ran.
- **R7. Repair behavior regresses.** Prove both repair PASS and repair FAIL retain their existing completion/repairs/close behavior alongside non-repair PASS/FAIL.
- **R8. Manual close or replay bypasses automatic blocking.** Exercise real completion followed by explicit close/recheck, so the test proves persisted failure evidence blocks progression, rather than just checking instructional wording.
- **R9. New configuration repeats the same drift.** Use the effective phase's `repairs_with`; add no independently supplied repair-mode switch.

### Question missing from the fork

How does the verification worker receive the effective phase's repair declaration today? Resolve or inject that existing declaration once if needed. Do not substitute the static adapter route table for the phase contract.

## Q3: replacement of a pooled-slot execution break (#444)

### Pick, reason and cost

**D3. Compare worker identity and covered work, preserving replacement evidence.** Normalize both origin and candidate with the existing `resolveDispatchIdentity` behavior: a pooled slot's worker comes from its handoff skill; a direct worker remains itself. Compare the origin attempt associated with the break, not whichever attempt now happens to occupy its window.

Retain strict later opening and completion relative to the break, matching blueprint/phase and walk bindings where recorded, and candidate coverage of every origin unit. Prefer admission-frozen `work_identity` and preserved attempt units for scope over rereading a mutable handoff. Do not compare full WorkIdentity objects: their handoff paths differ for the legitimate newer round. Missing legacy handoff evidence that is necessary to resolve a pooled worker or its scope cannot establish replacement.

The candidate must satisfy the existing passed-or-currently-accepted evidence policy. A recorded blocked outcome is not a clean run, and an unfinished or denied attempt cannot replace a break. Keep the old fact as history. Use this same predicate for existing close/report readers.

Cost: adapt one historical reader and tests. Reuse the normalizer, relocating its pure implementation into an existing lower-level module if needed: tracking already imports residue-triage, so directly importing tracking back into triage introduces a cycle. No alias registry or state migration is warranted.

### Rejected options

- **O1. Compare raw launcher names.** A slot is transport, and slot numbers can serve different workers over time.
- **O2. Remove skill matching entirely.** Allows unrelated work in the phase to clear the break.
- **O3. Re-dispatch through the old slot or delete/accept the fact.** Replays completed work, hits log collision, or removes failure evidence without replacement proof.
- **O4. Reuse exact retry-ownership identity equality.** Includes the handoff path and would still reject the reported newer round.

### Evidence

- **operator, 2026-10-27:** intake #444 reports an old pooled failure and later passed direct-worker round covering the same ten units.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/infrastructure/residue-triage.ts:595` prefers raw stored skill; `hardBreakReplaced` at `:640` requires raw equality for another window before checking blueprint/phase/units. `attemptEvidenceClear` at `:574` implements the existing evidence policy.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/infrastructure/hook-state-tracking.ts:611` already resolves pooled slots through the handoff worker. `preserveAttemptRecord` at `:401` retains work identity, unit coverage and completion outcome. `.claude/hooks/infrastructure/hook-state-core.ts:376` defines frozen identity dimensions. `step-commit.ts:60` uses full equality for a different purpose, page ownership.
- **better-than-training, measured 2026-10-27:** the existing normalizer mapped `meta-batch-slot-1` plus `{skill: test-rendered-satellite-batch}` to `test-rendered-satellite-batch` in memory. No actual consumer state was changed or replayed.

### Pitfalls and what removes them

- **R10. Reused window or handoff redefines the broken work.** Bind the origin to its recorded attempt and use preserved identity/scope when present.
- **R11. Different worker, blueprint, walk or partial batch clears the fact.** Negative cases for each differing dimension, including a reused slot launching a different worker. A superset covers the old units; a disjoint or partial set does not.
- **R12. Incomplete or failed replacement looks clean.** Test unfinished, denied, blocked and failed-unaccepted candidates, including preserved history after live records disappear. Preserve current accepted-residue semantics.
- **R13. Normalizer reuse creates a module cycle.** Share its pure implementation below both callers, without importing the stateful tracking facade into triage.

### Question missing from the fork

What identifies the originating attempt if several attempts share `fact.dispatch`? The current fact stores no opened-at key. Resolve the historical attempt by its recorded timing and retained identity, and refuse ambiguity rather than letting a later live record redefine the break. This is part of safe origin lookup, not permission for a new triage subsystem.

## Q4: explicit SKIP before a checkpoint skill runs (#430)

### Pick, reason and cost

**D4. Resolve an unarmed skip target inside the existing checked transition.** On the explicit SKIP action only, when no live gate exists, resolve the current effective checkpoint from the locked state snapshot and derive a transient target bound to its blueprint, index, skill and phase-entry time. Apply the existing checked skip transition and record the normal skipped outcome and advancement once. Never persist an awaiting-approval gate merely to make this action possible.

If a live gate exists, keep its current stopped/stale/entry checks. Require `checkpoint: true`, valid effective phase selection and a real entry timestamp for the derived target. Preserve `approval_required`, special intake and existing verification restrictions. No new completion or deliverable is demanded from a skill deliberately skipped before it ran. APPROVE continues to require its real completion gate and existing checks.

Cost: remove the no-gate SKIP veto in both the prompt handler and `resolveCheckpointGate`, and extend `resolveGateTransition` to resolve this one permitted target. Keep state mutation, outcome recording, advancement and next-gate arming in its existing lock.

### Rejected options

- **O1. Arm every checkpoint at entry.** Makes unfinished work appear ready for approval and changes every checkpoint's lifecycle.
- **O2. Hand-edit phase or advance through a later skill's skipped_phases.** Avoids the checked transition and loses a durable operator outcome.
- **O3. Add a separate skip script or persist a temporary gate before validation.** Duplicates transition policy or leaves a stale approvable gate if the operation fails.
- **O4. Treat an absent gate as a successful no-op.** Reports success while the workflow remains blocked.

### Evidence

- **operator, 2026-10-27:** intake #430 reports a Lens checkpoint whose skill cannot start and therefore cannot arm its completion gate.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/userprompt/userprompt-controls.ts:204` refuses no-gate SKIP. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:217` arms only manual checkpoints on entry; `resolveCheckpointGate` at `:484` also returns early without a gate.
- **better-than-training, inspected 2026-10-27:** the same module's `resolveGateTransition` at `:279` already owns locked phase matching, stopped/approval-required/entry checks, skipped outcomes, phase advancement and next manual-gate arming. The posttool path arms ordinary checkpoints only after completion.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/tests/checkpoint-skip.test.ts:492` explicitly expects no-gate refusal, including a worker checkpoint. That expectation must narrow to invalid/non-checkpoint cases, with positive coverage for a valid unrun checkpoint.

### Pitfalls and what removes them

- **R14. Approval accepts unfinished work.** Keep derived targets local to the skip action. Prove APPROVE without a completion gate neither advances nor creates one.
- **R15. SKIP bypasses an existing stopped or stale gate.** Never replace a present invalid gate with a derived one. Existing refusals remain authoritative.
- **R16. Race or duplicate command advances two phases.** Derive and advance under the current lease/progression lock. A repeated SKIP judges only the new current phase under the normal rules.
- **R17. An unrun phase commits unrelated files.** Retain the current no-completed-output behavior. Skip is recorded as skipped, not as a fabricated completed dispatch.

### Question missing from the fork

Should SKIP bypass existing failed deliverable checks on an already-run checkpoint? My pick does not authorize that change. The reported case is no completion gate because the skill never ran.

## Q5: update of the existing analytics record (#445)

### Pick, reason and cost

**D5. Extend the existing analytics producer's targeted route with one declared record output.** Declare exactly `/.spec/shared/business/integrations/google-analytics.yaml` in `arch-create-analytics-config` produces. Admit that path through the existing `outputs.business_paths` lane, and let the targeted route record operator-confirmed analytics decisions and public identifiers. Extend its current artifact-only domain contract deliberately to include this record.

Read the existing YAML, validate the operator-supplied change, update only the specified analytics fields, preserve the other record values, and report the change through the normal log. Reuse existing public-ID validation rather than inventing another GA4/GTM regex. Neither plan nor an ordinary producer dispatch should implicitly change a business decision. Use the existing targeted route for this local update without running credential checks or provider API operations. Preserve plan/apply boundaries.

Cost: one produces declaration, the targeted input/procedure contract and a real admitted-dispatch/write proof. The business write gate and create-only admin lane need no new branch. Keep the business record as the authoritative public-ID source already consumed by the build.

### Rejected options

- **O1. Open all business writes after info-gathering.** Removes the existing boundary far beyond the reported need.
- **O2. Turn admin-add-business-records into an overwrite lane.** Discards an intentional create-only invariant and grants arbitrary record editing.
- **O3. Add a general business-record editor or permission subsystem.** One demonstrated analytics update already has a domain owner and declared-output mechanism.
- **O4. Reset the walk to info-gathering or move the ID to another copy/.env.** Replays unrelated work or bypasses the existing build input. Public analytics IDs are not credentials.

### Evidence

- **operator, 2026-10-27:** intake #445 reports an existing declined/null integrations record and a subsequent operator choice with a known GA4 identifier. No consumer record inspected here.
- **better-than-training, inspected 2026-10-27:** `.claude/hooks/validation/business-write-gate.ts:263` matches declared producer paths exactly. `decideRecordLaneWrite` at `:305` intentionally refuses edits/overwrites. `decideBusinessWrite` at `:341` already allows declared producer writes separately while preserving from-client/path restrictions.
- **better-than-training, inspected 2026-10-27:** `admin-add-business-records/SKILL.md`, **Purpose**, **Step 1: Check Each Target**, and **Constraints**, consistently specify missing records only. No change to that contract is justified.
- **better-than-training, inspected 2026-10-27:** `arch-create-analytics-config/SKILL.md` frontmatter **produces** lists six analytics artifacts, no business record, and already advertises a targeted route. Its `targeted/apply-change` subroutine, **Domain Notes**, currently restricts edits to those artifacts and forbids live API changes. A produces addition alone would not complete the procedure.
- **better-than-training, inspected 2026-10-27:** `dev-build-astro/subroutines/analytics/apply-config.md`, **2. Resolve Public Analytics ID**, consumes `ga4.measurement_id` or `gtm.container_public_id` from that record and references `scripts/analytics-id-rules.js` as its validation authority. It explicitly says public IDs do not belong in `.env`.

### Pitfalls and what removes them

- **R18. Declared permission exists but no usable sanctioned route does.** Prove the full handoff admission, targeted dispatch, existing-file update and consumer read, rather than unit-testing the path matcher alone.
- **R19. Updating GA4 overwrites unrelated facts or inferred choices.** Supply the confirmed field changes, preserve the rest of the parsed record, and test a record containing existing GTM/other fields.
- **R20. The new output grants general business editing.** Keep one literal produces path and exact declared output. Prove unrelated business/from-client paths and admin overwrite attempts remain refused.
- **R21. Recording known public IDs launches provider work.** Keep the targeted update local and preserve the existing no-live-API constraint. API credentials or an analytics apply election are not prerequisites to recording this operator decision.

### Question missing from the fork

Does the intended scope include records beyond analytics? The only demonstrated ownerless update is this integrations file. My pick settles that case and leaves general business-record mutation outside scope.

## Read-only verification and limits

Ran Bun `1.4.4` through stdin, importing only existing APIs and using in-memory inputs. Observed: complete/FAILED parses as FAILED, complete/DONE plus FAIL prose parses as DONE, pooled identity resolves to the handoff worker, and live stop obligations accept the two cases recorded under Q1. No provider call, paid launch, implementation test suite or consumer replay ran. These are source-grounded design notes, not a claim that any reported failure is fixed.
