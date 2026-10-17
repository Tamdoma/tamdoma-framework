# Check retirement: blind notes B

2026-10-16. These are proposals, not edits to checks or lifecycle rules. Only this return was written. No runtime `.spec/orchestrator` state was inspected. Current admission Taken governs: no new repair-round cap, and the pilot counts the existing loop as it runs.

## Q1. What should a check record?

### 1. Pick, reason and cost

Separate the check's purpose, the observed block, and the reviewer's judgment. A block is not itself a real catch. An operator accepting residue is not itself evidence of a false positive.

Use existing homes rather than a new check registry:

- **R1 — Purpose:** the check's owning implementation/test or existing contract declaration names the concrete prohibited outcome, its scope, a valid variation, and the evidence for keeping it. The implementing leaf names its owner and first review point in its report. Do not copy these facts into every consumer or require a new exact comment format.
- **R2 — Event:** the dispatch/verification record supplies time, code or finding identity, code revision, attempted skill/route or check command, affected artifact identity, and a pointer to the full diagnostic. Preserve the rejected artifact or its relevant diff in the existing run/leaf evidence. Do not infer validity from a truncated console line.
- **R3 — Judgment:** the existing pilot ledger gains a linked reviewer note for a block when needed: requested outcome, what was rejected, actual defect or valid variation, evidence, reviewer/date, and cause. Reuse the separate pilot reviewer, not the worker. Unknown remains unknown. No exact cause-word validator.

The smallest useful entry is one event reference plus one evidence-backed judgment. Derive “last confirmed real catch” from dated reviewed events for the same check behavior, rather than maintaining another mutable timestamp. Show “unknown/no observed catch in this window” when evidence is absent, not “never useful.” Keep real-run catches separate from deliberately injected bad cases. A functional regression case shows capability, not a production catch.

The hook/check runner records facts when it refuses. The orchestrator attaches the event to the existing run ledger, including refusals before a dispatch record exists. The independent reviewer labels repair rounds as already required and reviews linked block evidence at the pilot review. Repeated attempts against unchanged bytes remain distinct events for cost, but are one underlying defect for effectiveness. The operator resolves disputed judgments and decides enforcement changes.

Cost: capturing durable evidence and reviewing it. Start with the pilot checks and checks changed by a leaf. Do not backfill every historical check or add an evidence-completeness gate that blocks work.

### 2. Rejected options

- Count every red as a successful catch: malformed inputs, environment failures and blocks on valid work have different implications.
- Have the blocking code classify its own correctness: it cannot independently judge whether its contract is justified.
- Use residue acceptance as the false-positive label: the operator may knowingly accept a real defect.
- Add a mandatory registry, comment grammar and last-catch timestamp to every check: this creates a second contract-maintenance problem.
- Depend on current mutable hook state as a historical ledger: reruns and acceptances can replace or clear it.

### 3. Evidence: tier, source and date

**Operator, read 2026-10-16:** `slots/map-brief.md` requires functional judgment rather than exact prose and asks for fewer unproductive repair rounds. Pilot Taken 1a/4a already supplies the cause categories and independent reviewer. Admission Taken requires every retained pre-work check to state its defect. These govern the proposed record, without adding another classifier.

**Practitioner, read 2026-10-16:** Rob Ewaschuk, Google's production SRE account, [Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/), distinguishes symptoms, diagnosis and actionable interruption. Noise makes real problems harder to see. Google's testing practitioners, [Software Engineering at Google, chapter 12](https://abseil.io/resources/swe-book/html/ch12.html), argue for behavior-focused tests that survive valid implementation changes. Both support recording the rejected outcome, not celebrating a trigger count. Monitoring advice does not justify weakening approval controls: a preventive guard must stop the prohibited action before an observable incident exists.

**Better-than-training, code and records inspected 2026-10-16:**

| Ref | Where evidence exists today | What it establishes and what it does not |
|---|---|---|
| E1 | `.claude/hooks/infrastructure/hook-logger.ts:41` and `:279` | `emit` sends BLOCK/ERROR to stderr and truncates the rendered line. `pushBlock` also retains a structured diagnostic in the in-memory rule result. This is a refusal signal, not a persistent judgment that the work was defective. |
| E2 | `.claude/hooks/infrastructure/enforcement/engine.ts:136` and `:169` | Rules merge diagnostics and normally stop on the first blocking rule. An unobserved later rule was not necessarily run. A count of successful dispatches is not a per-rule exposure count. |
| E3 | `.claude/workflow/scripts/contracts-verify.ts:55,1225,1231` | Reports include findings and render path/line/kind/message to command output with an exit status. The command does not establish true/false positives. Retain the invoking check's log and code revision in leaf evidence. |
| E4 | `.claude/hooks/infrastructure/log-facts.ts:20,67,401`; `.claude/hooks/posttool/skill-completion.ts:253,294,374` | Run logs hold outcome, coverage, units and inventory. Completion records failure evidence against a dispatch. These describe the attempted work and failure, not independent validation of the check's decision. An admission refusal may precede any worker log. |
| E5 | `issues/log.jsonl:1-6` | Lifecycle moves carry timestamp, leaf, phase transition, attempts, fix_rounds, verdict and head. These permit leaf-repair accounting. They do not name every Skill refusal or its cause. Do not attribute a fix round to a particular guard from these rows alone. |
| E6 | `issues/merge-attempts.jsonl:1-3` | Merge-attempt identity, tested revision, outcome, elapsed interval and pressure are recorded. A held merge is not proof of a bad check or wasted repair. Its actual verification log is needed. |
| E7 | `.claude/hooks/infrastructure/residue-triage.ts:145,172,186,231` | Triage records leftovers, checker complaints, unrun checks and hard breaks. Operator answers include words, identity, date, evidence revision and bindings. Unrun checks and hard breaks cannot be accepted as “good enough.” |
| E8 | `.claude/hooks/infrastructure/residue-triage.ts:259,433` | Clean reruns can clear leftovers. Acceptance is checked for current artifacts/bindings/phase. This is scoped disposition of a run, not check retirement or a durable history of every complaint. |

I did not open the runtime state files to inspect individual triage answers. The evidence above is the recording implementation plus permitted repository records. No historical last-real-catch date can be honestly reconstructed from these surfaces alone without reviewing the underlying cases.

### 4. Pitfalls, valid variation and removal

| Mechanism | Defect prevented | Valid variation it accepts | Removal when no longer useful |
|---|---|---|---|
| R1 purpose beside owner | A check remains blocking without a defensible outcome | Different wording, implementation and file location preserving the outcome | Delete with the check, or consolidate into its replacement's existing contract |
| R2 event plus artifact reference | A block cannot be diagnosed, or stale evidence is misattributed | Equivalent paths and valid alternative artifacts | Retire duplicate capture when the normal run log preserves the same evidence. Keep historical proof required for a decision |
| R3 independent judgment | The worker/check author marks its own friction as correctness | Unknown and disputed causes, expressed naturally | End pilot-specific review with the pilot. Later review only relevant events when a check is reconsidered |

Check revisions matter: a catch from before a predicate changed is historical evidence, not proof that the current predicate catches it. No secrets or full environment dumps belong in the evidence. Preserve just the artifact facts needed to reproduce the decision. Missing evidence prevents a conclusion, not an unrelated dispatch.

### 5. Missing question

How long are the full rejected artifacts and verify logs available? The implementing leaf should retain the pilot's evidence through its widening decision. If an older artifact is unavailable, mark the classification unknown rather than reconstructing certainty from a summary.

## Q2. Who reviews quiet checks, and when?

### 1. Pick, reason and cost

The independent reviewer proposes keep, advisory note, or retire. The operator decides any change to blocking behavior. The check's maintaining leaf implements that explicit decision with a functional negative case and a valid variation, then the pilot observes escaped defects. The worker cannot disable a check simply because it blocks its task.

Define “a while” as a **review prompt after 30 calendar days since introduction or the last review**, considered at the next operator-led maintenance/chart session. Review the pilot checks at the paired-run decision even if sooner. These are proposed administrative intervals, not researched safety thresholds. No cron, TTL, automatic demotion, or calendar-triggered block. A confirmed block on valid work, a replacement loader, or removal of the relevant code path warrants review immediately.

At review, show actual exposure where known: eligible executions, observed blocks, confirmed catches, valid-work blocks, unknowns and known escapes. If exposure is absent, “quiet” means unmeasured. Do not retire an infrequently used check for failing to catch a defect in a period when its protected operation never ran.

Outcomes:

- **D1 — Keep:** it uniquely prevents a concrete prohibited outcome, or equivalent protection has not been proved. Explain what evidence would permit a later change.
- **D2 — Advisory note:** the issue needs judgment, and hard failure rejects valid alternatives. Put a short prompt at the existing reviewer step with the artifact and outcome to inspect. No required sentence or acknowledgment token. The operator explicitly accepts that this is judgment, not guaranteed prevention.
- **D3 — Retire:** the bad state is no longer reachable, another running boundary fully covers it, or the asserted requirement is not a real requirement. Delete the obsolete checker, its exclusive metadata and tests together. Preserve the behavioral regression case in the surviving owner's tests when the defect remains possible.

Approval, identity and target checks do not expire for silence. Their value is preventing a rare unauthorized action. Keep them unless the dangerous path is removed or an equivalent pre-action protection is demonstrated, including an authorized variation and a refused unauthorized attempt. No live unauthorized operation is needed to test refusal.

Cost: a small decision at an existing review session, not a new operational service. The operator remains the bottleneck for enforcement-policy changes, deliberately.

### 2. Rejected options

- Automatically demote after N days or zero catches: frequency is not severity, and the denominator may be zero.
- Require a fresh real incident to justify every guard: this rewards preventable escapes and penalizes successful prevention.
- Retire on a high false-positive ratio alone: a redundant implementation may need replacement while the underlying protection stays.
- A mandatory calendar review that blocks merges when overdue: it recreates the problem this fork addresses.
- Replace every retired check with a reviewer note: unnecessary notes also accumulate. When the mechanism is impossible, remove the reminder too.

### 3. Evidence: tier, source and date

**Operator, read 2026-10-16:** admission Taken 1.2 preserves authority/state protections in both pilot arms. Pilot Taken 3 requires the outcome set and held-out variant to continue catching defects and restores the old boundary on escape. Check-retirement asks for operator-controlled blocking changes. My 30-day review prompt changes none of those controls.

**Practitioner, read 2026-10-16:** [Ewaschuk's SRE account](https://sre.google/sre-book/monitoring-distributed-systems/) supports simple, actionable interruptions and post-hoc investigation. [Google's testing account](https://abseil.io/resources/swe-book/html/ch12.html) supports preserving behavioral protection while reducing brittle implementation coupling. Neither supplies a universal “zero catches for N days” retirement threshold. The 30-day prompt is my proposed operating choice.

**Better-than-training, inspected 2026-10-16:** `residue-triage.ts:198-202` refuses acceptance for hard breaks/unrun checks, while `:210-222` records scoped operator acceptance. `:433-457` invalidates stale acceptance. This is evidence for keeping “accept this run” separate from “stop blocking future runs.” `enforcement/engine.ts:136-179` short-circuits, so later checks' silence cannot establish exposure. `learnings/history/2026-09-12-doc-rewrite-verbatim-test-assertions.md:5` records exact-text assertions making a valid documentation change conflict with its allowed scope. That is a concrete candidate for behavioral replacement, not evidence to remove the Skill-lane behavior itself.

### 4. Pitfalls, valid variation and removal

| Mechanism | Defect prevented | Valid variation it accepts | Retirement |
|---|---|---|---|
| Review prompt | Checks persist without reconsideration | Infrequent use, unknown exposure, early review on a real event | Drop the date prompt if existing change reviews consistently cover these decisions. Never make it a dispatch guard |
| Operator-approved enforcement change | A blocked worker weakens its own acceptance criteria | Operator can choose keep, note or removal on substantive evidence | Fold into the normal operator-approved leaf decision rather than a second approval step |
| Functional negative plus valid case | Removing a redundant guard reintroduces its defect | Different correct implementations and prose | Keep cases only while the protected behavior exists. Remove tests of obsolete mechanisms |
| Narrow advisory note | A judgment concern is lost when its brittle checker is removed | Different adequate reasoning, no fixed token | Remove when it duplicates another review or no longer affects the result |

Do not conflate fixing a check implementation under an already approved functional contract with unilaterally weakening that contract. Routine authorized repairs can proceed. A proposal to stop blocking a previously prohibited outcome belongs to the operator decision.

### 5. Missing question

Which existing operator review session should own the 30-day prompt? No automated scheduler is needed for the pilot. The leaf can name the current chart/maintenance owner and first review date in its report, leaving any ongoing scheduling decision to the operator.

## Q3. Should the lesson retirement rule change?

### 1. Pick, reason and cost

Yes: prefer the cheapest demonstrated removal or control of the failure mechanism, not an additional mechanical check by default. But distinguish **prevention** from **an accepted judgment risk**. A loud reader already is a mechanical boundary when every reachable reader uses it. A review note is not equivalent to a guard and must not be described as proving universal prevention.

Proposed akrogon rule substance:

> The landing leaf removes an active lesson when it demonstrates that the failure mechanism is no longer reachable, or a running boundary prevents it across its reachable scope. Record the change, evidence and scope in the lesson history in the same diff. If the remaining concern requires judgment, it may move to one named review step only by explicit operator decision, recording that it remains a judgment concern. Partial coverage or missing evidence keeps the lesson active. Closing, duplicating or rejecting an intake report alone never retires it.

History should distinguish “eliminated,” “prevented,” and “moved to review by operator decision,” in plain prose. Exact words need no checker. Preserve the original case and the evidence for the new state. If another occurrence shows the covered scope was wrong, reopen the same lesson history instead of creating a new lesson with the same cause.

Update the connected `learn-issues` sorting rule with this change: structural elimination qualifies alongside a running guard. A reviewer note does not become “Guarded.” Its relocation needs the recorded operator decision. A merely detectable pattern is a candidate for investigation, not a mandate to add a blocking scanner. Keep partial/unknown coverage in Stays. The existing Seed behavior must continue naming the observation, not preselecting a new guard as the fix.

This belongs in an akrogon intake seed covering `skills/lesson-rule.md:8` and `skills/learn-issues/SKILL.md:20-29`. No framework code can change the installed rule. This read-only exchange does not file the seed or edit the installed copy. The chart's handoff should carry that owner-specific seed task.

Cost: slightly more explicit review of structural fixes and judgment transfers. Benefit: deleting fragile duplication can retire a lesson without creating a new scanner to watch the deleted duplication.

### 2. Rejected options

- Preserve “mechanical guard only”: it favors adding a check even when deleting the failure-producing structure is simpler.
- Retire when a note is written anywhere: a note can be unread, duplicate the lesson, or falsely imply prevention.
- Delete every lesson after its original bug is fixed: a general mechanism may remain reachable elsewhere.
- Require a new test whenever a lesson is touched: existing typed APIs/loaders or removal of the path may already supply the evidence. Choose meaningful verification for the mechanism.
- Edit the installed akrogon rules from this framework task: wrong owner and outside the read-only brief.

### 3. Evidence: tier, source and date

**Operator, read 2026-10-16:** Elegance first favors removing a fragile mechanism over guarding it. File-shapes Taken selects writer-owned loaders and rejects reads/import scanners. Admission Taken removes duplicate halt state once checked failure state proves equivalent protection. These are examples of consolidation or deletion, not a requirement to add another checker.

**Practitioner, read 2026-10-16:** [Google's chapter on unit testing](https://abseil.io/resources/swe-book/html/ch12.html) favors tests of behavior over tests that change with internal details. This supports keeping a functional regression at the surviving boundary, but does not prove that a human note guarantees prevention. Structural elimination and human review must remain distinct claims.

**Better-than-training, inspected 2026-10-16:**

- E9: `/home/ivan/.akrogon/current/skills/lesson-rule.md:8` currently requires a running mechanical guard on every reachable path. Its Match clause at `:5` already keeps repeated cases together. Preserve that continuity.
- E10: `/home/ivan/.akrogon/current/skills/learn-issues/SKILL.md:20-22` calls running command code a guard, defines Checkable through fixed-pattern detectability, and defaults judgment/unproved coverage to Stays. Thus a real reader refusal need not mean a new standalone test under today's wording either. The proposed change chiefly recognizes elimination and an explicit judgment-transfer decision.
- E11: `learnings/history/2026-09-12-derived-list-duplication-in-docs.md:5` describes a source-derived set copied into prose. Removing the redundant enumeration removes that site's drift surface. It does not justify claiming every future duplicate across the repository impossible. Retire only the proven lesson scope, or keep the remaining general concern.
- E12: `learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md` identifies casts hiding fixture contract drift. Typing the actual fixtures through the contract can eliminate that route to hidden drift. An import-spelling or cast-text scanner is not automatically the cheapest answer.

### 4. Pitfalls, valid variation and removal

| Mechanism | Defect prevented | Valid variation it accepts | Retirement |
|---|---|---|---|
| Evidence-backed lesson closure | Active reminders remain after their mechanism is gone | Deletion, typed construction, a real reader boundary, or existing guard | The active line goes with the proven fix. Preserve its case history |
| Explicit judgment transfer | A note is falsely reported as universal prevention | Natural reviewer language and multiple valid solutions | Drop the note if the concern disappears or is already covered at that review |
| Scope and history retained | One-site repair hides reachable recurrence | A scoped lesson can close while a genuinely broader concern stays | Do not keep duplicate active lines after the same mechanism is fully addressed |
| Akrogon-owned change | Repository guidance diverges from the actual lifecycle command | One upstream change applies to all consumers | Remove any temporary local explanatory wording after upstream adoption |

Do not quietly narrow the lesson's scope to declare victory. The reviewer must show what can still recur, and the operator decides any move from prevention to accepted judgment. Until akrogon changes its rule, existing retirement behavior still governs.

### 5. Missing question

Should an operator-approved judgment transfer remove the active lesson line, or leave a shorter pointer there? I recommend removal only when the named review step is the one live home for the concern. Keeping two reminders recreates duplication. If that review step is not reliably reached, keep the lesson rather than claiming the transfer is complete.

## Carried proposals

### C1. Remove the pending-log-read call-count block

**Pick/reason/cost:** remove the block and its escalating three/five-call warning in the candidate revision. Preserve the log and a normal completion notice with evidence links. The desired defect is proceeding without understanding an unresolved result. A counter of tool calls cannot establish understanding, and an exact Read action cannot prove it. Cost: ensure useful failure/residue evidence reaches the orchestrator directly instead of depending on the forced read.

**Rejected:** retaining an arbitrary threshold, or changing five to a larger number, leaves the same mechanism. Removing failure-state and result acceptance checks together with the counter would lose real protection.

**Evidence, better-than-training, inspected 2026-10-16:** `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts:15,35-65` reconciles pending logs, exempts parallel phases, increments counters on this rule's invocation, and blocks at five. Its implementation is more specific than “all tool calls.” `.claude/hooks/posttool/skill-completion.ts:820` registers pending reads and emits a log notice. Completion independently checks failure/residue at `:253` and gates at `:278`. Admission Taken retains that acceptance path.

**Pitfalls/removal:** prove an unresolved failure still cannot progress and a valid next operation is not blocked merely because five calls passed. Accept reading the evidence through another legitimate surface, or having all required evidence in the completion response. Remove counter-only state/read-ack plumbing only after checking whether other live consumers use it. No replacement acknowledgment token. Keep one evidence notice only while it adds information the completion response does not already carry.

**Missing question:** does the current completion notice expose the unresolved obligation sufficiently for the parent to act? Check the actual returned evidence in the pilot, not just that a notice string exists.

### C2. Move output-directory creation after successful admission

**Pick/reason/cost:** keep directory preparation, move it after all admission checks and successful declared-output authority establishment, before the worker starts. The useful behavior is preparing a valid destination. The defect in today's ordering is creating directories for a refused or unauthorized destination. Cost is only ordering and failure handling, not another validator.

**Rejected:** precreating merely because a path is inside the repository, or deleting all directory preparation without verifying writers create their parents. Neither follows the requested scope.

**Evidence, better-than-training, inspected 2026-10-16:** the brief's path contains an extra `infrastructure/enforcement/` component. The real owner is `.claude/hooks/pretool/pretool-skill.ts:315-339`. It runs mkdir after a repository-containment check but before `runEnforcement` at `:369` and declared-output authority at `:380`. Repository containment alone is weaker than permitted output scope. Existing recursive mkdir accepts already-existing directories.

**Pitfalls/removal:** refused admission must leave no new output directories. Valid not-yet-created destinations must still work. If preparation fails, report the actual error and release any claim/window opened by this attempt, rather than starting a worker with an assumed prepared target. Do not delete pre-existing directories or recursively clean user data. The preparation mechanism itself can disappear later only if all relevant writers already create their own validated parents, eliminating the need for hook-owned preparation.

**Missing question:** does establishing output authority require parent directories to exist? Resolve from its actual call path in the leaf. If so, split pure authorization from preparation rather than moving mkdir ahead of the authorization it needs.
