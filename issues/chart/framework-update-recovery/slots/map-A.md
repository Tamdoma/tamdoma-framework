# Map A: framework-update-recovery

## 1. Seed verification against live tree

| report | claim | live tree 2026-09-12 |
|---|---|---|
| lockfile | two lockfiles declared `regenerate`, no authoritative/secondary distinction | true: `run-root-artifact-merge.ts:12-13` (`bun.lock`, `package-lock.json`), `LOCKFILE_COMMANDS` :663-680, applied in order bun then npm |
| lockfile | second failure of any command throws and aborts uncommitted | true: `runWithRetry` :735-760 throws `LockfileCommandError` on second nonzero; `applyResolutionPlan` :783-792 |
| lockfile | SKILL.md says `git merge --abort` restores the tree | true: SKILL.md:63 step 8 |
| lockfile | consumer never opted into npm | true here too: `package.json` engines lists only bun, no `packageManager`. Nothing outside the connector and its fixtures references `package-lock.json` (grep over .github, hooks, workflow, docs). `package-lock.json` was added in the "compact local history" commit, no rationale on record. |
| reconcile | live-state set contains `awaiting_operator_resume` | true: `run-reconcile.ts:84-89` |
| reconcile | liveness is a four-proxy disjunction incl. root selection and any `.json` in handoffs dir | true: `classifyLiveness` :124-140, `hasPendingHandoffs` :453-457 |
| reconcile | hard-block text says park then re-run | true: :216-219 |
| reconcile | log guard is once per range with the date stripped | true: `logIdentity` :364, `findExistingLog` :373, halt :377-384 and :549, :626 |
| reconcile | no test drives park then re-run | plausible: single `test/run-fixtures.ts`; not verified case by case |
| reconcile | schema enum violated by a live state file | schema `state-workspace.schema.yaml:20` enum has nine values incl. `awaiting_operator_resume`; the violation was consumer-side evidence, not reproducible here |

## 2. Material forks

- **F1 Secondary lockfile policy.** Preserve-and-warn, usage-gated, or remove `package-lock.json` from the protected set and the repo. Recommend: remove it. The framework runs on bun only (engines), no consumer surface reads the npm lockfile, and the report's failure came from a tool the framework "mandates" for no stated reason. Removing the second regeneration deletes the whole failure class; preserve-and-warn keeps a stale artifact committed on every degraded update. Cost: the `CommandRequest.file` union and fixtures shrink; a consumer that does use npm loses a regenerated lockfile they were not promised.
- **F2 Halt recovery.** Fix the doc to say `git reset --hard <pre_merge_sha>` (the sha step 4 already captures) vs make the connector restore its own writes on throw. Recommend: connector restores. `applyResolutionPlan` writes manifests before running commands; on `LockfileCommandError` it should rewrite the pre-write bytes it already holds (`ByteWrite` has the text, the local ref bytes are in `inputs.artifacts`). Then `git merge --abort` works as documented and the doc stays true. With F1 the only remaining command is bun, so this is one catch around one command.
- **F3 Liveness definition and home.** Recommend: liveness means an agent is dispatched or a phase is executing: `active_agent` set or `workflow_state` in `{phase_active, phase_review}`. `blocked` and `awaiting_operator_resume` are resting states an operator can reach on purpose; reconciliation may mutate them. Home: `run-reconcile.ts` `classifyLiveness` stays the one implementation, `admin-apply-framework-update/SKILL.md:173` and `compact-boundary-resume.md` cite it. One code surface, docs point at it.
- **F4 Pending-handoff signal.** Drop it from liveness. Handoff files are never pruned, so the probe is monotonic. Whether a handoff was dispatched is already what `active_agent` and `workflow_state` record. Alternative of tracking disposition per handoff file is a new ledger for one probe.
- **F5 Root selection in liveness.** Drop it. Being selected is attention, not execution. With F3 and F4, liveness reduces to two frontmatter fields.
- **F6 Log guard.** Recommend: a run with zero applied mutations writes its log with a `-blocked` (or `-noop`) suffix in the identity, so the range's live slot stays free; a run that applied mutations stays write-once. Audit record kept, retry legal. With F3 to F5 the park-then-retry sequence actually repairs, and the guard only matters for the hard-block case that remains (agent active).
- **F7 One issue or two.** Different scripts, different skills, no shared file. Recommend: two issues, no epic needed unless the operator wants one destination. Both are small.

## 3. Practitioner questions and pitfalls

- Does removing `package-lock.json` need a consumer-facing note? The fetchmerge SKILL.md line 54 lists it among the six protected artifacts; the count becomes five and the fixtures change.
- Pitfall (F2): the connector's stdout result on a halt must still list the regenerated/halted lockfile actions; do not lose the typed result when restoring.
- Pitfall (F3): workspace-state-parks just handed off; it does not touch `workflow_state` values, so no collision, but `awaiting_operator_resume` semantics are now defined in two charts. Record here that reconciliation treats a parked workspace as mutable and that the resume gate still governs dispatch afterwards.
- Pitfall (F6): the legacy log migration code (:386-396, :464-472) keys on basenames; a new suffix must not be misread as a legacy log.
- Pitfall: the hard-block instruction must name the blocking field (`active_agent: x` or `workflow_state: phase_active`) after F3, or the report's last criterion is unmet.

## 4. Proposed destination and split

Two issues:
1. `fetchmerge-lockfile-recovery`, one leaf: drop npm from `LOCKFILE_COMMANDS` and the protected set, delete `package-lock.json`, connector restores written manifests on regeneration failure, SKILL.md step 8 stays true and is tested by a fixture that fails the bun command and asserts the tree bytes equal the local ref.
2. `reconcile-liveness-and-retry`, two leaves: `liveness-two-fields` (classifier, docs, diagnostic names the field, fixture drives merge, block, park, re-run, repair) and `reconcile-log-retry` (no-mutation logs get a distinct identity, mutation logs stay write-once). Independent, parallel.
No dependency on open leaves: none of these files belong to hook-test-consolidation or skill-lane-rebuild.
