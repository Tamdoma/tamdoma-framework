# Work C evidence: held-file-list leaf review

Base: aeb0b7f825. Read brief.md + design.md, checked against live code.

## Defects

### D1 (HIGH, criterion 2; missed consumer) — sweep evidence must live inside deleteBlueprintPhaseRecords
- File+fn: .claude/hooks/infrastructure/hook-state-checkpoint.ts deleteBlueprintPhaseRecords (l.740), called from advance-phase.ts decide (l.927), resolveGateTransition (l.467), AND .claude/hooks/posttool/posttool-core.ts checkedProgression (l.479) — a third sweeping mutation on the hook auto-advance route, not an owned surface.
- It deletes records of every swept phase outside the entered slot, not only the closing phase's. In decide, records (l.855 blueprintPhaseRecords) holds only args.from-phase entries; its commitSourcesFor loop covers only those. Other swept phases' completed records are deleted with no evidence captured.
- deleteBlueprintPhaseRecords returns string[] keys only; deleted record objects are needed for frozen/frozen_error/baseline/unproven. All 3 call sites ignore the return; it can yield records or apply the transform inline.
- If the writer is placed per the literal brief (decide + resolveGateTransition only), auto-advance still silently drops holds — the same class this leaf fixes. Criterion 2 as worded still passes (tests only advance+checkpoint), so severity rests on the missed-consumer class.
- Derived per deleted record: skill = record.skill; step = record.work_identity?.phase else blueprintHandoffForRecord(record).phase (SkillDispatch has NO phase field — implementer must not guess it); commitKey = dispatch:<window_key>:<opened_at> form; unproven roots via commitSourcesFor(record, resolveStepOutputs(handoff)).

### D2 (MEDIUM, criterion 1) — catch-path exit cannot see enumerated holds
- File+fn: step-commit.ts commitStepOutputs (l.366–490). holds/heldPaths/unprovenRoots are declared inside try (l.376–378); the catch (l.486–488) is the fifth git-failure exit and covers the strict-write path itself. A state-lock failure after enumeration returns 'git-failure' with no reachable holds — writing the list there needs hoisting, which the draft does not say.
- The four in-try git-failure exits (l.419, 445, 465, 470) all have holds + unprovenRoots populated in scope — writer-before-exit is buildable. 12 return sites total after the holds declaration.
- Design's "lines 366 to 476" span is stale: function ends at l.490; exits at 477–484 sit past the cited bound. Advisory only.

### D3 (LOW-MEDIUM, criterion 1) — unlisted test file asserts removed stderr
- File: .claude/hooks/tests/step-commit-baseline.test.ts — captureStderr asserts 'held'-bearing lines at l.297, 331, 405, 475, 505, 548, 581. Removing printHolds breaks all seven; the file is not among the leaf's named test surfaces (step-commit.test.ts, step-commit-disposition.test.ts, phase-advance-decisions.test.ts, checkpoint-skip.test.ts all exist). Plan must add it.
- phase-advance-replays.test.ts:695 and effort-evidence-reconcile.test.ts:384 assert only the [step-commit] prefix — survives (other stderr lines remain). No non-test code parses the "held:" stderr text.

### D4 (LOW, criterion 4) — ignored-file fixture only constructible one way
- "Held file then ignored" stays listed ONLY via: untracked file enters the list, then a .gitignore rule is added. It stays untracked and not in HEAD -> stays listed. A TRACKED file ignored later remains tracked (gitignore never untracks); if clean it LEAVES by the rule — the criterion's wording invites a fixture that cannot stay listed. Implementer needs the untracked-first sequence; brief does not say so.

### D5 (LOW, criterion 6) — stored notice_line is print-time-stale by design
- finalizeDispatchRecord (skill-completion.ts ~l.737) formats the line and stores it as record.notice_line; takeCompletionNotices emits it in a later hook process (posttool-skill.ts ~l.280; userprompt-controls drainCompletionNotices). The held list appended at finalize reflects commit time, not emit time. Placement in finalizeDispatchRecord is the correct buildable answer; flagging so the guess is named.

## Passing checks (no defect)

- Check 1 premise false: StepCommitArgs already carries skill, step, blueprint, index, total, commitKey, files, unproven — no record lookup needed for criterion-1 fields. disabled check (l.368) precedes enumeration; loadGitConfig().enabled is importable by sweep writers for criterion 5.
- Check 2: commitSourcesFor (step-baseline.ts:102) is pure — reads record fields only, no git, no state writes; safe inside withProgression callbacks. resolveStepOutputs needs a ParsedHandoff (blueprintHandoffForRecord), per record; file IO inside the mutation is existing behavior.
- Check 3: handleCheckpoint (l.140), handleCheckpointOverride (l.214), resolveCheckpointGate (exported via hook-state.ts:206) all exist; output channel is writeHookSpecificOutput additionalContext; resolveGateTransition calls commitStepOutputs synchronously in-process before the hook output is written -> printed list is post-commit. advance-phase main prints 'advance-phase: from -> to' stdout then commits (l.990–1002); reader appends after. formatCompletionNotice is pure; reader call belongs in finalizeDispatchRecord. posttool-skill.ts is NOT a missed surface — it only emits the line assembled in the owned file. record-residue-acceptance.ts exists at .claude/workflow/scripts/ and mutates hook state via mutateHookStateStrict — precedent confirmed. admin-project-status/SKILL.md has a '## Process' section (l.15).
- Check 4: two distinct lock files. Lock order documented in session-lease.ts header: lease lock -> hook-state lock. mutateHookStateStrict inside withLeaseLock is the sanctioned order (withProgression itself runs inside withLeaseLock in main/resolveGateTransition). Nested mutateHookStateStrict inside a withProgression callback waits ~5s then throws (acquireLock, hook-state-core.ts) — so the reader must never run inside decide/resolveGateTransition; all four print points sit outside mutations, safe. tryMarkStepCommitted inside commitStepOutputs proves sequential (non-nested) strict mutations in one flow are fine; commitVerifiedStepOutputs during completion runs under at most the lease lock — reader-in-notice-path is safe.
- Check 5 partial: see D3.
- Check 6 other items: root-gone vs root-empty ordering is buildable (porcelain -uall empty -> drop; gone+untracked -> missing flag once then drop). Prune-on-read covers commit-through-advance-then-edit. Criterion 4 readable as written.
- Check 7: HookStateData has index signature + step_commits precedent; preserveStrictOwnedState is private in hook-state-core.ts, extend with the same undefined-or-delete pattern. Failed-enumeration fact shape: no existing type; Taken pins 'kept distinct' only — key/shape is implementer latitude. A throw inside the writer lands in catch -> 'git-failure', preserving 'never throws'.
