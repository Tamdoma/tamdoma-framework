# Migration rebuttal, slot B, 2026-10-10

Disagreements only. Read the merged notes and cited sources. No worktree, branch, directory or lifecycle state was changed.

## R1: Clean status does not make recreate-from-branch lossless

The new Q1 choice is not equivalent to preserving the checkout. It preserves committed branch content, but a clean ordinary status does not account for ignored deliverables, inspection artifacts or other local files. The merged notes explicitly report 21 GB of ignored outputs in a live checkout. Some may be disposable, but that disposition is a separate decision. Refusing dirty work also leaves migration blocked for exactly the recoverable-work case F5a was meant to handle.

**Correction:** Keep F5a as the default for retained worktrees with local state to preserve. Recreate-from-branch is a smaller valid route only after an explicit inventory establishes that all remaining checkout-local state is disposable or preserved elsewhere, and the operator accepts refusal for dirty leaves. Recreate the dependency installs under either route. Do not classify every ignored file as disposable simply because dependency recreation is Taken.

**Evidence:** T3, `/home/ivan/Work/infra/akrogon/src/phase.ts:325-328` checks ordinary `git status --porcelain`; `/home/ivan/Work/infra/akrogon/src/next.ts:293-301` recreates from a branch, not the prior checkout's local files. Reported live inspection, `migration-C.md` Stock and Q-a, identifies ignored outputs ordinary status misses. `migration-B.md` E5 records dirty audit-errors and a dirty scratch checkout. Checked 2026-10-10. Route recommendation is T4 judgment.

## R2: Recreate still needs state reconciliation and crash recovery

“No path-rewrite code” overstates the simplification. The proposed command clears state.worktree after removal, then next writes the new path. If removal succeeds but clearing state fails, next's mismatch refusal still blocks recreation. If recreation succeeds but state publication fails, ownership must also be reconciled. Old tab/pane/prompt ownership remains separate from the path field. Refusing live panes does not specify how those stale execution records are reset or resumed.

The claim that movement transfers 31 GB as an expensive byte-copy operation is also unproven. Moving a directory on the same filesystem can be a directory rename. Reinstalling dependencies remains necessary, but carrying ignored files does not necessarily mean copying their contents. C measured retained disk size, not move time.

**Correction:** Compare two complete operations, including state/execution reconciliation and interrupted-operation recovery. Recreate reduces preserved filesystem state only when that state is deliberately disposable. It does not eliminate publication ordering or the need to recover from partial success. Keep the ordinary mismatch refusal outside the migration operation.

**Evidence:** T3, `next.ts:278-281,305-307` supplies the refusal and final path publication; `/home/ivan/Work/infra/akrogon/src/state.ts:86-94` records tab, path, pane, prompt and batch independently. `migration-C.md` Q1 proposes removal followed by clearing state.worktree, and Stock reports disk size only. Checked 2026-10-10. Same-filesystem cost distinction and recovery requirement are T4 design/estimate corrections, not a move benchmark.

## R3: Failed is not a worktree-retirement event

Automatically collecting failed leaves loses the distinction between stopped work and disposable work. Branch plus review files does not establish that ignored diagnostic outputs, local reproduction conditions or evidence referenced in the checkout are preserved. A failure may require operator inspection before recovery. The current lifecycle deliberately allows blocked-failed recovery without first demanding a clean worktree.

**Correction:** Retain failed-leaf ownership until a deliberate retirement/recreate decision establishes what must survive. Known disposable installs can be regenerated, but failure alone must not release the whole checkout. If a recreate-on-resume policy is selected, define retained evidence and local-state preservation as part of that contract before collecting failed leaves.

**Evidence:** T3, `/home/ivan/Work/infra/akrogon/src/phase.ts:279-283` exempts blocked-failed leaves from the ordinary clean requirement during transition. `migration-C.md` Q2 removes failed worktrees while retaining branches, and Q-c asks whether inspection needs the checkout. Checked 2026-10-10. Retirement policy is T4 judgment.

## R4: No leaf, no pane and clean status do not prove a temporary worktree is unused

The proposed reconciler can encounter an active stack builder, base-check subprocess or chart proof with no lifecycle leaf matching its slug and no pane cwd inside it. It can be clean between Git operations. A reachable detached HEAD prevents loss of that commit, but does not establish lack of a running owner or the disposability of local files. Conversely, absence of a .git file in an unregistered directory establishes neither ownership nor deletion authority.

**Correction:** Reconcile known run-owned temporary roots against their actual owner lifetime. This can be a small durable run record or another proven ownership mechanism, not necessarily a new registry for every directory. Keep legacy unknown entries for attended disposition. An akrogon-only store is useful placement policy, but existing foreign entries need classification, and temporary processes need protection from cleanup between their Git operations.

**Evidence:** T3, `/home/ivan/Work/infra/akrogon/src/batch.ts:95-96` creates `leafTemp(repo, 'batch-' + attemptId())`, a detached temporary checkout rather than a persistent leaf slug. `:121-132` continues work and removes it only at the owning function's end. `/home/ivan/Work/infra/akrogon/src/config.ts:236-245` encodes repo/slug in a path but no live run identity. `migration-C.md` P5 proposes disposition based partly on .git absence. Checked 2026-10-10. Concurrent-collector failure is T4 inference from those ownership gaps.

## R5: One reconciliation pass does not bound stale stock when ownership remains uncertain

“No entry stays stale longer than one pass” is incompatible with reporting dirty, unmerged, unknown or retained entries instead of removing them. Reporting is correct when deletion safety is unresolved, but repeated reporting does not drain that stock. A next-driven pass also gives no wall-clock cleanup guarantee during event silence.

**Correction:** State the actual guarantee: a pass classifies inventory and removes eligible retired roots, while unresolved entries remain with a named disposition owner/action. Measure unresolved cleanup backlog separately. Do not promise one-pass disappearance or a timed cleanup bound without a corresponding retirement rule and observation schedule.

**Evidence:** T3 reported design, `migration-C.md` Q2 both claims a one-pass bound and keeps/reports ineligible entries. Current cleanup is pass-driven (`/home/ivan/Work/infra/akrogon/src/next.ts:1412-1421`) and only examines discovered merged leaves. Checked 2026-10-10. Guarantee correction is T4 judgment.

## R6: A base-worktree verb does not decide which commit is the comparison baseline

The surfaced Q-b adds “use current main” to a placement/cleanup operation. Those are different contracts. Comparing an unre-based leaf to current main instead of its recorded base can attribute unrelated intervening changes incorrectly. A stale baseline may require rebase/refresh under the relevant lifecycle rule, but a helper must not silently change the comparison commit.

**Correction:** Have the owned base-worktree operation accept and record the baseline required by its caller. It enforces placement, installation and cleanup. Refresh/rebase policy remains explicit at the lifecycle boundary. Do not claim the cleanup verb alone fixes old-base judgment.

**Evidence:** T3, `/home/ivan/Work/infra/akrogon/skills/check-issue/SKILL.md:63` compares the leaf against AKROGON_BASE and runs that exact detached base under matching conditions. `merge-issue/SKILL.md:73` separately requires refetch/rejudgment when fetched main moved. Checked 2026-10-10. Separation of baseline choice from workspace lifecycle is T4 design judgment.
