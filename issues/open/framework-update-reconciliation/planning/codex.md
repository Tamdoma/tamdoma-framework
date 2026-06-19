# Position

The planning brief is directionally right: this issue should make the framework update path a gated operation that cannot finish a contract-bearing upstream merge while the workspace runtime state still points at the old contract. The current split is real: `admin-fetchmerge` ends after reporting merge changes and reminding the operator to push, while `admin-apply-framework-update` is a separate handoff skill with no binding from the update command surface. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/docs/commands.md`

I would challenge one part of the brief before synthesis: "every active workspace" is not currently a precise framework primitive. The root activation sentinel carries one `workspace:` value, and the workspace activation runbook says switching workspaces requires the current workspace to have no in-flight runtime state. Reconciliation should therefore define an explicit candidate set instead of relying on the phrase "active workspaces." `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/workflow/orchestrator/state-and-modes.md`

The state-target diagnosis should stay strong. `admin-apply-framework-update` currently declares `/.spec/orchestrator/state.md` as the required `state_path` and then reads phase/blueprint/current-position fields from it, but the live contract says root state is an activation sentinel and workspace runtime `state.md` determines the active phase and next valid skill. `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/workflow/orchestrator/state-and-modes.md`; `.claude/schemas/state-root.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`

# Recommended Direction

Create a new user-facing admin entrypoint for the whole update flow, preferably `admin-framework-update` or `admin-update`, rather than turning `admin-fetchmerge` into a multi-owner command. The existing command model presents focused admin skills, and keeping fetch/merge separately invocable preserves the deterministic code-merge checkpoint while still giving users one safe operation for normal use. `.claude/docs/commands.md`; `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/skills/admin-pre-update-check/SKILL.md`; `.claude/skills/admin-schema-sync/SKILL.md`

The new entrypoint should compose existing units in this order: pre-update check, fetch/merge, deterministic changed-path classification, schema sync when schema changes are present, framework-state reconciliation when runtime-contract changes are present, and one consolidated report. The gate must pass the exact merge range to reconciliation instead of allowing the current `HEAD~10..HEAD` default to govern correctness. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`

Reconciliation should target workspace runtime state files, not the root sentinel. For planning, I recommend defining candidates as:

- The root-selected workspace runtime state when `/.spec/orchestrator/state.md` has `workspace: <name>`.
- Any workspace runtime state that is parked or in-flight in a way startup/resume would treat as live work, such as pending handoffs, `active_agent`, `workflow_state: phase_active`, `phase_review`, `blocked`, or `awaiting_operator_resume`.

That candidate rule is intentionally narrower than "all `.spec/workspaces/*/orchestrator/state.md`." A blanket glob risks rewriting dormant historical workspace state with no current runtime obligation; the framework's own activation model treats one root-selected workspace as active and requires clean switching. `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/workflow/orchestrator/startup.md`; `.claude/skills/admin-project-status/SKILL.md`

The deterministic reconciliation core should live under `admin-apply-framework-update/scripts/` and should own the mechanical work: changed-path classification, exact merge-range diffing, phase rename candidates, remaining-phase rebuild, phantom phase removal, and invariant checks. The reasoning layer should stay available only for ambiguous mappings and manual-attention cases already named by the skill. `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/docs/llm-context.md`

The brief should keep the hard gate: if the merge has structural deltas and reconciliation cannot run cleanly for every selected candidate state, the update flow must stop with an explicit reconcile report. It should not silently continue to a "push when ready" ending. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/docs/commands.md`

# Risks

- Candidate overreach: reconciling every workspace state on disk can mutate dormant or archival runtime state that the activation contract does not currently consider live. This is why the implementation plan should define candidate selection explicitly. `.claude/workflow/orchestrator/workspace-activation.md`
- Candidate underreach: reconciling only the root-selected workspace can miss a parked resume or blocked workspace state if the repo contains recoverable in-flight work outside the current sentinel. The candidate rule should include resume/startup-visible in-flight markers, not just the current `workspace:` value. `.claude/workflow/orchestrator/startup.md`; `.claude/workflow/orchestrator/state-and-modes.md`
- Entrypoint ambiguity: if `admin-fetchmerge` is extended directly, users may still invoke it expecting a low-level merge, and implementers may hide reconciliation inside a command whose contract currently ends at VCS work. A wrapper entrypoint makes the safe path obvious while preserving the existing primitive. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/docs/commands.md`
- Range ambiguity: keeping the `HEAD~10..HEAD` fallback as an accepted normal path would preserve the root cause. The composed entrypoint must make the real merge range required for reconciliation after a merge. `.claude/skills/admin-apply-framework-update/SKILL.md`
- Model-cost creep: if all reconciliation stays prompt-native, no-op or mechanical updates will keep spending reasoning tokens. The deterministic script should classify no-ops and handle unambiguous rewrites before model reasoning is considered. `.claude/skills/admin-apply-framework-update/SKILL.md`

# Simpler Alternative

The smallest acceptable version is a new wrapper skill that runs `admin-fetchmerge`, records the exact merge range, scans changed paths for structural deltas, and either invokes the existing reconciliation owner with the exact range or hard-blocks with a generated handoff instruction. That would fix the silent-skip failure without immediately rewriting the whole reconciliation algorithm.

I would not stop there for the final implementation plan, because the existing reconciliation owner still targets the wrong state surface. A wrapper-only fix would bind the skipped step but could still reconcile `/.spec/orchestrator/state.md` while the real phase state lives under `/.spec/workspaces/<name>/orchestrator/state.md`. `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/workflow/orchestrator/state-and-modes.md`

# Checklist

- [ ] Choose a new composed update entrypoint instead of folding the full flow into `admin-fetchmerge`.
- [ ] Preserve direct invocability of `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, and `admin-apply-framework-update`.
- [ ] Require the entrypoint to capture and pass the exact merge range.
- [ ] Add deterministic changed-path classification before any reasoning-heavy reconciliation.
- [ ] Re-target reconciliation from root sentinel state to workspace runtime state files.
- [ ] Replace "every active workspace" with an explicit candidate-selection rule.
- [ ] Include both underreach and overreach tests for candidate selection.
- [ ] Move unambiguous reconciliation mechanics into a Bun/TypeScript script under the owning skill.
- [ ] Preserve `MANUAL ATTENTION` behavior for ambiguous phase/skill mappings and invalid post-reconcile invariants.
- [ ] Update `commands.md` so the documented update path exposes the gated entrypoint and no longer implies merge-only completion.
- [ ] Verify no-structural-delta updates complete without invoking reasoning reconciliation.
- [ ] Verify contract-bearing updates either reconcile every selected workspace runtime state or hard-block with an explicit report.

## Rebuttal Addendum

Pending rebuttal addendum against Claude's independent position.

## Addendum Log

- 2026-06-19 - Codex independent planning position written from the planning brief and live grounding surfaces; peer position not read.
