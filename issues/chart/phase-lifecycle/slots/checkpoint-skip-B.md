# Checkpoint skip: blind notes, Slot B

Read 2026-10-12. No Slot A or merged notes read. Source/history inspection only, no lifecycle mutations or paid calls. Paths below are repository-relative. Evidence tiers follow chart-issues: operator material and better-than-training repository code/docs/history.

## Q1. Meaning of SKIP

### 1. Pick, reason, cost

**D1. SKIP explicitly waives the human checkpoint review and advances the current phase once.** It must be a checked transition, not a persistent permission to work ahead. Validate that the gate still belongs to the current blueprint, phase index and phase entry; preserve required artifact and domain gates; atomically record the waiver, clear the old gate and advance, including arming a following manual checkpoint. Report success only after that transition succeeds.

Reuse approval's checked progression mechanics, but do not implement skip by calling approve and relabeling the response. Record a durable `skipped` review disposition with user-command origin, blueprint/phase/entry identity and time. It must survive deletion of the active gate. Do not record approval, successful execution, accepted findings, or completion of unperformed work merely because review was waived.

A completed worker's verified outputs remain eligible for its normal step commit under the frozen-list ownership contract. A manual review produces no worker outputs and gets no invented “done” commit. A commit hold still leaves progression unchanged under the Taken lock. SKIP must not newly promote unverified artifacts. Ordinary shared-output promotion already runs in verified completion; its genuine failures remain blocking under the promotion lock. A later action explicitly requiring approval, such as backlink curated promotion, must not treat a skipped review as approval. If the operator wants SKIP to authorize that action too, that is a separate contract decision.

Cost: one distinct checkpoint outcome and durable record, a shared checked advance operation with approval-specific behavior kept separate, updated user-control response/enforcement, and proof of state/record/idempotency behavior. Align docs that currently call post-phase checkpoints non-skippable with the explicit user-only waiver.

### 2. Rejected options

- **O1. Permit later work but stay at the checkpoint.** This is the current defect. Later dispatches cannot satisfy progression's current-slot and phase-entry checks. The UI promise contradicts state.
- **O2. Alias SKIP to Approve.** Falsifies the review decision and can authorize approval-only consumers. Shared mechanics do not require shared meaning.
- **O3. Bypass artifact failures, STOP or domain acceptance gates.** A review waiver is not proof that required inputs exist or that missing photo/video evidence is accepted. Explicitly retain those constraints and return a concrete refusal.
- **O4. Remove SKIP entirely.** Technically viable if the operator chooses mandatory approval everywhere: remove the command, override bypass and docs, and give an explicit unsupported-command response. It avoids the broken bypass but removes a documented user control and does not recover affected work. I prefer fixing its promised transition.

### 3. Evidence, tier, source, date

All read 2026-10-12.

- **E1 · operator:** `issues/chart/phase-lifecycle/INTAKE.md`, Source #229, reports “Next phase may proceed” while state remains at preflight, with a completed paid pull later uncredited. The requested correction is truthful progression.
- **E2 · better-than-training:** `.claude/hooks/userprompt/userprompt-controls.ts:204-216` recognizes SKIP, sets the override and promises advancement. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:450-457` only stores override/time. `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:60-71` preserves STOP but otherwise bypasses the gate on that override. No advancement occurs.
- **E3 · better-than-training:** `.claude/hooks/posttool/posttool-core.ts:346-366` requires the dispatch's phase to be in the current slot and its opening time strictly after phase entry. This explains why work permitted by the old override is not credited.
- **E4 · better-than-training:** `hook-state-checkpoint.ts:257-306` validates current gate/phase and obtains checked advancement; `:307-321` enforces photo/video intake requirements. `:340-375` approves/clears the gate, advances state and arms the next manual gate. `:380` subsequently invokes the step commit. These are the transition mechanics to share without labeling a waiver approved.
- **E5 · better-than-training:** `userprompt-controls.ts:150-160` performs deliverable refusal before approve; `:112-124` verifies the latest handoff and open deliverable problems. SKIP currently bypasses this path. `hook-state-checkpoint.ts:407-431` distinguishes approve, review, changes and stop; only approve takes the advancing path.
- **E6 · better-than-training:** `.claude/workflow/orchestrator/invoke-contract.md:87,119` retains SKIP as an explicit user control. `interaction-checkpoints.md:15,32-40` calls post-phase checkpoints mandatory and structurally non-skippable. The docs need to distinguish autonomous bypass from explicit operator waiver. History search for the response found it already present in compacted commit `1b47c6a21`; this does not establish an older original design rationale. The closed skill-lane orchestrator-docs implementation brief retains the command, but does not define a correct state transition.
- **E7 · better-than-training:** `posttool-core.ts:207-237` verifies then promotes shared outputs before allowing finalization. Approval itself does not invoke promotion. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md:132-136,190-193` reserves curated promotion for recorded user approval. That consumer must not receive a fabricated approval from SKIP.
- **E8 · operator:** step-commit-ownership Taken 1-2 requires frozen dispatch files and non-blocking commit holds. Promotion-ignored-state Taken 2-3 requires artifact-checked promotion/retry and excludes manual advance as its recovery shortcut. These are retained here.

### 4. Pitfalls and removers

- **R1. Waiver disappears when the gate is cleared.** Persist its entry-bound resolution before deleting active gate state. Existing gate override fields alone are insufficient.
- **R2. Duplicate command skips the next checkpoint.** Bind resolution to the intended gate/phase entry and make replay idempotent. Do not let a replay of the same user event resolve a newly armed gate.
- **R3. A successful worker commit is repeated at skip.** Consume the same dispatch/frozen evidence and idempotency identity as other close paths. Do not rescan outputs or manufacture manual-phase output.
- **R4. Skip bypasses explicit downstream approval.** Carry the distinct skipped disposition. Approval-only actions stay unavailable unless their owning contract explicitly accepts a waiver.

### 5. Missing questions

- **Q3. Does waiving review also authorize actions whose contracts explicitly require approval?** Recommendation: no. In particular, advancing out of backlink-review alone must not authorize curated promotion. If a waiver should satisfy that boundary, name that authorization explicitly without recording “approved.”
- **Q4. Should SKIP operate while STOP is active or the gate is stale/missing?** Recommendation: refuse with a clear reason and leave state unchanged. No implicit resume or invented gate.

## Q2. Recovery of already completed work

### 1. Pick, reason, cost

**D2. Separate prospective SKIP repair from a bounded, explicit recovery operation.** Do not silently adopt old runs when processing a new SKIP. Recovery is valuable because paid pulls should not be repeated merely to satisfy timestamps, but the available records do not justify automatic credit for every affected consumer.

A recovery operation could name the historical stuck checkpoint/override and exact downstream dispatch, verify its handoff, identity, terminal/effort/context evidence, expected inputs and retained output evidence, re-run applicable deterministic checks and reconcile progression once. Record adoption as recovery of that original dispatch, never a new execution or a fabricated dispatch opening time. Preserve normal rejection for unrelated early or stale runs. Missing evidence holds with the missing records named; it does not trigger another paid pull. Credit only the steps actually proven, in order.

Cost: a separate recovery contract and tests using a real affected consumer's retained dispatch records. The forward transition fix should not wait for those records. Neither promise “all old work recovered” nor declare the incident recovered from files being present.

### 2. Rejected options

- **O5. Glob for outputs and mark phases complete.** File existence does not bind output to the claimed run, inputs or checks.
- **O6. Backdate phase entry or rewrite dispatch time.** Defeats the stale-run guard for unrelated completions and falsifies history.
- **O7. Re-run paid pulls by default.** Spends money to recreate evidence already potentially available. First inspect and recover the original dispatch; insufficient evidence requires a separate decision, not automatic spending.
- **O8. Use manual advance as universal recovery.** It rejects checkpoints and depends on current phase records; it is not a historical-dispatch adoption API.

### 3. Evidence, tier, source, date

All read 2026-10-12.

- **E9 · better-than-training:** `.claude/workflow/scripts/advance-phase.ts:757-789` rejects checkpoints, requires phase-specific evidence, and refuses missing, unfinished or unaccepted failed records. It offers no general recovery of a dispatch completed before the relevant phase entry.
- **E10 · better-than-training:** `.claude/hooks/posttool/skill-completion.ts:145-154` claims the dispatch before completion processing; already-claimed completion is not simply rerun. `posttool-core.ts:350-356` also prevents replaying a pre-entry dispatch as an ordinary current-phase completion.
- **E11 · better-than-training:** `.claude/hooks/infrastructure/hook-state-tracking.ts:165-189` preserves attempt records before hot-record cleanup, including original identity/path/times, unit IDs, termination and failure evidence. `hook-state-checkpoint.ts:588-600` invokes that preservation on phase cleanup. This is useful recovery evidence, but not a complete immutable snapshot of handoff, artifacts and successful checks. Availability in the reported older consumer is unverified.

### 4. Pitfalls and removers

- **R5. Current artifacts changed since the paid run.** Require original dispatch-bound evidence and current checks; do not infer original success from today's files. If identity/content cannot be established, hold.
- **R6. Adoption re-runs costs or repeats commits/promotion.** Recovery invokes verification/reconciliation, not the producing skill. Reuse original operation identities and existing idempotency evidence.
- **R7. Broad recovery hides later partial work.** Reconcile one evidenced phase at a time; a later PARTIAL run remains partial regardless of the earlier recovered pull.

### 5. Missing question

- **Q5. Which affected consumer still retains the original override, dispatch, handoff, log and verification records?** Obtain those before promising a recovery leaf's outcome. The intake alone establishes the failure, not that the historical evidence needed for safe adoption still exists.
