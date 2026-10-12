# Step commit ownership: blind notes, Slot B

Read 2026-10-12 at HEAD `23cd3d8c9`. No Slot A or merged notes read. Repository investigation only, no implementation edits, mutating lifecycle commands, or live external operations. Paths below are repository-relative unless absolute. Existing source and tests were not executed as a new reproduction in this pass.

## Q1. Ownership evidence

### 1. Pick, reason, cost

**D1. Explicit produced-file records select candidates; dispatch-start state protects earlier work.** These are different guarantees, so the proposed alternatives are not sufficient substitutes for each other. A baseline can show that a path changed during an interval, but not who changed it. A produced-file declaration can name the writer's claimed output, but cannot prevent a whole-file commit from including edits already present before dispatch.

Reuse the existing dispatch-bound log facts: `units[].outputs` for unit work and `inventory` for dynamic outputs. Pair these with the existing resolved route declarations and work assignments. Do not create a parallel ownership registry. Static file-shaped output contracts and exact unit assignments can provide the bounded candidate paths, while a directory-shaped declaration requires an explicit expanded list of files actually produced. A directory is a boundary, never a recursive staging instruction.

At admission, retain the dispatch identity and a scoped baseline containing enough index/worktree state to distinguish clean tracked files, preexisting dirty files, preexisting untracked files, and absent paths. Content/type/mode identity is needed where later comparison matters. A list of status letters or modification times is insufficient. At verified completion, freeze the eligible exact paths and their resulting content identity. Commit only eligible files changed by the dispatch and still matching that completion record. Delayed checkpoint approval consumes that frozen record, not a fresh directory scan.

For the reported case, the old untracked files are absent from the produced-file record and present in the baseline, so they cannot enter the commit. New declared run files can enter. A tracked file clean at dispatch can enter after a recorded edit. An existing dirty or untracked file that the step edits is held because a whole-file commit cannot separate the previous author's changes from this step's changes. Do not attempt automatic patch splitting in this fix.

Cost: make directory-output inventory complete rather than optional for automatic commits, capture baseline state before worker writes, persist completion evidence through phase close, and update all commit callers. Bash/script producers must return or record their actual file list using the same facts contract. This is more work than baseline-only filtering but preserves the requested authorship claim in shared working directories. The producer claim remains a trusted contract, not forensic proof against arbitrary external writers. Known overlapping writers or changed content after completion must cause a hold.

### 2. Rejected options

- **O1. Baseline-only directory differences.** Removes untouched preexisting files, including #224's immediate trigger, but includes unrelated files created concurrently inside that directory. It also combines earlier dirty content with this dispatch's changes if both touch the same file. Valid only with a separately established exclusive-writer invariant and a dirty-file policy, neither of which exists here.
- **O2. Produced-file paths alone.** Better bounds, but whole-file commits can still absorb pre-dispatch dirt, or later edits made before checkpoint approval. A path claim needs state checks.
- **O3. Reuse Write/Edit pretool events as a complete write journal.** Pretool events precede success, and scripts launched by Bash can create many files without a Write/Edit event. Current hooks do not supply a complete successful-write receipt covering those writers.
- **O4. Narrow `deliverable_dir` and stop there.** The audit-dispatch leaf removes the broad `/seo/` trigger. A narrow run folder can still contain preexisting or concurrent work. It does not fix ownership.
- **O5. Infer ownership from output windows, timestamps, or existence.** Windows grant permission, timestamps order events, and existence proves only that a path exists. None identifies the author of its current bytes.

### 3. Evidence, tier, source, date

All read 2026-10-12. `operator` denotes supplied source material. `better-than-training` denotes inspected repository contracts or executable code.

- **E1 · operator:** `issues/chart/phase-lifecycle/INTAKE.md`, Source #224, records 461 unrelated preexisting untracked files included alongside two phase outputs. This makes preserving previous work the concrete acceptance case, not hypothetical cleanup.
- **E2 · operator, delivered contract:** `issues/closed/phase-commits/step-commits/brief.md`, Done-criteria 1 and 3, promises scoped outputs and exclusion of unrelated staged content, but explicitly permits a phase with only `deliverable_dir` to commit changed files under that directory. The delivered contract contains the unsafe directory shortcut. The new decision must explicitly replace it, not claim the old implementation violated an already complete baseline requirement.
- **E3 · better-than-training:** `.claude/hooks/infrastructure/step-commit.ts:66` selects nonempty work-item output paths, otherwise the whole deliverable directory. It does not read route `outputs_written`, verification inventory, or an admission baseline. `:157-166` intersects current Git status with those paths and descendants. `:175-180` stages and commits that result.
- **E4 · better-than-training:** `.claude/hooks/infrastructure/git-ops.ts:74` runs ordinary porcelain status without an admission comparison. `:110` uses `git add`, and `:121` uses `git commit --only` over selected paths. This excludes unrelated index paths but does not remove unrelated content already present inside a selected file. Default untracked status can represent directories rather than enumerate every file, another reason to end selection with exact files and avoid directory pathspecs.
- **E5 · better-than-training:** `.claude/hooks/infrastructure/subroutine-registry.ts:67` resolves `[key]`, and `:75` distinguishes directory shape by trailing slash. `.claude/hooks/infrastructure/deliverable-verification.ts:74` collects route obligations, `:116` work-unit obligations, and `:143` log facts. `:195` checks existence/directory shape. These sources already describe outputs, but do not prove current-dispatch changes.
- **E6 · better-than-training:** `.claude/hooks/infrastructure/log-facts.ts:451-452` documents optional `units[].outputs` and optional `inventory`, the latter explicitly naming dynamic paths the run produced. There is an existing record surface, but not a mandatory, exhaustive, content-bound write ledger. Bash can report its outputs here without shell-command parsing.
- **E7 · better-than-training:** `.claude/hooks/infrastructure/hook-state-tracking.ts:52-72` builds output authority from the log path, deliverable directory and business paths. `:83-114` records the authority window and dispatch identity/time. `.claude/hooks/infrastructure/hook-state-core.ts:285` and `:329` contain windows and dispatch records with no file baseline or produced-file hashes. Overlap refusal at `hook-state-tracking.ts:98` protects the same handoff record, not arbitrary intersecting directories owned by different handoffs.
- **E8 · better-than-training:** `.claude/settings.json:82-108` sends Write/Edit through `.claude/hooks/index.ts`; the inspected entrypoint validates and permits/blocks the proposed operation. Bash uses `pretool/pretool-bash-lease.ts`, whose `:14-26` refreshes a lease and rejects one specific forked selection command. No filesystem-diff capture or exhaustive successful-write tracking exists on that Bash path. `.claude/hooks/pretool/pretool-skill.ts:375` opens output authority, without a Git baseline.
- **E9 · better-than-training:** `.claude/hooks/posttool/skill-completion.ts:342-351` commits resolved handoff paths under a dispatch key. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:333-338` reloads a completed handoff's output paths and builds a different phase key; `:380` commits those paths after approval. `.claude/workflow/scripts/advance-phase.ts:850-869` similarly gathers paths before its `:919` call. Re-scanning at these later calls can absorb writes made after worker completion, even if the initial commit was correct.
- **E10 · operator, handed-off contract:** `issues/open/audit-dispatch-contracts/backlink-run-identity/brief.md:4` specifies exact run outputs. This is a pending leaf contract, not evidence that the current source has already implemented it. No dependency on that leaf is necessary to prove the generic ownership bug with a directory fixture.

### 4. Pitfalls and removers

- **R1. Clean status is confused with an unchanged file.** Retain the actual baseline state, including untracked and staged content. Freeze content identity at completion and refuse drift before committing.
- **R2. Same file is dirty before and during the step.** Hold that commit with the affected paths. A whole-file commit cannot promise only the step's changes. Leave bytes and index intact instead of stashing, resetting, or splitting patches automatically.
- **R3. Concurrent writers share a root.** Require exact produced records and reject known ownership overlap. Baseline-only time intervals cannot attribute an external process's write. Do not advertise stronger attribution than the trusted producer contract establishes.
- **R4. A producer lists a directory, omits files, or names files outside its authority.** Check inventory against declarations and require exact paths for committing. Missing ownership evidence holds the commit. Bash/script output lists use the same schema as other writers under Taken 2a.
- **R5. Renames, deletions, modes and unusual filenames get lost.** Define them as file operations in the ownership record and use unambiguous Git path enumeration. Preserve both sides of renames and validate authority for each. Do not turn a missing file into a silent skip.
- **R6. Snapshot cost exceeds the hook deadline.** Scope capture to declared authority, respect existing blocklists, and hold rather than silently downgrade ownership checks when capture fails. Measure the chosen capture path in the owning leaf with realistic directory size.

### 5. Missing questions

- **Q3. Is a dispatch allowed to modify a preexisting dirty or untracked output and have that whole file auto-committed?** Recommendation: it may perform authorized work, but automatic commit holds because previous work cannot be separated. State that consequence explicitly.
- **Q4. Are overlapping writers forbidden or merely detected best-effort?** The current output windows are not exclusive directory locks. If absolute authorship proof is required for arbitrary concurrent processes, neither proposed option provides it without isolation or stronger writer instrumentation. That is a separate explicit scope decision.

## Q2. Unproved ownership

### 1. Pick, reason, cost

**D2. Hold the automatic commit with a concrete reason. Never commit ambiguous files with a warning.** Decide the whole candidate set before staging. Preserve the existing worktree and index, record the dispatch and affected paths, and keep an ownership hold distinct from disabled automation, duplicate completion, no changes, and Git failure. No broad fallback commit and no partial “done” commit that conceals an ownership problem.

The delivered contract treats commit failure as visible, uncommitted work, not a reason to discard successful skill results. My recommendation holds the Git operation while leaving existing verified-result and phase-progression semantics unchanged unless the operator separately chooses to make commit success a progression gate. Surface the commit hold clearly when progression continues. This separates “worker succeeded” from “automatic commit succeeded.”

Cost: a distinguishable commit result, durable evidence for retry, and common handling at completion, checkpoint approval, and explicit advancement. Mark a commit successful only after Git succeeds. Preserve a concurrency claim separately if needed, so a held or failed attempt neither permits duplicate commits nor poisons future retry.

### 2. Rejected options

- **O6. Commit with a warning.** Once unrelated work enters history the warning has not protected it. This repeats #224's failure.
- **O7. Silently skip or mark ambiguity as already committed.** Conceals missing work and removes a useful recovery path.
- **O8. Automatically block every phase on any Git problem.** Not implied by the delivered contract. It changes workflow semantics beyond the ownership correction. Decide it explicitly if desired.

### 3. Evidence, tier, source, date

- **E11 · operator, read 2026-10-12:** `issues/closed/phase-commits/step-commits/brief.md`, Done-criterion 4, requires failed commits to report command, exit code and stderr and leave work uncommitted. It does not authorize committing ambiguous files.
- **E12 · better-than-training, read 2026-10-12:** `.claude/hooks/infrastructure/step-commit.ts:139-147` conflates disabled, duplicate, empty and failed outcomes and marks the key before checking paths or running Git. `.claude/hooks/infrastructure/hook-state-tracking.ts:1396` immediately appends the key to `step_commits`. A new ownership hold cannot safely reuse that as a success mark.
- **E13 · better-than-training, read 2026-10-12:** `.claude/hooks/posttool/skill-completion.ts:875-884` catches commit errors then continues progression. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:340-375` advances and clears gate state before its commit call; `.claude/workflow/scripts/advance-phase.ts:915-931` reports advancement and exits successfully despite commit warnings. Holding progression would therefore require a deliberate new lifecycle contract, not just a changed return from `commitStepOutputs`.

### 4. Pitfalls and removers

- **R7. A held attempt consumes its idempotency key.** Separate claimed, held/failed, and committed states. Retain the same dispatch's evidence for recovery and keep phase-close calls from creating a second ownership event.
- **R8. Checkpoint delay changes the selected bytes.** Consume the frozen dispatch record and verify it still matches. Never regenerate candidates by scanning the original directory at approval time.
- **R9. An ownership hold is detected after staging.** Complete ownership checks first. If Git itself later fails, report its actual state and do not silently undo unrelated staged work. Keep the delivered bounded retry and error-reporting contract.

### 5. Missing question

- **Q5. Does “hold” mean only hold the Git commit, or also block checkpoint approval and phase advancement?** Recommendation: hold the commit only, visibly, consistent with delivered failure behavior. If progression must wait, record that as an explicit decision with all callers and recovery included.
