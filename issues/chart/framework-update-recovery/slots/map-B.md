# Map B: framework-update-recovery

## 1. Seed verification

| # | Report claim | Live tree now | Verdict |
|---|---|---|---|
| S1 | Two lockfiles declared protected with `regenerate`; no authoritative/secondary distinction | Confirmed. `run-root-artifact-merge.ts:11-16` lists `bun.lock` and `package-lock.json` both `regenerate`; `LOCKFILE_COMMANDS` (`:662-678`) runs `bun install --lockfile-only` then `npm install --package-lock-only` unconditionally. bun.lock is authoritative in practice (this repo's package manager), package-lock.json is the secondary. | Real |
| S1 | One retry, then fatal throw unwinding the merge uncommitted | Confirmed. `runWithRetry` (`:735-760`) warns once, retries once, throws `LockfileCommandError` on second failure; `applyResolutionPlan` (`:782-791`) runs commands after manifest writes, so the throw leaves `package.json` already written and the merge uncommitted. | Real |
| S1 | `git merge --abort` guidance fails after connector writes | Confirmed structurally. `admin-fetchmerge/SKILL.md:63` tells the operator `git merge --abort` restores the pre-merge tree; `applyResolutionPlan` writes resolved manifests (`:784`) before lockfile commands, so the halt path leaves a dirty tree where merge-abort refuses. | Real |
| S2 | `awaiting_operator_resume` is in the live-state set | Confirmed. `LIVE_WORKFLOW_STATES` (`run-reconcile.ts:84-89`) = `{phase_active, phase_review, blocked, awaiting_operator_resume}`; `admin-apply-framework-update/SKILL.md:173` restates the same set. `state-workspace.schema.yaml:18-20` includes `awaiting_operator_resume` in the `workflow_state` enum, so the enum drift noted in the report is fixed. | Real |
| S2 | Liveness is a four-proxy disjunction | Confirmed. `classifyLiveness` (`:124-139`): `rootSelected || pendingHandoffs || active_agent || workflow_state ∈ LIVE`. `completed` short-circuits first. | Real |
| S2 | Pending-handoff probe = any `.json` in handoffs dir, never pruned | Confirmed. `hasPendingHandoffs` (`:453-457`) is `readdirSync(...).some(endsWith(".json"))` — no age, disposition, or dispatch check. A dispatch ledger exists (`getAuthorizedHandoff`, `hook-state-gates.ts:416`) but the probe does not consult it. | Real |
| S2 | Root selection alone forces live | Confirmed. `rootSelected` (`:595`) is `root_workspace === entry.workspace`; any selected workspace is live regardless of execution state. | Real |
| S2 | Once-per-range log guard strips the date; blocked run consumes the slot | Confirmed. `logIdentity` (`:364-367`) strips the `YYYY-MM-DD-` prefix; `findRangeCollision` (`:369-375`) matches on `reconcile-<pre12>-<post12>` identity; `prepareLogPreflight` (`:547-549`) halts before reconciliation runs, so a prior blocked run's log permanently refuses the retry the instruction demands. | Real |
| S2 | Hard-block instruction prescribes park-then-rerun | Confirmed. `HARD_BLOCK_INSTRUCTION` (`:216-219`) says "park or complete it, then re-run admin-factory-update" — parking writes `awaiting_operator_resume`, which is in the live set. | Real |
| S2 | No test drives the documented park-then-retry sequence | Confirmed. `test/run-fixtures.ts` covers classification buckets, repair, log-path and range-collision guards, but no end-to-end block→park→re-run→repair case. | Real |

## 2. Material forks

- **F1 — Secondary lockfile policy: preserve-and-warn.** On repeated secondary failure, keep the existing `package-lock.json` bytes, emit a structured warning, mark its `FileResult` degraded (not `regenerated`), and let the transaction commit. Reason: usage-gating adds a package-manager-detection heuristic that can itself be wrong, and dropping the secondary lockfile from the protected set removes protection for consumers that do use npm; preserve-and-warn narrows only the fatal blast radius, which is the actual defect.
- **F2 — Halt recovery guidance: fix the docs, don't make the connector restore the tree.** Reason: the connector's job is to halt with evidence, not to guess whether the operator wants the partial tree kept for inspection; the correct fix is SKILL.md naming `git merge --abort` plus `git checkout -- <written files>` (or `git reset --hard <pre_merge_sha>`) for the post-write halt path. A self-restoring connector destroys the evidence the halt exists to show.
- **F3 — Liveness definition: one named contract in `run-reconcile.ts`, cited by the skill and the instruction.** Reason: the defect is that four proxies vote with no stated definition; the fix is definitional (liveness = work genuinely in flight), so it must live where the classifier lives and be referenced, not restated, elsewhere.
- **F4 — `awaiting_operator_resume` in liveness: classify as dormant-for-repair, not live.** Reason: a parked workspace has no work in flight by definition — that is the state the parking skill exists to produce; workspace-state-parks owns the park contract itself, this chart only decides the classifier treats it as repairable. Flag for coordination: workspace-state-parks is handed off and owns `admin-create-resume-state`, so the liveness-side change is ours, the skill-side post-condition is theirs.
- **F5 — Pending-handoff signal: re-scope to dispatched-and-unfinished via the authorization ledger.** Reason: `getAuthorizedHandoff`/`getProvisionalSpawnAdmission` already record dispatch disposition; a handoff file with a finalized-and-consumed record is history, not in-flight work. Directory non-emptiness answers "has this workspace ever run," not "is it running."
- **F6 — Root selection: remove from liveness.** Reason: being the selected workspace describes operator attention, not execution; the report's constraint against caller-asserted overrides is satisfied because removal needs no override at all.
- **F7 — Log guard retry semantics: a no-mutation run does not consume the range slot.** Reason: the guard exists to protect an audit record of applied mutations; a run that applied none produced a diagnostic, not an audit record, so the collision check should key on "prior run mutated" — implement by letting a retry proceed when the existing log records zero repairs/migrations, or by writing blocked-run logs under a distinct suffix. Never overwrite in place (report constraint).
- **F8 — One issue or two: two issues.** Reason: S1 is a connector transaction policy (fatal coupling + halt docs); S2 is a classifier/recovery contract in a different skill with different tests and different acceptance criteria. They share only the theme "update recovery."

## 3. Practitioner questions and pitfalls

- **Q1** Should `blocked` and `phase_review` stay live? The report only challenges `awaiting_operator_resume`, root-selection, and handoffs; narrowing further risks the concurrency hazard the guard prevents.
- **Q2** For F5, what counts as "unfinished" — a finalized authorization with no completion record? The ledger records admission, not completion; the probe may need a consumed/dispatched marker that does not exist yet.
- **Q3** Does the `empty` park shape (workspace-state-parks) change F4? An empty park still writes `awaiting_operator_resume`, so the classifier change covers both — but confirm at plan time.
- **P1** Pitfall: fixing F4 by deleting the state from `LIVE_WORKFLOW_STATES` only — `rootSelected` and `pendingHandoffs` still force live independently; all three proxies need the fix or the instruction stays unreachable.
- **P2** Pitfall: a "success" reminder on the degraded path — the report requires the preserved secondary lockfile to surface in `files[]` and warnings, not just stderr.
- **P3** Pitfall: editing `admin-create-resume-state` or `resume-state.schema.yaml` — locked to workspace-state-parks. Our surface is the classifier, the probe, the instruction text, and the log guard.
- **P4** Pitfall: `issues/.scripts` is being retired (legacy-scripts-machinery chart); do not ground new work there.
- **P5** Pitfall: test files for these skills are fixture runners (`test:fetchmerge-root-artifacts`, `test:apply-framework-update-reconcile`, `test:factory-update-delta-scan` in `framework:verify:core`); hook-test-consolidation owns suite restructuring — add cases inside existing fixture files, don't create new test files without checking ownership.

## 4. Proposed destination and split

**Epic: framework-update-recovery**, two issues.

- **Issue 1 — lockfile regeneration coupling** (S1). One leaf:
  - L1: `run-root-artifact-merge.ts` authoritative/secondary classification + preserve-and-warn degradation + `admin-fetchmerge/SKILL.md` halt-recovery text fix. Tests in the existing fetchmerge fixture runner: secondary-fail-commits-with-warning, authoritative-fail-still-halts, degraded result is visible in `files[]`.
- **Issue 2 — reconciliation recovery contract** (S2). Two leaves:
  - L1: liveness definition — `classifyLiveness` re-scoped (drop `rootSelected`, re-scope `pendingHandoffs` to dispatched-unfinished, move `awaiting_operator_resume` out of live), single definition cited by SKILL.md and `HARD_BLOCK_INSTRUCTION`. Fixture cases: parked workspace with stale refs is repaired; completed-phase workspace with handoff files is not live.
  - L2: log guard + recovery test — no-mutation runs don't consume the range slot; end-to-end fixture driving block → park → re-run → repair. Depends on L1 (the retry must reach a repairable classification).
- **Prerequisite/coordination:** none blocking, but note the workspace-state-parks lock — if their empty-park work changes `workflow_state` vocabulary, Issue 2 L1 must re-check the live-state set at plan time.
