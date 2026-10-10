# Migration fork notes, slot B, 2026-10-10

Blind notes for Q1 and Q2. Read-only inspection. No worktree was moved, removed or pruned, no install ran, and no lifecycle state changed. Source paths prefixed `akrogon/` mean `/home/ivan/Work/infra/akrogon/`.

## Q1. How do live worktrees move?

### 1. Pick, reason and cost

**D1: Pick F5a, an attended, recoverable akrogon migration operation.** Freeze dispatch for the affected repo, stop seats and their check/server children, and refuse a still-active merge attempt. Move each retained leaf through Git's worktree operation, preserve its branch/head/index and non-install files, rewrite its recorded canonical path, recreate dependencies with the Taken copyfile policy, verify the new boundary, then recreate/resume seats from the new path. Preserve phase, failed reason, review history and uncommitted work. A location migration is not a phase recovery or a repair commit.

Migrate the repo as one coordinated configuration change. A per-leaf move cannot resume normally while other leaves still expect the old global store. First inventory old/new mappings and collisions, then keep dispatch stopped until Git metadata, leaf state and effective configuration agree for every retained leaf. Use a small durable operation record for old/new paths and completed steps so an interrupted move can be completed or explicitly restored. Do not claim filesystem movement plus YAML publication is atomic.

**D2: Recreate only generated dependency installs, not the whole checkout.** This satisfies install-sharing Taken 1a without discarding dirty source or unrelated ignored outputs. Do not expect a warm `bun install` over existing hardlinks to convert them. Ensure the selected install policy actually applies to the older commit in each live leaf, rather than assuming a future root bunfig change appears automatically in every existing checkout. Respect the Taken install policy without reopening cache ownership here.

Cost: one attended interruption and fresh installation per retained worktree, plus path-dependent artifact and seat restart checks. Full-leaf install time and required downtime were not measured because this brief prohibits installs. The fixture's prior approximately 0.05-second backend increment is not a migration-duration estimate. Avoid a permanent dual-layout compatibility mode merely to reduce this one-time cost.

### 2. Rejected options

- **O1: F5b, drain all existing leaves before switching.** It retains the unsafe old layout during the drain and depends on failed leaves eventually progressing. The locked check guard cannot both reject old nested paths and let them finish normally. It delays the structural remedy behind unrelated repairs and keeps two placement policies alive.
- **O2: Change config and let next recreate/adopt worktrees.** Current next refuses recorded/expected path mismatches. Recreating at the new location from the branch also omits uncommitted work, ignored outputs and per-worktree index state. Do not weaken the mismatch refusal to make rollout appear smooth.
- **O3: Shell mv plus hand-edited YAML, or copying each checkout.** Git metadata, state and running processes can disagree. Git-aware movement preserves the linked worktree relationship with fewer independent repairs. A manual supported recovery route is useful for a failed operation, not the normal migration contract.
- **O4: Force-remove and recreate every leaf.** Destructive to dirty/untracked work, and unnecessary for a placement change. The live inventory already includes uncommitted entries.
- **O5: Compatibility symlink or per-leaf grandfathering.** The former was foreclosed by boundary 2a. The latter keeps the class of misplaced live worktrees and adds an exemption to the selected guard.

### 3. Evidence, tier, source and date

All checked 2026-10-10. T1 is operator/Taken material, T3 inspected primary code/docs and observed read-only commands, T4 design judgment.

- **E1, T1:** `forks/boundary.md:26-31` Taken requires the external canonical store and guard at every check. `forks/binary-boundary.md:25-30` requires fresh installing fixtures. `forks/install-sharing.md:22-25` Taken requires recreation of root dependencies once and worktree dependencies on movement, with copyfile. These locks prohibit treating old placement or old hardlinks as a completed migration.
- **E2, T3:** `akrogon/src/next.ts:276-307` computes the configured store path, rejects recorded-path mismatch, checks the Git common directory before adoption, creates a missing checkout and saves state.worktree. `akrogon/docs/guide/setup.md:77` explicitly requires reconciliation before dispatch after path changes. This establishes why changing config alone cannot move live leaves.
- **E3, T3:** `akrogon/src/config.ts:176-177` has a home-expansion helper, but `:232-233` currently resolves worktree_root without it. The selected `~/.akrogon/...` spelling must be implemented through canonical home expansion, not accidentally interpreted as a literal nested `~` directory. `next.ts:402-415` establishes worktree cwd and TMPDIR at seat creation. Old processes do not acquire a new cwd merely because state changes.
- **E4, T3, live snapshot:** `git worktree list --porcelain` showed **15 entries: main plus 14 linked worktrees**. Twelve linked worktrees are under issues/worktrees, two are under /tmp. Nine open leaf state files under `issues/open/*/*/state.yaml` name old nested paths: seven merge-gate leaves and two formspark-api leaves. Other entries require ownership reconciliation against closed state or their creating jobs before being called orphaned. The snapshot is not a stable migration manifest.
- **E5, T3, read-only status:** Ran `git -C <path> status --porcelain=v1 --untracked-files=normal` with GIT_OPTIONAL_LOCKS=0 for each linked worktree. Audit-errors had three changed entries. The scratch wt-spine checkout had one. Other linked checkouts had zero ordinary status entries. This does not inventory ignored contents, prove lack of processes or establish deletion safety. No file contents or secret values were printed.
- **E6, T3:** `issues/open/merge-gate/audit-errors/state.yaml` records attempt 42dd01de-094e-42db-b4a7-e30f6e475606, `applied: true`, `solo: true`, built_on 4584cf7cb and no carried members. This is a recorded merge attempt, not a live-process proof. Migration must resolve its ownership before moving the checkout. `akrogon/src/state.ts:86-94` separately records tab, worktree, pane and batch, so rewriting only worktree misses live execution ownership.
- **E7, T3:** Installed Git is 2.56.0. [Git worktree documentation](https://git-scm.com/docs/git-worktree) supports linked-worktree move and identifies submodule/main-worktree restrictions, locked-worktree protections and metadata repair. No move proof ran because this exchange is read-only. Git support does not prove the proposed akrogon orchestration yet.

### 4. Pitfalls and what removes them

- **R1: A seat or child keeps writing after inventory.** Stop execution and verify quiescence, not just an idle pane label. Prevent both automatic and explicit dispatch while migration is incomplete. Refuse a live batch rather than changing its heads during a move.
- **R2: Dirty work or ignored deliverables disappear during reinstall.** Preserve the Git index, tracked/untracked contents and non-install ignored files through movement. Delete/recreate only explicitly generated dependency roots covered by Taken locks. Do not auto-stash or auto-commit operator work.
- **R3: A crash leaves Git at the new path and state at the old path.** Record steps durably and compare observed Git/state identities on retry. Keep dispatch blocked until reconciliation completes. Never “repair” by creating a second checkout from the branch while the first still holds the work.
- **R4: New store collides with another checkout or resolves inside an unsafe ancestor.** Validate destination absence/ownership, common Git directory and canonical ancestors before movement. Existing unrelated content is a refusal, not something to overwrite.
- **R5: Dependency executables, symlinks or build artifacts contain old absolute paths.** Fresh installs satisfy the locked dependency conversion. Identify and regenerate only demonstrated path-dependent generated artifacts. Restart old check/server processes. Preserve historical logs as history rather than rewriting their old paths.
- **R6: Movement silently changes review validity.** Preserve code history, but treat placement/dependency changes as material execution changes when deciding whether old check evidence applies. Run the chosen boundary and dependency-conversion proofs before normal checking resumes. Do not require a broad repeat solely because a pathname changed when no outcome depends on it.

### 5. Questions the fork does not ask

- **Q3:** What stops explicit dispatch and child processes during migration, and who proves that stopped state before moving?
- **Q4:** Does the operation refuse until every active batch finishes, or is a separate interrupted-attempt recovery allowed? Prefer refusal in the first implementation.
- **Q5:** How is copyfile enforced for live leaves whose older commit lacks the newly chosen root configuration?
- **Q6:** What exact interrupted state is recoverable after movement succeeds but state/config update or installation fails? State the retry route before rollout.

## Q2. What removes stale worktrees and related install stock?

### 1. Pick, reason and cost

**D3: Give every lifecycle or temporary worktree an owner and an explicit retirement event, with reconciliation for missed cleanup.** Persistent leaves retain worktrees while needed. Terminal ownership release removes their worktree independently of whether unrelated sibling leaves keep an issue folder open. Temporary worker/base/stack/proof roots are owned by a particular run and removed when that run ends. Reconciliation compares Git's worktree inventory, lifecycle state, temporary-run ownership and actual paths, and reports unmatched entries for attended disposition. Unknown ownership or unpreserved work is not an automatic delete.

For new owned temporary roots, normal cleanup plus recovery after a crashed owner closes the inflow/outflow loop. For legacy unknown worktrees, one attended inventory/retirement pass establishes which may be removed, which must be retained, and where unique work is preserved. Use Git remove for existing checkouts and prune only for stale administrative records after absence is established. Retain diagnostic logs outside disposable checkout roots when a pass needs them.

**D4: Treat proof install directories and the orphan Bun cache as separate stocks.** The 17 proof install directories and 1.3 GB cache are supplied carry facts, not fresh measurements here. They are not Git worktrees, so Git removal/pruning cannot collect them. Resolve their owner/liveness, retain any unique required outputs, then dispose of those exact accepted artifacts. Pinning cache identity in outside-inputs prevents accidental second-cache inflow. Do not introduce periodic deletion of the active shared Bun cache.

Cost: lightweight inventory comparison at normal lifecycle reconciliation, explicit cleanup on terminal/run outcomes, and one legacy disposition pass. Worktrees cannot be safely collected solely from age, detached status or a clean ordinary git status. No deletion volume or disk saving was measured in this exchange.

### 2. Rejected options

- **O6: Delete detached or old worktrees automatically.** Detached is a normal temporary-checkout state. Clean status does not show whether its HEAD is otherwise preserved, ignored deliverables matter, or a process is still using it.
- **O7: Git prune alone.** Prune cleans metadata for missing working trees, not old existing checkout directories. It does not drain installed bytes in proof directories or Bun caches.
- **O8: Cleanup only after the entire issue closes.** A merged leaf can hold its disk stock while failed or long-running siblings keep the owner open. The current code has precisely that retention condition.
- **O9: Cleanup only in finally.** Necessary normal outflow, but process kill/crash can bypass it. Owned-root reconciliation handles the surviving stock without indiscriminately deleting another run's files.
- **O10: Delete all names not present in open state.** Closed leaves and independent proof jobs can legitimately own worktrees. Open-state absence alone is not sufficient.
- **O11: Force-remove everything clean by ordinary status.** Clean status excludes ignored content by default, and force bypasses Git's dirty/untracked protection. Remove known disposable installs deliberately, not arbitrary ignored files.

### 3. Evidence, tier, source and date

- **E8, T3:** `akrogon/src/next.ts:746-754` skips active batch members, closes a merged tab, but returns before worktree removal while the leaf artifact is still under issues/open. It later uses Git remove --force and branch -d. `phase.ts:191-225` moves the owner to issues/closed only when its constituent leaves have all merged. Thus terminal leaf disk retention can depend on sibling completion. Changing cleanup timing must still preserve pending completion-owner artifacts and batch references.
- **E9, T3:** `next.ts:1412-1421` reconciles cleanup only for discovered merged leaves. `state.ts:144-154` discovers open and closed lifecycle leaves, not arbitrary detached Git entries. `status.ts:77-85` likewise builds its board from lifecycle artifacts. Those inspected paths do not account for every Git worktree in E4.
- **E10, T3:** `config.ts:236-245` scopes temporary roots by repo root plus leaf slug. `next.ts:730-734` removes that root and runs Git prune; `:749-750` does this before the open-owner retention check when no merged tab was closed. This supplies an existing temporary-root outflow, but arbitrary legacy checkout paths in the Git inventory need not belong to it.
- **E11, T3:** `park.ts:22-25,54-68` refuses parking an issue with a recorded tab or worktree, then moves issue artifacts. Parking is not a worktree disposal route. Failed leaves are also not selected by the merged cleanup filter in E9. Retain them for recovery until a deliberate disposition releases ownership.
- **E12, T3, actual inventory:** Both named detached historical examples exist: emdash-health-run-v0 at b90986a18d4b4b68e4a4cb74419e4139eae56dbf and emdash-offer-join-u7 at 4afe7e83dbe54e651a18328bba4deb849bdeb81f. Their ordinary status was clean. Two additional detached /tmp roots exist, including one dirty scratch root. Dates in the fork carry were not independently established from creation records here. No detached entry is declared safe to delete from these facts alone.
- **E13, T3:** [Git worktree documentation](https://git-scm.com/docs/git-worktree) distinguishes remove of an existing checkout from prune of administrative entries for missing checkouts, and protects non-clean removals absent force. Checked 2026-10-10. The recommended ownership reconciliation is T4 judgment.

### 4. Pitfalls and what removes them

- **R7: Unique detached commits or ignored deliverables are lost.** Before legacy retirement, establish durable commit/output retention and no live owner. A clean status is one input, not the decision.
- **R8: Cleanup acts on a new checkout created at a reused pathname.** Bind retirement to repo/common-dir, observed worktree identity and owner/run. Recheck before deletion under coordinated ownership. Never accept a path prefix alone as authority.
- **R9: One long sibling retains every completed leaf's installs.** Separate leaf worktree retirement from completion-owner artifact retention, subject to batch and completion dependencies. Keep branch/artifact retention requirements explicit.
- **R10: Lost-owner roots accumulate after abrupt exits.** Reconcile owned roots against live ownership on later lifecycle passes, and make failed cleanup visible with exact path and retry action. Do not report a deleted root until both directory and Git inventory absence are verified.
- **R11: Legacy cache deletion is mistaken for ongoing isolation.** Pin the chosen cache identity and remove only the accepted obsolete cache. Follow install-sharing's Taken choice of shared cache and copyfile, not a new cache policy.

### 5. Questions the fork does not ask

- **Q7:** Who owns each historical detached/proof root, and which unique commits, ignored files or diagnostic outputs must survive its retirement?
- **Q8:** May a merged leaf's worktree be retired before its issue closes, while keeping its branch/artifacts as needed for completion and dependencies?
- **Q9:** What event ends ownership for a failed or abandoned leaf? Failure alone should retain recoverable work.
- **Q10:** Does reconciliation run only when next is invoked, or does the operator require a cleanup-delay guarantee during total event silence? Do not add a timer without that requirement.

## Worktrees as a stock

**S1: Persistent owned leaf checkouts.** Inflow is creation/adoption at dispatch (`next.ts:276-307`). Migration transfers location without increasing this stock. Normal outflow currently waits for merged-owner closure (`next.ts:746-754`, `phase.ts:191-225`). Proposed outflow is leaf ownership release after dependencies are safe.

**S2: Owned temporary checkouts.** Inflow includes worker, base-comparison and merge-stack work required by the Taken placement contract, plus proof jobs. Outflow is each run's completed cleanup and later missed-cleanup reconciliation. E4 proves temporary detached stock exists but does not identify every creator. Do not pretend Git inventory itself records purpose.

**S3: Unaccounted checkout paths or stale Git metadata.** Inflow is unmanaged creation, interrupted cleanup or path/state disagreement. Outflow is ownership reconciliation, followed by accepted retirement or metadata repair. Existing-directory removal and missing-directory metadata pruning are different operations (E13).

**S4: Installed dependencies and proof/cache artifacts.** Inflow is installs/extraction and retained proof copies. Outflow is owned-root retirement or deliberate legacy cleanup. Independent copyfile installs change byte sharing, not who eventually deletes the directory. This stock needs the same owner-lifetime rule without treating all shared cached downloads as disposable.

The class-level fix combines controlled placement at every creation/adoption/check boundary with owner-lifetime cleanup and reconciliation. Moving nine leaves once removes today's misplaced stock. Removing two old detached roots once reduces today's stale stock. Neither alone prevents the next occurrence.
