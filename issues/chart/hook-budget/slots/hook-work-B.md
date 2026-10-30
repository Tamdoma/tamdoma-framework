# Slot B: hook-work blind notes

Baseline: HEAD `4561e7959c`, 2026-10-29. Read the intake, Question/Carries, named process section and relevant source/history. No other consultant's fork notes were read. E1 means a current-head scratch observation, E2 inspected source or primary documentation, E3 historical/reporter evidence. Dates below are 2026-10-29 unless stated otherwise.

## Q1: learn host denials without replaying the whole transcript

### 1. Pick, reason and cost

**D1: Keep one incremental transcript reconciliation at admission, shared by denied-dispatch retirement and slot-call liveness.** Preserve the existing structured `toolDenialKind` decision. Admission must reconcile before unfinished-record and capacity checks. It cannot depend on an optional future callback.

Record a byte checkpoint for a newly admitted call before returning from PreToolUse. Read only unconsumed complete JSONL records on subsequent reconciliation. Persist the consumed position and relevant per-call result together with the existing state mutation. Remember both terminal denial and terminal non-denial, so a completed normal call does not remain a permanent scan target. Claims need only the terminal-result fact; retirement additionally needs a recognized denial stamp and no conflicting execution evidence. Use session + tool_use_id + transcript identity, never a bare id or the last error message.

This replaces repeated history reads with work proportional to newly appended evidence. Cost: a small amount of bounded stream/call metadata and boundary handling. Do not add a daemon, watcher, database or separate outcome history. Preserve the previous one-pass-per-transcript property while changing the start position.

For existing records without a checkpoint, use a deliberate one-time bootstrap through the existing outside-hook reconcile/close invocation. A 132MB initial scan is not made safe by calling it “one time” inside an 8s hook. Missing bootstrap evidence must produce a specific recovery instruction and remain blocked, not discard records.

### 2. Rejected options

- **O1.1 Event-time callback as the sole source:** permission rejection is not universally delivered to PostToolUseFailure or PermissionDenied. Adding the latter handles only part of the present denial vocabulary and adds host-version/configuration work without removing the transcript requirement.
- **O1.2 Filter completed/claimed records, keep full scans:** useful target narrowing, but one still-running or unanswered call reads to EOF repeatedly. Filtering also must not silently discard denial-versus-receipt conflicts.
- **O1.3 Only move reconciliation to phase close:** too late for reusing the same handoff or slot and for the session claim cap. These decisions happen at admission.
- **O1.4 Parse error wording or treat every failed result as “never started”:** execution failures are not admission denials. This would erase real work and its verification obligations.
- **O1.5 Raise the admission timeout:** preserves cost growth and conflicts with the carried fail-closed/8s admission decision.

### 3. Evidence with tier, source and date

- **E2:** `hook-state-tracking.ts`, DENIED_DISPATCH_KINDS recognizes permission-rule, user-rejected and three auto-mode denial forms. `denialKindsForTranscript` reads from the beginning; `reconcileDeniedDispatchesInState` gathers every attributed record. `denialConflict` preserves records with receipt/fork/claim/completion evidence.
- **E2:** `claimSlotDispatch` independently calls the same transcript reader to establish whether a claim's tool call has ended, then rechecks the exact tool_use_id under the mutation lock. This must consume the same incremental result facts, or this chart leaves another historical scan at slot collision.
- **E2, primary docs:** PostToolUseFailure excludes permission denials. PermissionDenied covers auto-mode rejection, not manual rejection or deny rules. PermissionRequest precedes a decision and lacks tool_use_id. PostToolBatch documents serialized model-facing output, not the structured denial discriminator this code uses. Therefore no documented universal typed callback replaces the current evidence source. [Claude Code hooks reference](https://code.claude.com/docs/en/hooks#posttoolusefailure), [PermissionDenied](https://code.claude.com/docs/en/hooks#permissiondenied), [PermissionRequest input](https://code.claude.com/docs/en/hooks#permissionrequest-input), [PostToolBatch input](https://code.claude.com/docs/en/hooks#posttoolbatch-input).
- **E3:** denied-scan-single-pass's delivered implementation report proves one streamed pass replaced one pass per dispatch, with retirement/conflict semantics retained. It did not bound repeated admissions by transcript suffix size. #476 supplies the later 132MB/11s profile.

### 4. Pitfalls and what removes them

- **R1.1 Dropped evidence at file boundaries:** checkpoint only complete records, in byte units. Retain an unfinished line for the next read. Parsing failure cannot advance beyond unprocessed evidence or imply a terminal result.
- **R1.2 Replaced/truncated transcript:** bind the checkpoint to the file identity and detect incompatible length/identity. Require reconstruction outside the timed hook rather than silently starting from the new EOF.
- **R1.3 Parallel hooks and retries:** inspect bytes outside the strict state lock where possible, then verify the checkpoint and attempt identity when applying results. A stale observation must not release a replacement claim. Keep the existing exact-call release invariant.
- **R1.4 Shared transcript misattribution:** session and caller transcript remain part of lookup. Preserve first matching result semantics and the existing conflict behavior. No caller may infer denial from an unreadable file.
- **R1.5 New machinery that grows forever:** retain only progress and result facts still needed by live records/claims. Historical attempt retention remains Q2's separate dependency.

### 5. Missing question

**Q1a:** What is the supported upgrade procedure for an already-blocked long session with existing dispatches but no checkpoint? Name its one-time outside-hook bootstrap command and demonstrate that a resumed admission does not repeat the bootstrap. Do not require the operator to edit hook state.

## Q2: other growing admission costs

### 1. Pick, reason and cost

**D2: Include the remaining known transcript readers and unnecessary admission I/O. Keep proof-bearing hashes. Separate historical-retention work by its actual dependency.**

- **A2.1 Transcript tail/interval work:** replace sessionTranscriptEnded's full-file split with a bounded-memory reverse line read. Include latestVersionStamp and findInlineInterval from the earlier chart's residual list: the former seeks the newest version-bearing record, the latter needs only its named interval. Read toward the required evidence, not parse unrelated history. Share Q1's relevant offsets where they establish the same boundary. Cost: small readers/offset reuse, no parallel transcript-index subsystem.
- **A2.2 Registry:** stop walking skill implementation bodies to discover the catalog's SKILL.md files. Preserve catalog names, aliases, first-registration semantics and symlink fixture support. Keep per-process memoization; do not add a persistent registry cache or another generated authority. This cost grows with catalog/body size, not with the session transcript.
- **A2.3 Baseline:** retain SHA-256 capture of pre-existing dirty output files. `resolveStepOutputs` already selects work.items paths before the broad deliverable_dir. Use that existing narrower contract where a handoff falsely declares the whole network while owning a smaller unit. If a dispatch really owns that root, hashing its dirty files is required work, not a dispensable scan. Profile before changing those producers. No new write-interception ledger or metadata-only hash shortcut.
- **A2.4 State:** remove demonstrably unnecessary repeated reads/writes at existing atomic boundaries, but do not invent a whole-admission transaction or blindly prune attempt_records. Historical baseline/snapshot removal depends on phase-validity defining when residue, close and commit ownership no longer consume it. Keep that dependency explicit. #479 is not delivered merely because Q1's reader became fast.

### 2. Rejected options

- **O2.1 Universal “admission is constant-time regardless of inputs”:** impossible while safe admission must inspect actual dirty outputs and current obligations. The defensible bound removes repeated historical work and scales with the work being admitted.
- **O2.2 Drop baselines or move their capture until after execution:** loses evidence of which dirty bytes preceded the dispatch and can claim unrelated work. Existing ownership checks require that evidence.
- **O2.3 Delete history by age/count:** a still-referenced earlier attempt can be essential to replacement or ownership. Retention follows consumers, not a guessed TTL.
- **O2.4 Disk registry cache, background indexer or storage-platform migration first:** adds invalidation and deployment paths before eliminating traversal and duplicate work. Warm in-process cache alone also does not span fresh Bun hook processes.

### 3. Evidence with tier, source and date

- **E2:** `hook-state-tracking.ts`, sessionTranscriptEnded reads the whole file for its last nonblank line. `effort-evidence.ts`, latestVersionStamp and findInlineInterval call readTranscriptEntries over the whole transcript. Earlier denied-dispatch-scan/CHART.md, Off route, names all three as residual work.
- **E2:** `skill-registry.ts:106-124` recursively enters every directory; buildSkillRegistry parses each discovered SKILL.md. Its cache lasts 5s within one process.
- **E1, scratch clone:** recursive and direct catalog discovery both found exactly 94 files, with no extras in recursive discovery. One warm run: recursive discovery 17.0ms, direct discovery 0.29ms, full registry build 25.6ms. `/tmp/hook-work-B-registry.log` retains the output. These timings do not explain or refute the reporter's 1.8s loaded-host profile; they identify a removable traversal, not a promised end-to-end saving.
- **E2:** step-baseline.ts, resolveStepOutputs/captureStepBaseline/readBaselineBytes; declared-output-window.ts captures before mutation and skips capture when git automation is disabled. It hashes dirty files reported by git under selected roots, not literally every network file.
- **E2:** preserveAttemptRecord copies baseline and terminal_snapshot; mutateHookStateStrict reparses and persists the full state. residue-triage.ts hardBreakReplaced, advance-phase.ts attempt evidence, and step-commit.ts predecessor ownership read those historical records. Their retention cannot be changed independently.
- **E3:** #479 gives 10.6MB state and inclusive profile costs. Final proof should exercise complete admission at that scale in scratch, including actual selected roots and state mutations, with matching verdicts. Do not add overlapping inclusive timings as independent totals.

### 4. Pitfalls and what removes them

- **R2.1 Tail does not mean fixed last N bytes:** a long last line or intervening unstamped entries may hide the needed marker. Scan backward in chunks until the relevant boundary, with bounded memory, rather than guessing absence.
- **R2.2 False narrow output authority:** only use declared unit paths that contain all writes the worker actually owns. Narrowing commit sources must not accidentally remove write authority or required shared outputs. The existing helper is the first authority to reuse.
- **R2.3 Stale registry:** preserve explicit invalidation for tests/current process and current-file reads across fresh hook processes. Avoid a cache whose key ignores edited or added skills.
- **R2.4 Snapshot deletion changes ownership:** settle retention with phase-validity, then remove unused hot history. Keep unresolved/current evidence. Do not hide remaining state growth by marking #479 closed after a transcript-only microbenchmark.

### 5. Missing question

**Q2a:** Does hook-budget own the dependent hot-state retention implementation after phase-validity supplies the rule, or does phase-validity deliver that code too? Choose one owner and keep #479's source ownership attached until the full admission scenario passes.

## Q3: execution location for declared verification gates

### 1. Pick, reason and cost

**D3: Keep the existing shared synchronous completion owner and give the two normal completion hooks a budget that covers their declared work. Keep PreToolUse at 8s.**

This differs from my opening-map preference for moving gates. After inspecting the host contract and replay locking, moving a working terminal-completion protocol is more code than correcting its configured execution budget. The fork offers a timeout change as an option; the carried timeout lock applies to admission, not these completion hooks.

Set PostToolUse Skill completion and SubagentStop completion to a budget above the current worst sequential gate allowance plus completion overhead. **900 seconds is a defensible current value:** scratch inventory of the actual gate JSONs finds dev-build-astro highest at 740s/18 gates; the next is dev-build-emdash at 330s. This is finite bounded work declared by the product, unlike Q1's repeated ever-growing history scan.

Cost: two configuration changes and cheap functional coverage that completion budgets exceed shipped gate allowances. Preserve run records, terminal evidence, gate ownership, direct-mode behavior, claim/idempotency and progression. No new pending-completion protocol, mandatory replay round, background runner or scheduler. The real cost is waiting for checks the workflow already requires, not extra verification execution.

**Do not claim live-host proof from documentation:** a representative real fork that exceeds 8s and writes its final gate record must confirm the chosen host configuration before delivery. No fresh paid Claude invocation was made in this consultation.

### 2. Rejected options

- **O3.1 Raise only PostToolUse, or raise completion to 20s/600s arbitrarily:** fork completion is in SubagentStop, and 600s is still below the current 740s sequential allowance. Select the budget from the work, not from the symptom's first fast gates.
- **O3.2 Mandatory recheck/phase-close execution:** viable if there is an independent requirement that completion hooks return quickly, but that requirement has not been established. Today recheck holds the lease lock around replay, selects claimed/suspended records and uses a five-minute claim-live rule. Making it the normal owner requires changing those semantics, covering direct mode, and preventing a second suite. It is not just moving one function call.
- **O3.3 Worker invokes completeDispatch before stopping:** completeDispatch closes output authority, claims completion and can advance progression. Calling it while the worker is still live risks premature completion and a later duplicate stop path. Running a gate helper alone would still require a new receipt/consumption contract.
- **O3.4 Async hook/detached process:** adds completion races, cancellation and lifetime ownership. A background task cannot itself stand in for the current blocking verdict. No new scheduler is justified.

### 3. Evidence with tier, source and date

- **E2:** settings.json currently gives both normal completion hooks 8s. subagentstop-skill.ts:144 calls completeDispatch. skill-completion.ts:335 synchronously runs verification gates, each with its own timeout at :1592. finalizeDispatchRecord preserves outcome and evidence; the same path serves inline/direct and fork completion.
- **E1, scratch source inventory:** maximum sum across the shipped skill verification-gates.json files is 740000ms, not 900000ms. `/tmp/hook-work-B-gate-budgets.log` retains the inventory. This counts timeout defaults where absent. It is an upper allowance, not a measured execution time or complete allowance for all non-gate completion work.
- **E2, primary docs:** command hooks have a configurable seconds timeout; 600s is the documented default. The timeout section describes cancellation at that configured value. The reference does not state a 600s cap for PostToolUse/SubagentStop. This supports a larger setting but is not a measured 900s host run. [Common fields](https://code.claude.com/docs/en/hooks#common-fields), [Timeouts](https://code.claude.com/docs/en/hooks#timeouts).
- **E2:** recheck-completion.ts:628 holds withLeaseLock around replay; eligibility at :576 refuses a live claim for five minutes. session-lease.ts has a 5s lock-acquisition timeout and 10s stale-lock threshold. Moving minutes of gate execution into this normal path requires examining that interaction, not assuming the CLI location makes it safe.
- **E2:** workflow/orchestrator/verification.md, Deterministic Deliverable Verification, currently assigns verification and progression to completion hooks. D3 preserves that contract. Moving ownership would also require an explicit contract change.

### 4. Pitfalls and what removes them

- **R3.1 A future gate outgrows the host budget:** derive the configuration check from actual gate declarations, not a copied skill list or an exact 900 literal. Include non-gate completion overhead in the chosen margin. A budget increase must not bypass per-gate deadlines.
- **R3.2 Hidden outer host limit:** confirm a real fork's full completion sequence on the supported host. If the host demonstrably cannot supply the required budget, adopt O3.2 explicitly, with claim/pending/lock/direct-mode behavior designed together. Do not ship a nominal setting that the host clamps.
- **R3.3 Timeout/crash still leaves a claimed attempt:** preserve recheck as recovery for interruption, not as a mandatory second verification pass. Existing close must continue refusing missing gate evidence.
- **R3.4 Slow gates turn into success-shaped errors:** keep missing run records and failed gate outcomes blocking. Enlarging the allowed runtime changes no pass/fail criterion and does not authorize acceptance of unrun checks.

### 5. Missing question

**Q3a:** Is a short completion-hook return time an actual operator requirement, or only the current 8s setting? If it is required, record the concrete latency requirement before selecting O3.2 and paying for its changed execution protocol. Otherwise D3 is the smallest repair.

**Q3b:** What covering grant and retained artifact will prove the actual fork completion beyond 8s on the supported Claude Code host? A module invocation cannot establish that the harness honors the new setting.
