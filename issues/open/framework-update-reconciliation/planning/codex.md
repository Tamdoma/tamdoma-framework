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

I agree with Claude on the main shape: a new composed admin entrypoint fits the framework better than expanding `admin-fetchmerge`, the real merge range must be handed to reconciliation, `commands.md` must expose the gated flow, and `admin-apply-framework-update` is aimed at the wrong state surface today. The live contracts support that shared diagnosis: `admin-fetchmerge` ends at a merge summary, `admin-apply-framework-update` reads root `state_path`, and the orchestrator docs/schema split root activation from workspace runtime. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`; `.claude/docs/commands.md`; `.claude/workflow/orchestrator/state-and-modes.md`; `.claude/schemas/state-root.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`

My challenge is Claude's recommended Fork 3 answer: "reconcile every workspace that has an orchestrator `state.md`." That is too broad for the current activation model. The root sentinel names one active workspace, workspace switching expects the current workspace to have no pending handoffs or active skill, and startup recovery only treats the root-selected workspace plus recovery-significant markers as live work. A blanket `.spec/workspaces/*/orchestrator/state.md` pass can rewrite dormant or historical workspace state that the framework is not currently obligated to resume. `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/workflow/orchestrator/startup.md`; `.claude/skills/admin-project-status/SKILL.md`

The synthesis should keep Claude's caution about parked resume state, but express it as candidate selection rather than a global workspace sweep. I recommend this rule: reconcile the root-selected workspace runtime state, plus any workspace runtime state with startup-visible in-flight markers such as pending handoffs, `active_agent`, `workflow_state: phase_active`, `phase_review`, `blocked`, or `awaiting_operator_resume`. That covers the underreach case Claude is worried about without accepting avoidable overreach into dormant workspaces. `.claude/workflow/orchestrator/startup.md`; `.claude/schemas/state-workspace.schema.yaml`

I also agree with Claude that schema-sync should run before reconciliation when schema files changed, because reconciliation needs to operate on the current state shape. That ordering should be explicit in the composed entrypoint's contract: merge, classify, run schema sync for schema deltas, then reconcile selected runtime states for runtime-contract deltas. `.claude/skills/admin-schema-sync/SKILL.md`; `.claude/skills/admin-apply-framework-update/SKILL.md`

For synthesis, I would merge the two positions this way: choose the new `admin-*` entrypoint, retarget reconciliation to workspace runtime state, make the merge range required for post-merge reconciliation, move unambiguous mechanics into a script-owned core, and replace "every active workspace" with the explicit candidate rule above. The remaining real fork is naming, not architecture: `admin-update` is shorter, while `admin-framework-update` is clearer about scope.

### Second-Round Rebuttal

Claude's rebuttal improves the candidate-selection fork, and I would revise my earlier rule to account for one real underreach: a dormant-but-resumable workspace can carry stale framework-contract references even when it has no current `active_agent`, pending handoff, or recovery marker. Since startup validates `phase` against the active blueprint after the workspace is selected, a quiet workspace can become the next broken workspace later. That means the update entrypoint should enumerate every workspace runtime `state.md` as the read set, not only the root-selected workspace and currently in-flight markers. `.claude/workflow/orchestrator/startup.md`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/schemas/state-workspace.schema.yaml`

I still challenge Claude's conclusion that "write-by-field-scope" alone makes broad reconciliation harmless. The current reconciliation owner does more than rename contract references: it updates timestamps, may add `framework_update_applied`, rebuilds remaining-phase tables, reconciles `phase_reset` and `revision` blocks, and runs deliverable path verification from the active blueprint. Those operations are runtime-state maintenance, not merely inert string replacement, so applying them to every non-completed workspace just because the file exists can still mutate dormant project history beyond the currently selected runtime obligation. `.claude/skills/admin-apply-framework-update/SKILL.md`

The better synthesis is a three-tier rule. First, enumerate every `/.spec/workspaces/*/orchestrator/state.md` and classify each state against the exact merge delta. Second, auto-reconcile any non-completed workspace with deterministic stale framework-contract references introduced by the merge, using a field allowlist that excludes runtime-position changes and preserves `phase`, `current_phase_index`, deliverables, resume continuity, and checkpoint state. Third, use in-flight markers such as root-selected workspace, pending handoffs, `active_agent`, `workflow_state: phase_active`, `phase_review`, `blocked`, or `awaiting_operator_resume` to decide severity: stale references there hard-block the update until reconciled, while stale references in dormant-but-resumable states may be auto-repaired if deterministic or otherwise reported as manual attention. `.claude/workflow/orchestrator/startup.md`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/skills/admin-apply-framework-update/SKILL.md`

I also agree with Claude's minor implementation flag: `current_phase_index` is used by the reconciliation skill and startup runbook, but it is not visible in the workspace state schema I read. Planning should record that as a secondary doc/code tension or verification item before the deterministic core relies on it as a validated field. `.claude/workflow/orchestrator/startup.md`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/skills/admin-apply-framework-update/SKILL.md`

## Addendum Log

- 2026-06-19 - Codex independent planning position written from the planning brief and live grounding surfaces; peer position not read.
- 2026-06-19 - Codex planning rebuttal addendum written against Claude's independent position; Claude rebuttal not read.
- 2026-06-19 - Codex second-round planning rebuttal written against Claude's rebuttal because the operator explicitly requested a rebuttal-of-rebuttal.
