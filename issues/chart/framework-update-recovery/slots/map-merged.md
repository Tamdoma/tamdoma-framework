# Merged map: framework-update-recovery

## 1. Seed verification

All claims in both reports hold on the live tree. Path and line references: `run-root-artifact-merge.ts:12-13, 663-680, 735-760, 783-792`; `admin-fetchmerge/SKILL.md:63`; `run-reconcile.ts:84-89, 124-140, 216-219, 364-384, 453-457, 549, 626`; `admin-apply-framework-update/SKILL.md:173`. (both)
- The `workflow_state` enum drift the report saw is fixed: `state-workspace.schema.yaml:20` includes `awaiting_operator_resume`. (both)
- `package.json` engines lists only bun, no `packageManager`; nothing outside the fetchmerge connector and its fixtures references `package-lock.json`; it entered in the "compact local history" commit with no rationale. (A)
- No fixture drives block, park, re-run, repair. (B, checked case by case)
- The dispatch ledger B proposed for the handoff probe (`authorized_handoffs`, `getAuthorizedHandoff` in `hook-state-gates.ts:416`) is the spawn ledger that skill-lane-rebuild's teardown deletes (decisions/teardown.md, skill-dispatch-rule brief: "no spawn ledger exists on the Skill lane"). (A, after reading B)

## 2. Material forks

- **F1 Secondary lockfile policy.** (A) Remove `package-lock.json` from the protected set and the repo: bun-only framework, no consumer surface reads it, deletes the failure class. (B) Preserve-and-warn: keeps protection for npm consumers, narrows only the fatal blast radius. Disagreement stands.
- **F2 Halt recovery.** (A) Connector rewrites the manifest bytes it already holds on regeneration failure, so `git merge --abort` works as documented. (B) Fix the doc only; a self-restoring connector destroys the evidence the halt exists to show. Disagreement stands. Note: the connector prints its typed per-file result before the throw in both designs, so evidence survives either way; what differs is whether the dirty tree is left for inspection.
- **F3 Liveness definition and home.** (both) One definition in `classifyLiveness`, cited by SKILL.md and the hard-block text. (A) liveness = `active_agent` set or `workflow_state` in `{phase_active, phase_review}`. (B, Q1) keep `blocked` live too; the report only challenges the parked state, root selection and handoffs.
- **F4 `awaiting_operator_resume`.** (both) Not live; reconciliation may repair a parked workspace. workspace-state-parks owns the park contract; this chart owns the classifier.
- **F5 Pending-handoff signal.** (A) Drop it; dispatch is already recorded by `active_agent` and `workflow_state`, and the directory is never pruned. (B) Re-scope to the authorization ledger. The ledger is being deleted (section 1), so B's route has no surface after skill-lane-rebuild lands. Recommend A.
- **F6 Root selection.** (both) Remove from liveness.
- **F7 Log guard.** (both) A no-mutation run must not consume the range slot; never overwrite. (A) distinct identity suffix for blocked or no-op logs. (B) either that, or let a retry proceed when the existing log records zero repairs.
- **F8 Grouping.** (both) Two issues. (A) side by side, no epic. (B) one epic `framework-update-recovery`. Retention of the chart name favours an epic if both issues share a destination folder; otherwise two standalone issues.

## 3. Practitioner questions and pitfalls

- (B) Does `blocked` stay live? Open in F3.
- (B, P1) Removing the parked state from the live set alone leaves root selection and handoffs forcing live; all three must change together.
- (A) The hard-block diagnostic must name the blocking field after the change.
- (A, B) Do not touch `admin-create-resume-state` or `resume-state.schema.yaml`: workspace-state-parks owns them.
- (A) Legacy log migration keys on basenames (:386-396); a new suffix must not be misread as a legacy log.
- (B, P5) Tests are per-skill fixture runners under `.claude/skills/*/test/`, not hook tests; hook-test-consolidation does not own them.
- (A) Side finding, not this chart: `predicateParkedHandoffRole` for `reentry_reference` also reads `authorized_handoffs`, the same ledger the teardown deletes. That is new intake for workspace-state-parks or skill-lane-rebuild, recorded here for the operator.

## 4. Proposed destination

Two issues. Lockfile: one leaf. Reconcile: two leaves (liveness, log guard and recovery fixture), the second blocked by the first. No dependency on open leaves.
